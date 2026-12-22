---
name: crop-ontology
description: Resolve crop trait, method and scale definitions from Crop Ontology — the CGIAR breeding vocabulary, 40 ontologies read over BrAPI v1, each observation variable saying what was measured, by which method, on which scale, at which growth stage. Routes around off-by-one paging, self-contradicting pagination metadata, and an advertised variables route that answers HTTP 500 with HTML.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, ontology, plant-breeding]
covers: [crop ontology, cropontology, observation variable, trait dictionary, grain yield, plant height, disease severity, method, scale, phenotyping, field trial, plant breeding, agronomic, germplasm, cultivar, wheat, rice, maize, cassava, barley, sorghum, sweet potato, banana, soybean, chickpea, cowpea, yam, groundnut, brapi, cgiar]
papers: [PMID:22476066, PMID:22934074, PMID:30903186, PMID:37255566]
access: [open]
platform: brapi
datasets: ["https://cropontology.org/brapi/v1/calls", "https://cropontology.org/brapi/v1/ontologies?pageSize=100", "https://cropontology.org/brapi/v1/variables/CO_321:0001199", "https://cropontology.org/brapi/v1/variables/CO_334:0000019", "https://cropontology.org/brapi/v1/traits/CO_334?page=0&pageSize=50", "https://cropontology.org/ontos_stats", "https://cropontology.org/ontology/CO_334/rdf"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-22
  against: Crop Ontology BrAPI v1 at cropontology.org (live 2026-12-22; 40 ontology records, 38 in ontos_stats; CO_321 version 2019-02-15, CO_334 version 2016-02-08) / Python 3.14 standard library only / macOS arm64, no key
  executed: 9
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

**The data's terms are stated in four places and they do not all agree.** The website
says one thing and the BrAPI records say another, and if you intend to redistribute a
derived trait dictionary the difference decides which licence your version has to carry.
Read "Terms of use" below before you build on it. The `license` in this skill's own frontmatter is the licence of
**this page**, never of the data.

## Terms of use

Four statements, each with the source it was read from, the subject it is attached to and
the version it names. All read 2026-12-22.

| source | subject | says |
|---|---|---|
| the site footer, on every page of `cropontology.org` | "Crop Ontology", the service as a whole | "licensed under a Creative Commons Attribution 4.0 International License", linking `creativecommons.org/licenses/by/4.0/` |
| the About page | "the crop ontologies" | "The CO provides the crop ontologies under a CC BY 4.0 license" |
| the `licence` field on each BrAPI ontology record — all 40 read | that one ontology record | `CC BY-SA 4.0`, on all 40, as a bare string with no URL |
| `dcterms:license` inside the RDF of CO_334, CO_369, CO_370 and CO_374 — four of forty read | the `owl:Ontology` header in that file | `https://creativecommons.org/licenses/by/4.0/` |

Read the fourth row carefully. The licence in the RDF does **not** sit on the ontology's
own IRI. It sits on an `owl:Ontology` element whose `rdf:about` is the shared namespace
root `https://cropontology.org/rdf/` — the same subject in every ontology's file — and
what identifies the crop is that element's `rdfs:label` ("Cassava ontology"). A reader
collecting every `dcterms:license` element in the document regardless of subject cannot
tell that statement from a licence sitting on some unrelated resource, so the helper
returns the header's licence separately from every other one it finds. Four files were
read, and the row covers those four. Nothing here says what the other thirty-six RDF
documents declare.

CO_369 is worth naming: `/ontos_stats` credits it with 0 traits, and its RDF is 1,251
bytes holding the six schema properties and the licensed ontology header and no terms at
all. The licence statement is there; the ontology is not. A download check that demands
the file contain terms of the ontology it asked for refuses exactly that file, which is
why the one here refuses a file carrying terms of a *different* ontology and accepts a
file carrying none.

The share-alike is the material difference: CC BY asks for attribution, CC BY-SA
additionally requires that an adaptation you distribute carry the same licence. Nothing on
the service explains which statement governs.

What follows from that:

- **Reading, querying and reporting are unaffected.** Every statement above is a permissive
  Creative Commons licence; none restricts use, none is non-commercial, and attribution
  satisfies all of them. Cite the ontology, its id and its version.
- **Redistributing a derived trait dictionary is the case that turns on it, and the
  individual dictionary is the thing to check.** Each crop ontology is contributed by a
  CGIAR centre or a partner institution, and the site's own catalogue links a per-ontology
  "Download trait dictionary" at `cropontology.org/report/{ontologyDbId}` for each one, so
  a single dictionary travels on its own. Nothing measured here establishes the terms of
  any one contributed dictionary — the site policy is a statement by the service about the
  collection, not a grant by each contributor. Before you republish one, ask its curator.
  Do not assume the looser statement and do not read a site footer as covering a file
  somebody else wrote.
- **The service has a field for the contributor's terms and leaves it empty.** Every
  ontology record carries a `copyright` key and an `auhtors` key (spelled that way in the
  payload), and both are `null` on all 40. So the absence of a per-contributor statement in
  BrAPI is an empty field, not evidence that none exists — the slot is there and unfilled,
  which is the opposite of a positive answer.
- **Assert that the `licence` field is there, not what it says.** The value is curated data
  on a mutable record and can change without the ontology's `version` string moving. The
  helper checks the field is **present** and reports the value it read, dated. Treat a
  changed value as drift to investigate, not as a failure.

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
  maturity, curated by CIMMYT.

A trait name on its own is not an answer. "Storage Root Size" in cassava resolves to two
variables recorded on different scales; returning the trait without its method and scale
reproduces exactly the ambiguity the ontology exists to remove.

The scale data types are `Code`, `Duration`, `Nominal`, `Numerical`, `Ordinal`, `Text`
and `Date`.

## Traps

1. **The advertised collection route is broken, which is not the same as absent.**
   `/brapi/v1/calls` advertises six routes, and `variables` — the unfiltered collection —
   is one of them. It answered **HTTP 500 with a 4,064-byte `text/html` body** on
   2026-12-22, bare and with `?pageSize=1`, and `?ontologyDbId=CO_334` answered the same
   way. So the route exists in the service's own contract and is currently faulty; a 500
   may be fixed tomorrow, where "there is no such path" would imply a decision somebody
   made. Say which you mean.

   **This page's flagship endpoint is a live instance of the defect class the skill has to
   survive** — an advertised route answering 500 with an HTML body. Nothing here may report
   it as "no variables": the helper raises with the status attached, and `## Try it`
   asserts the status is 500 and the Content-Type is HTML rather than asserting that
   *something* was raised.

2. **There is a per-ontology variable collection, at the same URL shape as a single
   record.** `/brapi/v1/variables/{ontologyDbId}` — documented on the service's API help
   page and answering: on 2026-12-22 `/brapi/v1/variables/CO_334` returned HTTP 200 with a
   `totalCount` of 379, which is the figure `/ontos_stats` publishes for cassava's
   variables. The service tells a collection from a record by whether the id carries a
   colon: `result` is a bare list for `/variables/CO_334` and the record object itself for
   `/variables/CO_334:0000019`. Code that treats the two the same breaks on whichever it
   did not expect. The helper here does not build on this route — only the first page of it
   was read — so what is stated about it is one request, dated.

3. **The pagination block contradicts itself, so none of its arithmetic can be used.**
   `/calls` answers with
   `{"pageSize": 1, "currentPage": 0, "totalCount": 6, "totalPages": 1}` — six items at a
   page size of one, in a single page — and delivers all six. `/variables/datatypes` does
   the same with seven. `currentPage` merely echoes whatever you asked for: `page=7` on a
   six-page collection comes back as `currentPage: 7`. **Only `totalCount` is worth
   anything here, and only by checking it against the rows that actually arrived.** Every
   collection in the helper does exactly that, and refuses an answer with no `totalCount`
   at all rather than treating a short page as the end.

4. **Paging is off by one, and silently loses records.** `page=0` and `page=1` return the
   *same* first window; from `page=2` on the offset is `(page - 1) * pageSize`. But
   `totalPages` is computed as if paging were ordinary, so the last window sits at
   `page=totalPages`, one past where a normal client stops, and a page beyond that repeats
   the last window rather than coming back empty. Walking cassava's 285 traits as
   `page=0..totalPages-1` returns 300 rows holding only **250 distinct traits — 35
   missing, 12% of the ontology — with no error anywhere**. Skipping `page=1` and running
   to `page=totalPages` returns all 285.

5. **`result` arrives in four different shapes.** A bare list (`/traits/{id}`,
   `/variables/{ontologyDbId}`); an object whose `data` is a flat list (`/calls`,
   `/variables/datatypes`); an object whose `data` is a list *wrapping* one list, so the
   records are at `data[0]` (`/ontologies`); and the record itself
   (`/variables/{observationVariableDbId}`). Code written against one route breaks on the
   next.

6. **A variable id the service does not hold returns HTTP 200.** The body is
   `{"result": {}}` — and the pagination still reports `totalCount: 1`. So a miss looks
   like a hit, and the count is not evidence of one. That empty object is the **only**
   shape this skill reads as "no such variable"; on a collection route the same `{}` is a
   malformed answer and raises, because an unreadable reply is not an empty one.

7. **An unknown ontology id returns HTTP 500 with an HTML page**, not a 404 and not JSON —
   and checking the id against the ontology list does not settle it.
   `/traits/POLAPGEN_BARLEY` and `/traits/CO_369` both answer 500, for ids that
   `/brapi/v1/ontologies` lists and the site's own catalogue shows; `/ontos_stats` credits
   CO_369 with exactly 0 traits. So "no such ontology", "a listed ontology whose traits
   route does not work" and "the service is broken" are one status here, and **so is "this
   ontology genuinely has no traits"** — there is no ontology on this service that answers
   the traits route with an empty list, so the empty case cannot be told from the broken
   case on that route at all. Do not read either as data.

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
    are unlabelled intermediate points on a rating scale, not missing data, and dropping
    them renumbers the scale. The same holds for the numbers around it: a scale minimum of
    `0` and a `decimalPlaces` of `0` are values, and a table that omits those columns makes
    zero and missing the same thing in the file a reader keeps.
11. **BrAPI v1 only.** `/brapi/v2/calls` answers 404, so a v2 client cannot even complete
    discovery here. Nothing was found at v2 and nothing on the service advertises it.
12. **`/get-ontology/{id}` is not a route** despite looking plausible — it 404s at both
    `/get-ontology/CO_334` and `/brapi/v1/get-ontology/CO_334`, as does
    `/brapi/v1/ontologies/CO_334`. The real paths are `/brapi/v1/...`,
    `/ontology/{id}/rdf` and `/ontos_stats`.
13. **The RDF download is not byte-stable, and the size moves too.** `rdf:nodeID`
    blank-node ids are regenerated per request, statement order moves, and the number of
    schema declarations in the document varies, so the file differs between two fetches of
    the same ontology — in its SHA-256 **and in its length**. Measured on 2026-12-22, two
    fetches each of three ontologies:

    | ontology | bytes | top-level subjects | terms of that ontology | content digest |
    |---|---|---|---|---|
    | CO_334 Cassava | 1,254,224 then 1,254,174 | 1,994 then 1,992 | 1,985 both | same |
    | CO_370 Apple | 155,125 then 155,079 | 196 then 194 | 187 both | same |
    | CO_374 Red clover | 79,649 then 79,668 | 101 then 102 | 94 both | same |

    So checksumming the file to detect recuration reports a change that did not happen, and
    "the same byte count with a different hash" is not what this is — the byte count is one
    of the things that moves. What was stable across all six fetches is the set of terms of
    the ontology itself and a digest over them. Pin work to the `version` string, fetch
    once, keep the file, and compare digests rather than files. A digest difference between
    two fetches is still a question about which snapshot you were served before it is
    evidence of recuration.
14. **Two endpoints count the same quantity and disagree, for a quarter of the
    ontologies.** On 2026-12-22 a complete walk of `/traits/{id}` for all 40 listed
    ontologies finished for 37 of them — `SP`, `POLAPGEN_BARLEY` and `CO_369` answer 500 —
    and returned **5,999 distinct traits and 8,201 distinct observation variable ids**,
    against the **6,102 traits and 8,309 variables** `/ontos_stats` publishes. 26 of the 37
    agree with the statistics endpoint exactly; 11 do not, and in every one of the 11 the
    walk is the lower figure: Banana 302 against 331, Cowpea 169 against 201, Soybean 76
    against 83, Pearl millet 60 against 69, Chickpea 78 against 86, Pigeonpea 59 against
    62, Lentil 64 against 66, Groundnut 121 against 124, Rice 264 against 268, Cotton 173
    against 178, Sugar Kelp 67 against 68. The walk agrees with `/traits`'s own
    `totalCount` in all 37 cases, so the disagreement is between the two endpoints and not
    in the walk. The statistics endpoint is a second instrument, not a check on the first.
    Name which one a figure came from.

## Setup

Writes `cropont.py` into the current directory: standard library only, Python 3.9 or
later. Running the block again leaves an existing `cropont.py` alone.

```bash
if [ -e cropont.py ]; then echo "cropont.py already exists; not overwriting it"; else
cat > cropont.py <<'PY'
"""Small Crop Ontology client: ontologies and their licence fields, variables,
traits, counts and export."""
import http.client, json, re, tempfile, os, urllib.error, urllib.parse, urllib.request

API = "https://cropontology.org/brapi/v1"
RDF = "https://cropontology.org/ontology/{}/rdf"
STATS = "https://cropontology.org/ontos_stats"
HOST = "cropontology.org"
UA = "crop-ontology-skill/1.0 (heurekaskills)"
# An observation variable, trait, method or scale id: an ontology prefix, a colon, digits.
ID_RE = re.compile(r"^[A-Za-z0-9_]+:[0-9]+$")
ONT_RE = re.compile(r"^[A-Za-z0-9_]+$")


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
    `result` object on `/variables/{id}`. A 404, a 429, a 5xx, an HTML body at 200,
    a truncated body or an unreachable host is a failure, never a miss, and those
    raise CropOntError with the status attached.
    """

    def __init__(self, message, var_id=None):
        super().__init__(message)
        self.var_id = var_id


class _SameHost(urllib.request.HTTPRedirectHandler):
    """Refuse a redirect that leaves cropontology.org.

    A check on the URL you sent says nothing about the URL that answered.
    """

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urllib.parse.urlsplit(newurl).netloc.lower() != HOST:
            raise CropOntError(f"redirected off {HOST} to {newurl} — refused; whatever "
                               "that host returns is not this service's answer",
                               status=code, path=req.full_url)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


_OPENER = urllib.request.build_opener(_SameHost)


def _read(req, timeout, expect, label):
    """Open `req` and return a complete 200 body, or raise saying what arrived instead.

    Five ways a failure reads as "no data" unless you look for it: a status other
    than 200 (urllib hands 2xx to the caller, so a 206 partial arrives looking like
    success); a body that stops short of what the host framed; an empty body; an
    HTML error page served with status 200; and a redirect to another host.

    Truncation is caught where it is actually detected. urllib compares the body
    against the host's Content-Length (and against the chunk framing) itself and
    raises IncompleteRead, which is an HTTPException and so escapes a handler that
    only catches URLError — a short body otherwise surfaces as an unhandled
    exception rather than as this service's own failure. Measured: a stub declaring
    40 bytes and sending 5 raises IncompleteRead(5 bytes read, 35 more expected).
    """
    try:
        with _OPENER.open(req, timeout=timeout) as r:
            status, ctype = r.status, r.headers.get("Content-Type", "") or ""
            body = r.read()
    except urllib.error.HTTPError as e:
        try:
            head = e.read(600).decode("utf-8", "replace")
        except Exception:
            head = ""
        raise CropOntError(
            f"HTTP {e.code} for {label} — the service answered with an error; that is "
            "not the same as holding no such record",
            status=e.code, path=label, body_head=head,
            content_type=(e.headers.get("Content-Type", "") if e.headers else "")) from None
    except urllib.error.URLError as e:
        raise CropOntError(f"could not reach {label}: {e.reason} — no answer is not an "
                           "empty answer", path=label) from None
    except http.client.IncompleteRead as e:
        raise CropOntError(f"{label}: the body stopped short — {len(e.partial)} bytes "
                           f"arrived, {e.expected} more were framed; a truncated answer "
                           "is not a short one", path=label) from None
    except (http.client.HTTPException, ConnectionError, TimeoutError) as e:
        raise CropOntError(f"{label}: the connection failed part-way through the answer "
                           f"({type(e).__name__}: {e})", path=label) from None
    if status != 200:
        raise CropOntError(f"HTTP {status} for {label}; only 200 is a whole answer, and "
                           "206 is by definition a partial body",
                           status=status, path=label, content_type=ctype)
    if not body:
        raise CropOntError(f"{label}: HTTP 200 with an empty body",
                           status=status, path=label, content_type=ctype)
    if expect not in ctype.lower():
        raise CropOntError(f"{label}: HTTP 200 with Content-Type {ctype!r}, expected "
                           f"{expect!r} — an error page served as a success is the "
                           "commonest way a fault reads as no data",
                           status=status, path=label, content_type=ctype,
                           body_head=body[:600].decode("utf-8", "replace"))
    return body, status, ctype


def _advise(err, path):
    """Add this service's route-specific instruction, keeping the status intact."""
    base = path.split("?")[0]
    if err.status == 500 and base == "/variables":
        err.args = (err.args[0] + ". /calls advertises `variables` as a plain GET and it "
                    "answered HTTP 500 with a 4,064-byte HTML page on 2026-12-22, bare "
                    "and with pageSize=1. Scope by ontology with traits(ontology_id), or "
                    "fetch one id with variable(var_id). An advertised route answering "
                    "500 is broken, not empty.",)
    elif err.status == 500 and base.startswith("/traits/"):
        err.args = (err.args[0] + ". At this service an unknown ontology id and a real "
                    "server fault are both HTTP 500 with an HTML body, so check the id "
                    "against ontologies() before concluding either.",)
    return err


def _json(url, label, timeout=180):
    """GET a URL that should answer with JSON, and return the decoded value."""
    req = urllib.request.Request(url, headers={"User-Agent": UA,
                                               "Accept": "application/json"})
    try:
        body, status, ctype = _read(req, timeout, "json", label)
    except CropOntError as e:
        raise _advise(e, label) from None
    try:
        return json.loads(body)
    except ValueError:
        raise CropOntError(f"{label}: HTTP 200 and {len(body)} bytes that are not JSON",
                           status=status, path=label, content_type=ctype,
                           body_head=body[:600].decode("utf-8", "replace")) from None


def _get(path, timeout=180):
    """GET a BrAPI path and return the decoded JSON envelope."""
    env = _json(API + path, path, timeout)
    if not isinstance(env, dict) or "result" not in env:
        raise CropOntError(f"{path} returned no BrAPI result envelope", status=200,
                           path=path)
    return env


def stats(timeout=120):
    """The service's own published counts, from /ontos_stats — outside /brapi/v1.

    This endpoint is where the registry-wide figures come from: the service counts
    its own terms, variables, traits, methods and scales, overall and per crop. Three
    things to know before quoting them, all read on 2026-12-22.

    It covers 38 ontologies, not the 40 that /brapi/v1/ontologies returns: `SP` and
    `POLAPGEN_BARLEY` are absent from it. Its "Total number of terms", 24,829, is
    exactly variables + traits + methods + scales, while the per-crop "Number of
    terms" column sums to 25,278 — the two do not close, so say which you used. And
    it is a second instrument, not a check on the first: for CO_325 it reports 331
    traits where a walk of /traits/CO_325 returns 302.
    """
    d = _json(STATS, "/ontos_stats", timeout)
    if not isinstance(d, dict) or "summary CO crops" not in d:
        raise CropOntError("/ontos_stats did not return the summary object it documents",
                           status=200, path="/ontos_stats")
    overall = d["summary CO crops"]
    per = {r["Ontology ID"]: r for r in d.get("summary per crop", [])
           if isinstance(r, dict) and r.get("Ontology ID")}
    for key in ("Total number of terms", "Total number of variables",
                "Total number of traits", "Number of ontologies"):
        if key not in overall:
            raise CropOntError(f"/ontos_stats has no {key!r}")
    if len(per) != overall["Number of ontologies"]:
        raise CropOntError(f"/ontos_stats: {len(per)} per-crop rows against a declared "
                           f"{overall['Number of ontologies']} ontologies")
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

    Three shapes here: a bare list (/traits/{id}); an object whose `data` is a flat
    list (/calls, /variables/datatypes); and an object whose `data` is a list
    wrapping one list, so the records sit at data[0] (/ontologies).

    A single record (/variables/{id}) is not a collection and goes through _record,
    because there an empty object is this service's documented miss and must not be
    read as an empty collection.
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


def _walk(path_for_page, id_key, label, cap_hint):
    """Every record of a paged route here, walked around the off-by-one.

    `page=0` and `page=1` return the same first window; from `page=2` the offset is
    `(page - 1) * pageSize`; `totalPages` is computed as if paging were ordinary, so
    the last window sits at `page=totalPages`, one past where an ordinary client
    stops, and a page beyond that repeats the last window rather than coming back
    empty.

    So the walk asks for page 0 and then 2, 3, 4 … and stops on `totalCount` from
    the first page — never on `totalPages`, whose arithmetic does not hold here
    (see _check_count). Page 1 is never requested, so the off-by-one duplicate never
    enters, and any OTHER repeated id is therefore a real defect and is refused: a
    collection of n rows holding n-1 distinct ids passes every count and is still
    wrong. A later page must also agree with page 0's total and echo the page index
    it was asked for, and an empty page before the total is reached stops the walk
    rather than letting it run on.
    """
    first = _get(path_for_page(0))
    total = _pagination(first)["totalCount"]
    if total is None:
        raise CropOntError(f"{label}: the first page carries no totalCount, so a walk "
                           "cannot know when it has finished")
    if total < 0:
        raise CropOntError(f"{label}: totalCount is {total}")
    seen, out = set(), []

    def take(env, page):
        pag = _pagination(env)
        if pag["totalCount"] != total:
            raise CropOntError(f"{label}: page {page} reports totalCount "
                               f"{pag['totalCount']}, page 0 reported {total} — the "
                               "collection moved under the walk")
        if pag["currentPage"] is not None and pag["currentPage"] != page:
            raise CropOntError(f"{label}: asked for page {page}, the answer says "
                               f"currentPage {pag['currentPage']}")
        added = 0
        for rec in _rows(env, label):
            if not isinstance(rec, dict):
                raise CropOntError(f"{label}: page {page} holds a {type(rec).__name__}, "
                                   "not a record")
            rid = rec.get(id_key)
            if not rid:
                raise CropOntError(f"{label}: a record on page {page} has no {id_key}")
            if rid in seen:
                raise CropOntError(f"{label}: page {page} repeats {rid}, which an earlier "
                                   "row already carried — a repeated id is not a record, "
                                   "and a row count cannot see this")
            seen.add(rid)
            out.append(rec)
            added += 1
        return added

    take(first, 0)
    page = 2
    while len(out) < total:
        if page > cap_hint + 4:
            raise CropOntError(f"{label}: {len(out)} of {total} after {page} pages; "
                               "stopping rather than paging without end")
        if take(_get(path_for_page(page)), page) == 0:
            raise CropOntError(f"{label}: page {page} added nothing new and the walk is "
                               f"at {len(out)} of {total} — the collection is shorter "
                               "than the service says it is")
        page += 1
    if len(out) != total:
        raise CropOntError(f"{label}: walked {len(out)} distinct records, the service "
                           f"reports {total}")
    return out


def calls():
    """The routes this service advertises, checked against its own totalCount."""
    env = _get("/calls")
    return _check_count(_rows(env, "/calls"), _pagination(env), "/calls")


def datatypes():
    """The scale data types in use: Code, Duration, Nominal, Numerical, Ordinal, Text, Date."""
    env = _get("/variables/datatypes")
    return _check_count(_rows(env, "/variables/datatypes"), _pagination(env),
                        "/variables/datatypes")


def ontologies(page_size=100):
    """Every crop ontology, each with its version string and its own `licence` field.

    One window holds all 40 today. If the service ever answers with fewer rows than
    its own totalCount, that is honest pagination and the walk collects the rest
    rather than refusing the answer. A repeated ontology id is refused by the walk
    even when the row count matches.
    """
    return _walk(lambda p: f"/ontologies?page={p}&pageSize={page_size}", "ontologyDbId",
                 "/ontologies", max(1, 4000 // max(page_size, 1)))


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

    Walks around the paging defect (see _walk) and then refuses two things the row
    count alone cannot catch: a trait whose id belongs to another ontology, and a
    trait whose `observationVariables` is absent or null rather than a list — neither
    is an empty list, and that field is how discovery works here. Measured
    2026-12-22: all 5,999 traits across the 37 ontologies this route serves carry the
    field as a list, so the check refuses nothing the service currently returns.
    """
    if not ONT_RE.match(ontology_id):
        raise ValueError(f"{ontology_id!r} is not an ontology id such as CO_334")
    rows = _walk(lambda p: f"/traits/{ontology_id}?page={p}&pageSize={page_size}",
                 "traitDbId", f"/traits/{ontology_id}", max(1, 20000 // max(page_size, 1)))
    for t in rows:
        prefix = str(t["traitDbId"]).split(":")[0]
        if prefix != ontology_id:
            raise CropOntError(f"/traits/{ontology_id} returned {t['traitDbId']}, which "
                               f"belongs to {prefix} — a row count cannot see this")
        if not isinstance(t.get("observationVariables"), list):
            raise CropOntError(f"{t['traitDbId']}: observationVariables is "
                               f"{t.get('observationVariables')!r}, not a list. An absent "
                               "field and a null are not an empty list, and this field is "
                               "the discovery path")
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

    `copyright` is reported beside `licence` because it is the field a contributing
    centre's own terms would live in, and it is present and null on every record — so
    "BrAPI carries no per-contributor statement" is an empty field rather than an
    answer. `has_copyright_field` and `copyright` are kept apart for that reason.
    """
    out = []
    for o in ontologies():
        out.append({"ontologyDbId": o.get("ontologyDbId"),
                    "ontologyName": o.get("ontologyName"),
                    "version": o.get("version"),
                    "has_licence_field": "licence" in o,
                    "licence": o.get("licence"),
                    "has_copyright_field": "copyright" in o,
                    "copyright": o.get("copyright")})
    return out


def count_terms(ontology_ids=None, note=None):
    """Count what the service holds, per ontology: distinct traits and distinct
    variable ids those traits reference.

    Counts ids, not list lengths. Two traits can name the same variable, so summing
    `len(observationVariables)` counts links between traits and variables, not
    variables — which is a different number and usually a larger one.

    What this does NOT count: methods and scales, which have no collection route
    here, so the service's own term total cannot be reproduced from BrAPI. What it
    counts is stated in the keys it returns.
    """
    ids = [o["ontologyDbId"] for o in ontologies()] if ontology_ids is None \
        else list(ontology_ids)
    per, all_vars = {}, set()
    for oid in ids:
        rows = traits(oid)
        vs = set()
        for t in rows:
            vs.update(v for v in t["observationVariables"] if v)
        per[oid] = {"traits": len(rows), "distinct_variable_ids": len(vs),
                    "variable_links": sum(len(t["observationVariables"])
                                          for t in rows)}
        all_vars |= vs
        if note:
            note(oid, per[oid])
    return {"ontologies": len(ids), "traits": sum(p["traits"] for p in per.values()),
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
    """One TSV cell. 0, 0.0 and False are values, and only None is absent."""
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
# A term IRI in this service's RDF: .../rdf/CO_334:0000077, and a scale category
# hangs one level below it as .../rdf/CO_334:0103007/5. The ontology prefix sits
# before the colon, which is why it is matched there and not at the end of the path.
TERM_IRI_RE = re.compile(r"/([A-Za-z0-9_]+):[0-9]+(?:/|$)")


def _subjects(root):
    """Every rdf:about on a top-level element."""
    return [el.get(f"{{{RDFNS}}}about") for el in root
            if el.get(f"{{{RDFNS}}}about")]


def _owner(iri):
    """The ontology a Crop Ontology term IRI belongs to, or None if it is not a term."""
    m = TERM_IRI_RE.search(str(iri))
    return m.group(1) if m else None


def download_rdf(ontology_id, path):
    """Download one whole ontology as RDF/XML; publish the file only once it is valid.

    This route is outside /brapi/v1 and returns text/xml. Everything is checked
    before `os.replace` puts it where a reader will trust it: the status, the
    Content-Type, the completeness of the body, that it parses as XML, and that no
    term in it belongs to a DIFFERENT ontology. An HTML error page is a valid file,
    and overwriting a real ontology with one is how an outage becomes an empty
    result.

    A document with no terms at all is accepted and reported as such, because that is
    what an ontology with no traits looks like here rather than a fault.
    """
    import hashlib
    import xml.etree.ElementTree as ET
    if not ONT_RE.match(ontology_id):
        raise ValueError(f"{ontology_id!r} is not an ontology id such as CO_334")
    url = RDF.format(urllib.parse.quote(ontology_id, safe=""))
    req = urllib.request.Request(url, headers={"User-Agent": UA,
                                               "Accept": "application/rdf+xml, text/xml"})
    body, status, ctype = _read(req, 300, "xml", f"{ontology_id} RDF")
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
        subjects = _subjects(root)
        mine = [s for s in subjects if _owner(s) == ontology_id]
        foreign = sorted({o for o in (_owner(s) for s in subjects)
                          if o and o != ontology_id})
        # Refuse a file carrying ANOTHER ontology's terms. Do not refuse a file with no
        # terms at all: measured 2026-12-22, CO_369's RDF is 1,251 valid bytes holding
        # the six schema properties and the licensed ontology header and nothing else,
        # which is what an ontology with no traits looks like here. An earlier version
        # of this check refused exactly that.
        if foreign:
            raise CropOntError(f"{ontology_id}: the document parses but carries terms of "
                               f"{', '.join(foreign)} — this is another ontology's file",
                               status=status, content_type=ctype)
        os.replace(tmp.name, path)
    except BaseException:
        tmp.close()
        if os.path.exists(tmp.name):
            os.unlink(tmp.name)
        raise
    return {"ontologyDbId": ontology_id, "path": path, "bytes": len(body),
            "sha256": hashlib.sha256(body).hexdigest(), "content_type": ctype,
            "subjects": len(subjects), "subjects_of_this_ontology": len(mine),
            "subjects_of_other_ontologies": 0}


def rdf_license(path, ontology_id):
    """The dcterms:license statements in a downloaded RDF file, by subject.

    The subject is the whole question. In this service's RDF the licence sits on the
    `owl:Ontology` header, whose IRI is the shared namespace root
    `https://cropontology.org/rdf/` in every ontology's file — so the IRI does not
    identify the crop and the header's `rdfs:label` ("Cassava ontology") is what
    does. A licence on any other resource in the document says nothing about this
    ontology, and a reader that collects every `dcterms:license` element regardless
    of subject cannot tell those two apart.

    Returns a dict: `header` (the ontology header's subject, label and licences),
    `other` (every (subject, licence) pair that is not on the header) and
    `terms_of_this_ontology` (how many term subjects belong to `ontology_id`, so the
    caller can see the file is the one it asked for).
    """
    import xml.etree.ElementTree as ET
    root = ET.parse(path).getroot()
    header, other, mine = None, [], 0
    for el in root:
        subj = el.get(f"{{{RDFNS}}}about")
        if _owner(subj) == ontology_id:
            mine += 1
        lics = [(lic.get(f"{{{RDFNS}}}resource") or (lic.text or "").strip())
                for lic in el.iter(f"{{{DCT}}}license")]
        lics = [x for x in lics if x]
        is_header = el.tag == f"{{{OWL}}}Ontology"
        if is_header and header is None:
            label = next(((c.text or "").strip() for c in el
                          if c.tag == f"{{{RDFS}}}label"), "")
            header = {"subject": subj, "label": label, "licences": sorted(set(lics))}
        elif lics:
            other.extend((subj, x) for x in lics)
    return {"header": header, "other": other, "terms_of_this_ontology": mine}


LABELS = (f"{{{RDFS}}}label", f"{{{SKOS}}}altLabel", f"{{{SKOS}}}prefLabel")
TEXTS = (f"{{{SKOS}}}definition", f"{{{RDFS}}}comment", f"{{{OBO}}}IAO_0000115")


def rdf_digest(path, ontology_id):
    """A digest of one ontology's terms that survives re-downloading the file.

    What it covers, exactly: every top-level subject whose IRI is a term of
    `ontology_id`, and for each one its labels (rdfs:label, skos:prefLabel,
    skos:altLabel) and its definition text (skos:definition, rdfs:comment,
    obo:IAO_0000115), sorted so statement order does not matter. The ontology's own
    `owl:Ontology` header and the schema properties beside it are not terms and are
    not counted. Blank nodes (`rdf:nodeID`), which this service regenerates per
    request, are ignored by construction.

    What it does not cover: the relationships between terms (`rdfs:subClassOf` and
    the OWL restrictions), the contributor names, and any property outside those two
    sets. A recuration that only rewires relationships does not move this digest.
    The definitions ARE in it: a digest over ids and labels alone is unchanged by a
    rewritten definition, which is exactly the recuration you wanted to detect.

    Returns (term count, digest).
    """
    import hashlib
    import xml.etree.ElementTree as ET
    rows = set()
    for el in ET.parse(path).getroot():
        about = el.get(f"{{{RDFNS}}}about")
        if _owner(about) != ontology_id:
            continue
        labels = sorted((c.text or "").strip() for c in el if c.tag in LABELS)
        texts = sorted((c.text or "").strip() for c in el if c.tag in TEXTS)
        rows.add(about + "\t" + "|".join(labels) + "\t" + "|".join(texts))
    h = hashlib.sha256()
    for r in sorted(rows):
        h.update(r.encode("utf-8") + b"\n")
    return len(rows), h.hexdigest()
PY
echo "wrote cropont.py"; fi
```

## Read one variable

The composition is the record. Ask for a variable and you get its trait, its method and
its scale together, with the field metadata that makes two trials comparable.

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

Traits are listed per ontology and each one names the variables that measure it, so this
is the path that answers "which variables measure the thing this column is called". The
per-ontology variable collection in trap 2 lists the variables themselves but does not
group them under the trait, and the unfiltered collection answers 500 (trap 1).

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

One trait, several variables, measured differently. `CO_334:0000019` is storage root size
on a 7-point visual scale; reporting "Storage Root Size" without saying which variable
leaves the reader unable to compare anything.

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

Use this rather than your own paging loop. It skips the repeated window, reaches the last
one, refuses a repeated or foreign id, and checks the count it walked against the count
the service reports — so a change to the paging rule surfaces as an error instead of as
quiet loss.

**Count ids, not list lengths.** `sum(len(t["observationVariables"]))` counts *links*
between traits and variables: two traits naming the same variable count it twice. For
cassava the two happen to coincide; for banana they do not, and the difference is the
whole point of printing both.

```python
import cropont

for ontology in ("CO_334", "CO_325"):
    traits = cropont.traits(ontology)
    links = sum(len(t["observationVariables"]) for t in traits)
    distinct = {v for t in traits for v in t["observationVariables"] if v}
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

## What the service says it holds

The registry-wide figures are published by the service itself, at `/ontos_stats`. Read
them from there rather than restating them, and read trap 14 before comparing them with
anything you counted yourself.

```python
import cropont

s = cropont.stats()
o = s["overall"]
for k in ("Number of ontologies", "Total number of terms", "Total number of variables",
          "Total number of traits", "Total number of methods", "Total number of scales"):
    print(f"  {k:28} {o[k]}")
print("  per-crop 'Number of terms' sums to",
      sum(r["Number of terms"] for r in s["per_ontology"].values()))
print("  variables + traits + methods + scales =",
      o["Total number of variables"] + o["Total number of traits"]
      + o["Total number of methods"] + o["Total number of scales"])
print("  cassava:", s["per_ontology"]["CO_334"])
```

```text
  Number of ontologies         38
  Total number of terms        24829
  Total number of variables    8309
  Total number of traits       6102
  Total number of methods      6814
  Total number of scales       3604
  per-crop 'Number of terms' sums to 25278
  variables + traits + methods + scales = 24829
  cassava: {'Ontology ID': 'CO_334', 'Ontology name': 'Cassava', 'Number of terms': 1289, 'Number of variables': 379, 'Number of traits': 285, 'Number of methods': 297, 'Number of scales': 316}
```

The term total is the sum of the other four, and the per-crop term column does not agree
with it. Quote one and say which.

## Read the licence statements

```python
import cropont

rows = cropont.licence_fields()
print(len(rows), "ontology records;", sum(r["has_licence_field"] for r in rows),
      "carry a licence field;", sum(r["has_copyright_field"] for r in rows),
      "carry a copyright field")
print("distinct licence values:", sorted({r["licence"] for r in rows}))
print("records whose copyright field has a value:",
      sum(1 for r in rows if r["copyright"] is not None))
for r in rows[:3]:
    print(" ", r["ontologyDbId"], r["ontologyName"], "| version", r["version"], "|",
          r["licence"])
```

```text
40 ontology records; 40 carry a licence field; 40 carry a copyright field
distinct licence values: ['CC BY-SA 4.0']
records whose copyright field has a value: 0
  CO_370 Apple | version 2022-08-23 13:13:10.167000 | CC BY-SA 4.0
  CO_366 Bambara groundnut | version 2019-12-20 08:42:44.417000 | CC BY-SA 4.0
  CO_325 Banana | version 2019-04-18 10:45:39.767000 | CC BY-SA 4.0
```

The field's presence is the invariant; the value is a dated observation (see "Terms of
use"). Compare it against the RDF's own `dcterms:license` — on the ontology header, not on
whatever subject happens to carry one — before redistributing anything.

## Get the files

Two retrievals. The variable table is what you join a phenotyping dataset against: one row
per variable with its trait, method, scale, categories, scale bounds and decimal places,
growth stage, curating institution and the ontology's version and licence field, written
atomically. The RDF download is the whole ontology, including the `dcterms:license` triple
the table cannot carry — and it is published to its path only after the response has been
checked for status, content type, completeness, XML well-formedness and whether its
subjects belong to the ontology that was asked for. An HTML error page is a perfectly good
file, and overwriting a real ontology with one is how an outage becomes an empty result.

```python
import cropont

n = cropont.export_variables(["CO_321:0001199", "CO_334:0000009", "CO_334:0000019"],
                             "variables.tsv")
print(n, "rows")
print(open("variables.tsv").read().split("\n")[1][:110])

meta = cropont.download_rdf("CO_334", "CO_334.rdf")
print("CO_334.rdf:", meta["bytes"], "bytes,", meta["content_type"])
print("  subjects:", meta["subjects"], "of which CO_334 terms:",
      meta["subjects_of_this_ontology"])
lic = cropont.rdf_license("CO_334.rdf", "CO_334")
print("  licence on the ontology header:", lic["header"]["licences"],
      "| header label:", repr(lic["header"]["label"]))
print("  dcterms:license on any other subject:", lic["other"])
terms, digest = cropont.rdf_digest("CO_334.rdf", "CO_334")
print("  terms digested:", terms)
print("  content digest:", digest)
```

```text
3 rows
CO_321:0001199	GN_Calc_Grnm2	CO_321	Wheat	2019-02-15 09:19:11.054000	CC BY-SA 4.0	CO_321:0000017	Grain number	
CO_334.rdf: 1254174 bytes, text/xml; charset=utf-8
  subjects: 1992 of which CO_334 terms: 1985
  licence on the ontology header: ['https://creativecommons.org/licenses/by/4.0/'] | header label: 'Cassava ontology'
  dcterms:license on any other subject: []
  terms digested: 1985
  content digest: 6f1f5b05107f47e143ab0fa6849dd212559a17b53b3c6150a35b880d8a8d3c29
```

Use the content digest rather than a checksum of the file: a second download of the same
ontology comes back with different blank-node ids, a different statement order, a
different byte count and a different SHA-256, so a file hash cannot tell recuration from
serialisation churn or from a different snapshot (trap 13). Record the digest and the
ontology's `version` string with any answer you want to be reproducible — and read
`rdf_digest`'s own docstring for exactly which properties it covers, because a digest over
ids and labels alone is unmoved by a rewritten definition.

**And expect the content itself to move, and the service to disagree with itself about
what it holds.** This is a live curation tool: the figures it publishes at `/ontos_stats`
and the figures a complete walk returns are two instruments, and for banana they differ
(trap 14). Figures read from this service are true of the request that returned them.
Fetch once, keep the file, and report the digest and the date with any number you take
from it.

## Try it

**Data.** The live Crop Ontology BrAPI v1 service at `cropontology.org`: 40 ontology
records, open, no key. The data's terms are stated inconsistently by the service — CC BY
4.0 in the site footer and on the About page, CC BY-SA 4.0 on every BrAPI ontology record,
CC BY 4.0 inside the four RDF files that were read — which is itself one of the things
this block checks. Confirmed reachable on 2026-12-22. The block writes the helper, reads a
variable and pins every component of the composition by value, walks a whole ontology
through the paging defect, reproduces the defect to show what it costs, parses an ordinal
scale, reads the licence and copyright fields on every record, reads the service's own
statistics, downloads one ontology and checks the file before trusting it, and drives each
documented error path while asserting the status each one actually returns.

**Invariants** (a failure means the skill is wrong): a variable record carries `trait`,
`method` and `scale` objects, each with its own id, and every one of those ids and names
is the one named here — a record for another crop, trait, method or scale fails, not just
a record with another top-level id. Walking an ontology returns as many distinct traits as
the service reports, all of them carrying that ontology's prefix, and naive paging returns
a subset of the walk — strictly smaller wherever the service declares more than one page,
and not asserted to be smaller where it declares one, because there the defect cannot
arise. The unfiltered `/variables` route raises with **status 500 and an HTML
Content-Type**; an id the service does not hold raises `NotFound` **naming that id**; a
malformed id raises `ValueError`; an unknown ontology and a listed-but-unserved ontology
both raise with **status 500**. A search matching no trait returns an empty list, and a
declared `totalCount` of 0 with no rows is accepted rather than refused. Every ontology
record carries a `licence` field and a `copyright` field. Ordinal categories parse to one pair per point, blanks
included. `0`, `0.0` and `False` reach the export as values and only `None` is blank. The
downloaded RDF parses, its subjects belong to the ontology asked for, its `dcterms:license`
sits on the ontology header and nowhere else, and its content digest is unchanged by
rewriting every blank-node id and changed by editing one label.

**Observed values** (dated; a mismatch is drift to investigate): 40 ontology records
against `/ontos_stats`'s 38; 285 distinct traits in CO_334, of which naive paging finds
250; `CO_321:0001199` is `GN_Calc_Grnm2`, trait `CO_321:0000017` "Grain number", method
`CO_321:0000391` "GN Computation", scale `CO_321:0000392` "grain/m2", curated by CIMMYT;
every `licence` field reads `CC BY-SA 4.0` and every `copyright` field is null; CO_334's
RDF carries exactly one `dcterms:license`, `creativecommons.org/licenses/by/4.0/`, on a
header labelled "Cassava ontology", in about 1.25 MB over 1,985 CO_334 terms; on
2026-12-22. The byte count and the SHA-256 of an RDF fetch move between two fetches of the
same ontology and the block asserts neither — it prints both fetches side by side instead,
because two fetches disagreeing on bytes is a fact about the serialiser, not a test the
skill can pass (trap 13). The term count and the content digest were stable across six
fetches of three ontologies and are still printed rather than asserted, because one
session is not a guarantee.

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
HOST = "cropontology.org"
UA = "crop-ontology-skill/1.0 (heurekaskills)"
# An observation variable, trait, method or scale id: an ontology prefix, a colon, digits.
ID_RE = re.compile(r"^[A-Za-z0-9_]+:[0-9]+$")
ONT_RE = re.compile(r"^[A-Za-z0-9_]+$")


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
    `result` object on `/variables/{id}`. A 404, a 429, a 5xx, an HTML body at 200,
    a truncated body or an unreachable host is a failure, never a miss, and those
    raise CropOntError with the status attached.
    """

    def __init__(self, message, var_id=None):
        super().__init__(message)
        self.var_id = var_id


class _SameHost(urllib.request.HTTPRedirectHandler):
    """Refuse a redirect that leaves cropontology.org.

    A check on the URL you sent says nothing about the URL that answered.
    """

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urllib.parse.urlsplit(newurl).netloc.lower() != HOST:
            raise CropOntError(f"redirected off {HOST} to {newurl} — refused; whatever "
                               "that host returns is not this service's answer",
                               status=code, path=req.full_url)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


_OPENER = urllib.request.build_opener(_SameHost)


def _read(req, timeout, expect, label):
    """Open `req` and return a complete 200 body, or raise saying what arrived instead.

    Five ways a failure reads as "no data" unless you look for it: a status other
    than 200 (urllib hands 2xx to the caller, so a 206 partial arrives looking like
    success); a body that stops short of what the host framed; an empty body; an
    HTML error page served with status 200; and a redirect to another host.

    Truncation is caught where it is actually detected. urllib compares the body
    against the host's Content-Length (and against the chunk framing) itself and
    raises IncompleteRead, which is an HTTPException and so escapes a handler that
    only catches URLError — a short body otherwise surfaces as an unhandled
    exception rather than as this service's own failure. Measured: a stub declaring
    40 bytes and sending 5 raises IncompleteRead(5 bytes read, 35 more expected).
    """
    try:
        with _OPENER.open(req, timeout=timeout) as r:
            status, ctype = r.status, r.headers.get("Content-Type", "") or ""
            body = r.read()
    except urllib.error.HTTPError as e:
        try:
            head = e.read(600).decode("utf-8", "replace")
        except Exception:
            head = ""
        raise CropOntError(
            f"HTTP {e.code} for {label} — the service answered with an error; that is "
            "not the same as holding no such record",
            status=e.code, path=label, body_head=head,
            content_type=(e.headers.get("Content-Type", "") if e.headers else "")) from None
    except urllib.error.URLError as e:
        raise CropOntError(f"could not reach {label}: {e.reason} — no answer is not an "
                           "empty answer", path=label) from None
    except http.client.IncompleteRead as e:
        raise CropOntError(f"{label}: the body stopped short — {len(e.partial)} bytes "
                           f"arrived, {e.expected} more were framed; a truncated answer "
                           "is not a short one", path=label) from None
    except (http.client.HTTPException, ConnectionError, TimeoutError) as e:
        raise CropOntError(f"{label}: the connection failed part-way through the answer "
                           f"({type(e).__name__}: {e})", path=label) from None
    if status != 200:
        raise CropOntError(f"HTTP {status} for {label}; only 200 is a whole answer, and "
                           "206 is by definition a partial body",
                           status=status, path=label, content_type=ctype)
    if not body:
        raise CropOntError(f"{label}: HTTP 200 with an empty body",
                           status=status, path=label, content_type=ctype)
    if expect not in ctype.lower():
        raise CropOntError(f"{label}: HTTP 200 with Content-Type {ctype!r}, expected "
                           f"{expect!r} — an error page served as a success is the "
                           "commonest way a fault reads as no data",
                           status=status, path=label, content_type=ctype,
                           body_head=body[:600].decode("utf-8", "replace"))
    return body, status, ctype


def _advise(err, path):
    """Add this service's route-specific instruction, keeping the status intact."""
    base = path.split("?")[0]
    if err.status == 500 and base == "/variables":
        err.args = (err.args[0] + ". /calls advertises `variables` as a plain GET and it "
                    "answered HTTP 500 with a 4,064-byte HTML page on 2026-12-22, bare "
                    "and with pageSize=1. Scope by ontology with traits(ontology_id), or "
                    "fetch one id with variable(var_id). An advertised route answering "
                    "500 is broken, not empty.",)
    elif err.status == 500 and base.startswith("/traits/"):
        err.args = (err.args[0] + ". At this service an unknown ontology id and a real "
                    "server fault are both HTTP 500 with an HTML body, so check the id "
                    "against ontologies() before concluding either.",)
    return err


def _json(url, label, timeout=180):
    """GET a URL that should answer with JSON, and return the decoded value."""
    req = urllib.request.Request(url, headers={"User-Agent": UA,
                                               "Accept": "application/json"})
    try:
        body, status, ctype = _read(req, timeout, "json", label)
    except CropOntError as e:
        raise _advise(e, label) from None
    try:
        return json.loads(body)
    except ValueError:
        raise CropOntError(f"{label}: HTTP 200 and {len(body)} bytes that are not JSON",
                           status=status, path=label, content_type=ctype,
                           body_head=body[:600].decode("utf-8", "replace")) from None


def _get(path, timeout=180):
    """GET a BrAPI path and return the decoded JSON envelope."""
    env = _json(API + path, path, timeout)
    if not isinstance(env, dict) or "result" not in env:
        raise CropOntError(f"{path} returned no BrAPI result envelope", status=200,
                           path=path)
    return env


def stats(timeout=120):
    """The service's own published counts, from /ontos_stats — outside /brapi/v1.

    This endpoint is where the registry-wide figures come from: the service counts
    its own terms, variables, traits, methods and scales, overall and per crop. Three
    things to know before quoting them, all read on 2026-12-22.

    It covers 38 ontologies, not the 40 that /brapi/v1/ontologies returns: `SP` and
    `POLAPGEN_BARLEY` are absent from it. Its "Total number of terms", 24,829, is
    exactly variables + traits + methods + scales, while the per-crop "Number of
    terms" column sums to 25,278 — the two do not close, so say which you used. And
    it is a second instrument, not a check on the first: for CO_325 it reports 331
    traits where a walk of /traits/CO_325 returns 302.
    """
    d = _json(STATS, "/ontos_stats", timeout)
    if not isinstance(d, dict) or "summary CO crops" not in d:
        raise CropOntError("/ontos_stats did not return the summary object it documents",
                           status=200, path="/ontos_stats")
    overall = d["summary CO crops"]
    per = {r["Ontology ID"]: r for r in d.get("summary per crop", [])
           if isinstance(r, dict) and r.get("Ontology ID")}
    for key in ("Total number of terms", "Total number of variables",
                "Total number of traits", "Number of ontologies"):
        if key not in overall:
            raise CropOntError(f"/ontos_stats has no {key!r}")
    if len(per) != overall["Number of ontologies"]:
        raise CropOntError(f"/ontos_stats: {len(per)} per-crop rows against a declared "
                           f"{overall['Number of ontologies']} ontologies")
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

    Three shapes here: a bare list (/traits/{id}); an object whose `data` is a flat
    list (/calls, /variables/datatypes); and an object whose `data` is a list
    wrapping one list, so the records sit at data[0] (/ontologies).

    A single record (/variables/{id}) is not a collection and goes through _record,
    because there an empty object is this service's documented miss and must not be
    read as an empty collection.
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


def _walk(path_for_page, id_key, label, cap_hint):
    """Every record of a paged route here, walked around the off-by-one.

    `page=0` and `page=1` return the same first window; from `page=2` the offset is
    `(page - 1) * pageSize`; `totalPages` is computed as if paging were ordinary, so
    the last window sits at `page=totalPages`, one past where an ordinary client
    stops, and a page beyond that repeats the last window rather than coming back
    empty.

    So the walk asks for page 0 and then 2, 3, 4 … and stops on `totalCount` from
    the first page — never on `totalPages`, whose arithmetic does not hold here
    (see _check_count). Page 1 is never requested, so the off-by-one duplicate never
    enters, and any OTHER repeated id is therefore a real defect and is refused: a
    collection of n rows holding n-1 distinct ids passes every count and is still
    wrong. A later page must also agree with page 0's total and echo the page index
    it was asked for, and an empty page before the total is reached stops the walk
    rather than letting it run on.
    """
    first = _get(path_for_page(0))
    total = _pagination(first)["totalCount"]
    if total is None:
        raise CropOntError(f"{label}: the first page carries no totalCount, so a walk "
                           "cannot know when it has finished")
    if total < 0:
        raise CropOntError(f"{label}: totalCount is {total}")
    seen, out = set(), []

    def take(env, page):
        pag = _pagination(env)
        if pag["totalCount"] != total:
            raise CropOntError(f"{label}: page {page} reports totalCount "
                               f"{pag['totalCount']}, page 0 reported {total} — the "
                               "collection moved under the walk")
        if pag["currentPage"] is not None and pag["currentPage"] != page:
            raise CropOntError(f"{label}: asked for page {page}, the answer says "
                               f"currentPage {pag['currentPage']}")
        added = 0
        for rec in _rows(env, label):
            if not isinstance(rec, dict):
                raise CropOntError(f"{label}: page {page} holds a {type(rec).__name__}, "
                                   "not a record")
            rid = rec.get(id_key)
            if not rid:
                raise CropOntError(f"{label}: a record on page {page} has no {id_key}")
            if rid in seen:
                raise CropOntError(f"{label}: page {page} repeats {rid}, which an earlier "
                                   "row already carried — a repeated id is not a record, "
                                   "and a row count cannot see this")
            seen.add(rid)
            out.append(rec)
            added += 1
        return added

    take(first, 0)
    page = 2
    while len(out) < total:
        if page > cap_hint + 4:
            raise CropOntError(f"{label}: {len(out)} of {total} after {page} pages; "
                               "stopping rather than paging without end")
        if take(_get(path_for_page(page)), page) == 0:
            raise CropOntError(f"{label}: page {page} added nothing new and the walk is "
                               f"at {len(out)} of {total} — the collection is shorter "
                               "than the service says it is")
        page += 1
    if len(out) != total:
        raise CropOntError(f"{label}: walked {len(out)} distinct records, the service "
                           f"reports {total}")
    return out


def calls():
    """The routes this service advertises, checked against its own totalCount."""
    env = _get("/calls")
    return _check_count(_rows(env, "/calls"), _pagination(env), "/calls")


def datatypes():
    """The scale data types in use: Code, Duration, Nominal, Numerical, Ordinal, Text, Date."""
    env = _get("/variables/datatypes")
    return _check_count(_rows(env, "/variables/datatypes"), _pagination(env),
                        "/variables/datatypes")


def ontologies(page_size=100):
    """Every crop ontology, each with its version string and its own `licence` field.

    One window holds all 40 today. If the service ever answers with fewer rows than
    its own totalCount, that is honest pagination and the walk collects the rest
    rather than refusing the answer. A repeated ontology id is refused by the walk
    even when the row count matches.
    """
    return _walk(lambda p: f"/ontologies?page={p}&pageSize={page_size}", "ontologyDbId",
                 "/ontologies", max(1, 4000 // max(page_size, 1)))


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

    Walks around the paging defect (see _walk) and then refuses two things the row
    count alone cannot catch: a trait whose id belongs to another ontology, and a
    trait whose `observationVariables` is absent or null rather than a list — neither
    is an empty list, and that field is how discovery works here. Measured
    2026-12-22: all 5,999 traits across the 37 ontologies this route serves carry the
    field as a list, so the check refuses nothing the service currently returns.
    """
    if not ONT_RE.match(ontology_id):
        raise ValueError(f"{ontology_id!r} is not an ontology id such as CO_334")
    rows = _walk(lambda p: f"/traits/{ontology_id}?page={p}&pageSize={page_size}",
                 "traitDbId", f"/traits/{ontology_id}", max(1, 20000 // max(page_size, 1)))
    for t in rows:
        prefix = str(t["traitDbId"]).split(":")[0]
        if prefix != ontology_id:
            raise CropOntError(f"/traits/{ontology_id} returned {t['traitDbId']}, which "
                               f"belongs to {prefix} — a row count cannot see this")
        if not isinstance(t.get("observationVariables"), list):
            raise CropOntError(f"{t['traitDbId']}: observationVariables is "
                               f"{t.get('observationVariables')!r}, not a list. An absent "
                               "field and a null are not an empty list, and this field is "
                               "the discovery path")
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

    `copyright` is reported beside `licence` because it is the field a contributing
    centre's own terms would live in, and it is present and null on every record — so
    "BrAPI carries no per-contributor statement" is an empty field rather than an
    answer. `has_copyright_field` and `copyright` are kept apart for that reason.
    """
    out = []
    for o in ontologies():
        out.append({"ontologyDbId": o.get("ontologyDbId"),
                    "ontologyName": o.get("ontologyName"),
                    "version": o.get("version"),
                    "has_licence_field": "licence" in o,
                    "licence": o.get("licence"),
                    "has_copyright_field": "copyright" in o,
                    "copyright": o.get("copyright")})
    return out


def count_terms(ontology_ids=None, note=None):
    """Count what the service holds, per ontology: distinct traits and distinct
    variable ids those traits reference.

    Counts ids, not list lengths. Two traits can name the same variable, so summing
    `len(observationVariables)` counts links between traits and variables, not
    variables — which is a different number and usually a larger one.

    What this does NOT count: methods and scales, which have no collection route
    here, so the service's own term total cannot be reproduced from BrAPI. What it
    counts is stated in the keys it returns.
    """
    ids = [o["ontologyDbId"] for o in ontologies()] if ontology_ids is None \
        else list(ontology_ids)
    per, all_vars = {}, set()
    for oid in ids:
        rows = traits(oid)
        vs = set()
        for t in rows:
            vs.update(v for v in t["observationVariables"] if v)
        per[oid] = {"traits": len(rows), "distinct_variable_ids": len(vs),
                    "variable_links": sum(len(t["observationVariables"])
                                          for t in rows)}
        all_vars |= vs
        if note:
            note(oid, per[oid])
    return {"ontologies": len(ids), "traits": sum(p["traits"] for p in per.values()),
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
    """One TSV cell. 0, 0.0 and False are values, and only None is absent."""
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
# A term IRI in this service's RDF: .../rdf/CO_334:0000077, and a scale category
# hangs one level below it as .../rdf/CO_334:0103007/5. The ontology prefix sits
# before the colon, which is why it is matched there and not at the end of the path.
TERM_IRI_RE = re.compile(r"/([A-Za-z0-9_]+):[0-9]+(?:/|$)")


def _subjects(root):
    """Every rdf:about on a top-level element."""
    return [el.get(f"{{{RDFNS}}}about") for el in root
            if el.get(f"{{{RDFNS}}}about")]


def _owner(iri):
    """The ontology a Crop Ontology term IRI belongs to, or None if it is not a term."""
    m = TERM_IRI_RE.search(str(iri))
    return m.group(1) if m else None


def download_rdf(ontology_id, path):
    """Download one whole ontology as RDF/XML; publish the file only once it is valid.

    This route is outside /brapi/v1 and returns text/xml. Everything is checked
    before `os.replace` puts it where a reader will trust it: the status, the
    Content-Type, the completeness of the body, that it parses as XML, and that no
    term in it belongs to a DIFFERENT ontology. An HTML error page is a valid file,
    and overwriting a real ontology with one is how an outage becomes an empty
    result.

    A document with no terms at all is accepted and reported as such, because that is
    what an ontology with no traits looks like here rather than a fault.
    """
    import hashlib
    import xml.etree.ElementTree as ET
    if not ONT_RE.match(ontology_id):
        raise ValueError(f"{ontology_id!r} is not an ontology id such as CO_334")
    url = RDF.format(urllib.parse.quote(ontology_id, safe=""))
    req = urllib.request.Request(url, headers={"User-Agent": UA,
                                               "Accept": "application/rdf+xml, text/xml"})
    body, status, ctype = _read(req, 300, "xml", f"{ontology_id} RDF")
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
        subjects = _subjects(root)
        mine = [s for s in subjects if _owner(s) == ontology_id]
        foreign = sorted({o for o in (_owner(s) for s in subjects)
                          if o and o != ontology_id})
        # Refuse a file carrying ANOTHER ontology's terms. Do not refuse a file with no
        # terms at all: measured 2026-12-22, CO_369's RDF is 1,251 valid bytes holding
        # the six schema properties and the licensed ontology header and nothing else,
        # which is what an ontology with no traits looks like here. An earlier version
        # of this check refused exactly that.
        if foreign:
            raise CropOntError(f"{ontology_id}: the document parses but carries terms of "
                               f"{', '.join(foreign)} — this is another ontology's file",
                               status=status, content_type=ctype)
        os.replace(tmp.name, path)
    except BaseException:
        tmp.close()
        if os.path.exists(tmp.name):
            os.unlink(tmp.name)
        raise
    return {"ontologyDbId": ontology_id, "path": path, "bytes": len(body),
            "sha256": hashlib.sha256(body).hexdigest(), "content_type": ctype,
            "subjects": len(subjects), "subjects_of_this_ontology": len(mine),
            "subjects_of_other_ontologies": 0}


def rdf_license(path, ontology_id):
    """The dcterms:license statements in a downloaded RDF file, by subject.

    The subject is the whole question. In this service's RDF the licence sits on the
    `owl:Ontology` header, whose IRI is the shared namespace root
    `https://cropontology.org/rdf/` in every ontology's file — so the IRI does not
    identify the crop and the header's `rdfs:label` ("Cassava ontology") is what
    does. A licence on any other resource in the document says nothing about this
    ontology, and a reader that collects every `dcterms:license` element regardless
    of subject cannot tell those two apart.

    Returns a dict: `header` (the ontology header's subject, label and licences),
    `other` (every (subject, licence) pair that is not on the header) and
    `terms_of_this_ontology` (how many term subjects belong to `ontology_id`, so the
    caller can see the file is the one it asked for).
    """
    import xml.etree.ElementTree as ET
    root = ET.parse(path).getroot()
    header, other, mine = None, [], 0
    for el in root:
        subj = el.get(f"{{{RDFNS}}}about")
        if _owner(subj) == ontology_id:
            mine += 1
        lics = [(lic.get(f"{{{RDFNS}}}resource") or (lic.text or "").strip())
                for lic in el.iter(f"{{{DCT}}}license")]
        lics = [x for x in lics if x]
        is_header = el.tag == f"{{{OWL}}}Ontology"
        if is_header and header is None:
            label = next(((c.text or "").strip() for c in el
                          if c.tag == f"{{{RDFS}}}label"), "")
            header = {"subject": subj, "label": label, "licences": sorted(set(lics))}
        elif lics:
            other.extend((subj, x) for x in lics)
    return {"header": header, "other": other, "terms_of_this_ontology": mine}


LABELS = (f"{{{RDFS}}}label", f"{{{SKOS}}}altLabel", f"{{{SKOS}}}prefLabel")
TEXTS = (f"{{{SKOS}}}definition", f"{{{RDFS}}}comment", f"{{{OBO}}}IAO_0000115")


def rdf_digest(path, ontology_id):
    """A digest of one ontology's terms that survives re-downloading the file.

    What it covers, exactly: every top-level subject whose IRI is a term of
    `ontology_id`, and for each one its labels (rdfs:label, skos:prefLabel,
    skos:altLabel) and its definition text (skos:definition, rdfs:comment,
    obo:IAO_0000115), sorted so statement order does not matter. The ontology's own
    `owl:Ontology` header and the schema properties beside it are not terms and are
    not counted. Blank nodes (`rdf:nodeID`), which this service regenerates per
    request, are ignored by construction.

    What it does not cover: the relationships between terms (`rdfs:subClassOf` and
    the OWL restrictions), the contributor names, and any property outside those two
    sets. A recuration that only rewires relationships does not move this digest.
    The definitions ARE in it: a digest over ids and labels alone is unchanged by a
    rewritten definition, which is exactly the recuration you wanted to detect.

    Returns (term count, digest).
    """
    import hashlib
    import xml.etree.ElementTree as ET
    rows = set()
    for el in ET.parse(path).getroot():
        about = el.get(f"{{{RDFNS}}}about")
        if _owner(about) != ontology_id:
            continue
        labels = sorted((c.text or "").strip() for c in el if c.tag in LABELS)
        texts = sorted((c.text or "").strip() for c in el if c.tag in TEXTS)
        rows.add(about + "\t" + "|".join(labels) + "\t" + "|".join(texts))
    h = hashlib.sha256()
    for r in sorted(rows):
        h.update(r.encode("utf-8") + b"\n")
    return len(rows), h.hexdigest()
PY
python3 - <<'CHECK'
import hashlib, re, cropont

fails = []
def ok(cond, what):
    print(("  ok   " if cond else "  FAIL ") + what)
    if not cond: fails.append(what)

def raised(fn):
    try:
        fn()
    except BaseException as e:
        return e
    return None

print("1. a variable is a composition, and the values are the test")
v = cropont.variable("CO_321:0001199")
ok(v["observationVariableDbId"] == "CO_321:0001199", "echoes the id asked for")
ok(all(isinstance(v.get(k), dict) for k in ("trait", "method", "scale")),
   "carries trait, method and scale objects")
ok((v["name"], v["ontologyDbId"], v["ontologyName"], v["crop"], v["institution"])
   == ("GN_Calc_Grnm2", "CO_321", "Wheat", "Wheat", "CIMMYT"),
   f'{v["name"]} in {v["ontologyDbId"]}/{v["crop"]}, curated by {v["institution"]}')
ok((v["trait"]["traitDbId"], v["trait"]["name"]) == ("CO_321:0000017", "Grain number"),
   f'trait {v["trait"]["traitDbId"]} {v["trait"]["name"]!r}')
ok((v["method"]["methodDbId"], v["method"]["name"])
   == ("CO_321:0000391", "GN Computation"),
   f'method {v["method"]["methodDbId"]} {v["method"]["name"]!r}')
ok((v["scale"]["scaleDbId"], v["scale"]["name"], v["scale"]["dataType"])
   == ("CO_321:0000392", "grain/m2", "Numerical"),
   f'scale {v["scale"]["scaleDbId"]} {v["scale"]["name"]!r} ({v["scale"]["dataType"]})')
ok(v["growthStage"] == "After physiological maturity (DS87)",
   f'growth stage {v["growthStage"]!r}')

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

print("3. an ordinal scale parses to one pair per point, on the scale named")
rec = cropont.variable("CO_334:0000019")
ok((rec["trait"]["traitDbId"], rec["trait"]["name"])
   == ("CO_334:0000492", "Storage Root Size"),
   f'trait {rec["trait"]["traitDbId"]} {rec["trait"]["name"]!r}')
ok((rec["scale"]["scaleDbId"], rec["scale"]["dataType"])
   == ("CO_334:0100494", "Ordinal"),
   f'scale {rec["scale"]["scaleDbId"]} ({rec["scale"]["dataType"]})')
cats = cropont.scale_categories(rec)
ok([c for c, _ in cats] == list("1234567"), f"7 points: {[c for c, _ in cats]}")
ok([l for _, l in cats] == ["", "", "Short", "", "Medium", "", "Long"],
   "blank labels preserved as unlabelled points")

print("4. what every ontology record says about its own terms")
rows = cropont.licence_fields()
ok(rows and all(r["has_licence_field"] for r in rows),
   f"all {len(rows)} records carry a licence field")
ok(rows and all(r["has_copyright_field"] for r in rows),
   "all of them carry a copyright field too")
print("     licence values:", sorted({r["licence"] for r in rows}))
print("     copyright values:", sorted({repr(r["copyright"]) for r in rows}))
st = cropont.stats()
ok(st["overall"]["Number of ontologies"] <= len(rows),
   f'/ontos_stats counts {st["overall"]["Number of ontologies"]} ontologies where BrAPI '
   f'lists {len(rows)}')
print("     /ontos_stats totals:",
      {k: v for k, v in st["overall"].items() if k != "Crops"})
print("     CO_334 there:", st["per_ontology"]["CO_334"], "| walked:", len(walked),
      "traits — see trap 14")

print("5. error paths refuse, and the status is the assertion")
e = raised(lambda: cropont._get("/variables?pageSize=2"))
ok(isinstance(e, cropont.CropOntError) and e.status == 500
   and "html" in (e.content_type or "").lower(),
   f'advertised /variables: {type(e).__name__} status={getattr(e, "status", None)} '
   f'type={getattr(e, "content_type", None)!r}')
e = raised(lambda: cropont.variable("CO_321:9999999"))
ok(isinstance(e, cropont.NotFound) and e.var_id == "CO_321:9999999",
   f'an id the service does not hold: {type(e).__name__} naming '
   f'{getattr(e, "var_id", None)!r}')
e = raised(lambda: cropont.variable("CO_321_0001199"))
ok(isinstance(e, ValueError), f"a malformed id: {type(e).__name__}")
e = raised(lambda: cropont.traits("CO_999"))
ok(isinstance(e, cropont.CropOntError) and e.status == 500,
   f'an unknown ontology: {type(e).__name__} status={getattr(e, "status", None)}')
e = raised(lambda: cropont.traits("POLAPGEN_BARLEY"))
ok(isinstance(e, cropont.CropOntError) and e.status == 500,
   f'a LISTED ontology whose traits route is faulty: {type(e).__name__} '
   f'status={getattr(e, "status", None)}')
ok([cropont._cell(x) for x in (0, 0.0, False, None, "")] == ["0", "0.0", "False", "", ""],
   "0, 0.0 and False export as values; only None is blank")

print("6. an empty answer is an answer, not a failure")
ok(cropont.find_variables("CO_374", "zzqqxx") == [],
   "a search matching no trait in CO_374 returns an empty list")
ok(cropont._check_count([], {"totalCount": 0, "totalPages": 1, "pageSize": 50,
                             "currentPage": 0}, "a declared empty collection") == [],
   "a declared totalCount of 0 with no rows is accepted, not refused")
print("     cassava traits with an empty observationVariables list:",
      sum(1 for t in walked if t["observationVariables"] == []),
      "of", len(walked), "— an empty list is a value, and traits() has already refused "
      "the case where the key is missing")
# CO_369 is credited with 0 traits by /ontos_stats, and its traits route answers 500
# rather than an empty list, so at this service the empty direction cannot be shown on
# that route at all. That is the same defect from the other side, and it is asserted as
# the status it is, not glossed as "no traits".
e = raised(lambda: cropont.traits("CO_369"))
ok(isinstance(e, cropont.CropOntError) and e.status == 500,
   f'CO_369, which /ontos_stats credits with 0 traits, answers '
   f'{getattr(e, "status", None)} rather than an empty list')

print("7. the RDF file is checked before it is trusted")
a = cropont.download_rdf("CO_334", "a.rdf")
ok("xml" in a["content_type"], f'{a["bytes"]} bytes of {a["content_type"]}')
ok(a["subjects_of_this_ontology"] > 1000,
   f'{a["subjects_of_this_ontology"]} of {a["subjects"]} subjects are CO_334 terms')
lic = cropont.rdf_license("a.rdf", "CO_334")
ok(lic["header"]["licences"] == ["https://creativecommons.org/licenses/by/4.0/"],
   f'dcterms:license on the ontology header: {lic["header"]["licences"]}')
ok("cassava" in (lic["header"]["label"] or "").lower(),
   f'that header is labelled {lic["header"]["label"]!r}')
ok(lic["other"] == [],
   f'dcterms:license on any other subject: {lic["other"]}')
n, dg = cropont.rdf_digest("a.rdf", "CO_334")
ok((n, dg) == cropont.rdf_digest("a.rdf", "CO_334"),
   f"the digest is deterministic for a file ({n} terms)")
raw = open("a.rdf", encoding="utf-8").read()
churn = re.sub(r'rdf:nodeID="(N[0-9a-f]+)"',
               lambda m: 'rdf:nodeID="N%s"' % hashlib.md5(m.group(1).encode()).hexdigest(),
               raw)
ok(churn != raw, "every blank-node id in a local copy was rewritten")
open("churn.rdf", "w", encoding="utf-8").write(churn)
ok(cropont.rdf_digest("churn.rdf", "CO_334") == (n, dg),
   "rewriting every blank-node id leaves the digest alone")
edited = raw.replace("</rdfs:label>", "-EDIT</rdfs:label>", 1)
ok(edited != raw, "one label in a local copy was edited")
open("edited.rdf", "w", encoding="utf-8").write(edited)
ok(cropont.rdf_digest("edited.rdf", "CO_334")[1] != dg,
   "one changed label changes the digest — a constant digest cannot pass this")
b = cropont.download_rdf("CO_334", "b.rdf")
nb, db = cropont.rdf_digest("b.rdf", "CO_334")
print(f"     two fetches: {a['bytes']} vs {b['bytes']} bytes, SHA-256 "
      f"{'same' if a['sha256'] == b['sha256'] else 'DIFFERENT'}, {n} vs {nb} terms, "
      f"content digest {'same' if dg == db else 'DIFFERENT'} — trap 13, nothing asserted")

print()
print("FAILED: " + "; ".join(fails) if fails else "all checks passed")
raise SystemExit(1 if fails else 0)
CHECK
```

```text
1. a variable is a composition, and the values are the test
  ok   echoes the id asked for
  ok   carries trait, method and scale objects
  ok   GN_Calc_Grnm2 in CO_321/Wheat, curated by CIMMYT
  ok   trait CO_321:0000017 'Grain number'
  ok   method CO_321:0000391 'GN Computation'
  ok   scale CO_321:0000392 'grain/m2' (Numerical)
  ok   growth stage 'After physiological maturity (DS87)'
2. paging — the fix, and what the defect costs
  ok   walked all 285 distinct traits
  ok   every trait walked carries the CO_334 prefix
  ok   naive page=0..5 finds a subset of the walk
  ok   naive page=0..5 finds 250 of 285
3. an ordinal scale parses to one pair per point, on the scale named
  ok   trait CO_334:0000492 'Storage Root Size'
  ok   scale CO_334:0100494 (Ordinal)
  ok   7 points: ['1', '2', '3', '4', '5', '6', '7']
  ok   blank labels preserved as unlabelled points
4. what every ontology record says about its own terms
  ok   all 40 records carry a licence field
  ok   all of them carry a copyright field too
     licence values: ['CC BY-SA 4.0']
     copyright values: ['None']
  ok   /ontos_stats counts 38 ontologies where BrAPI lists 40
     /ontos_stats totals: {'Total number of terms': 24829, 'Total number of variables': 8309, 'Total number of traits': 6102, 'Total number of methods': 6814, 'Total number of scales': 3604, 'Number of ontologies': 38}
     CO_334 there: {'Ontology ID': 'CO_334', 'Ontology name': 'Cassava', 'Number of terms': 1289, 'Number of variables': 379, 'Number of traits': 285, 'Number of methods': 297, 'Number of scales': 316} | walked: 285 traits — see trap 14
5. error paths refuse, and the status is the assertion
  ok   advertised /variables: CropOntError status=500 type='text/html; charset=UTF-8'
  ok   an id the service does not hold: NotFound naming 'CO_321:9999999'
  ok   a malformed id: ValueError
  ok   an unknown ontology: CropOntError status=500
  ok   a LISTED ontology whose traits route is faulty: CropOntError status=500
  ok   0, 0.0 and False export as values; only None is blank
6. an empty answer is an answer, not a failure
  ok   a search matching no trait in CO_374 returns an empty list
  ok   a declared totalCount of 0 with no rows is accepted, not refused
     cassava traits with an empty observationVariables list: 0 of 285 — an empty list is a value, and traits() has already refused the case where the key is missing
  ok   CO_369, which /ontos_stats credits with 0 traits, answers 500 rather than an empty list
7. the RDF file is checked before it is trusted
  ok   1254174 bytes of text/xml; charset=utf-8
  ok   1985 of 1992 subjects are CO_334 terms
  ok   dcterms:license on the ontology header: ['https://creativecommons.org/licenses/by/4.0/']
  ok   that header is labelled 'Cassava ontology'
  ok   dcterms:license on any other subject: []
  ok   the digest is deterministic for a file (1985 terms)
  ok   every blank-node id in a local copy was rewritten
  ok   rewriting every blank-node id leaves the digest alone
  ok   one label in a local copy was edited
  ok   one changed label changes the digest — a constant digest cannot pass this
     two fetches: 1254174 vs 1254198 bytes, SHA-256 DIFFERENT, 1985 vs 1985 terms, content digest same — trap 13, nothing asserted

all checks passed
```

## Sources

- The service, its About page, its API help page and its site footer, `cropontology.org`,
  read 2026-12-22.
- Shrestha et al. 2010, *AoB Plants*, PMID:22476066 — the trait ontology for breeders' data.
- Shrestha et al. 2012, *Front Physiol*, PMID:22934074 — the Crop Ontology as developed by the crop communities of practice.
- Selby et al. 2019, *Bioinformatics*, PMID:30903186 — BrAPI, the API grammar this service speaks.
- Karabulut et al. 2023, *Front Plant Sci*, PMID:37255566 — a crop ontology built on it (sainfoin, `CO_369`).
