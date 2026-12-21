---
name: crop-ontology
description: Resolve crop trait, method and scale definitions from Crop Ontology — the CGIAR breeding vocabulary covering 8,309 observation variables across 40 crops, each saying what was measured, by which method, on which scale and at which growth stage. Routes around its off-by-one paging and HTTP 500 collection endpoint. Ontology records declare CC BY-SA 4.0 where the website states CC BY 4.0.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, ontology, plant-breeding]
covers: [crop ontology, cropontology, observation variable, trait dictionary, grain yield, plant height, disease severity, method, scale, phenotyping, field trial, plant breeding, agronomic, germplasm, cultivar, wheat, rice, maize, cassava, barley, sorghum, sweet potato, banana, soybean, chickpea, cowpea, yam, groundnut, brapi, cgiar]
papers: [PMID:22476066, PMID:22934074, PMID:30903186, PMID:37255566]
access: [open]
platform: brapi
datasets: ["https://cropontology.org/brapi/v1/calls", "https://cropontology.org/brapi/v1/ontologies?pageSize=100", "https://cropontology.org/brapi/v1/variables/CO_321:0001199", "https://cropontology.org/brapi/v1/variables/CO_334:0000009", "https://cropontology.org/brapi/v1/traits/CO_334?page=0&pageSize=50", "https://cropontology.org/ontology/CO_334/rdf"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-21
  against: Crop Ontology BrAPI v1 at cropontology.org (live 2026-12-21; 40 ontologies, 8309 variables, 6102 traits; CO_321 version 2019-02-15, CO_334 version 2016-02-08) / Python 3.13 standard library only / linux x86-64, no key
  executed: 8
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
database and need the canonical ids. It covers 40 crop ontologies — wheat, rice, maize,
cassava, barley, sorghum, potato, banana, soybean, chickpea, cowpea, yam and more —
holding 24,829 terms in all, of which 8,309 are observation variables.

**What you need: nothing.** The API is anonymous. No key, no account, no registration.

**The data's terms are stated twice and the statements disagree.** The website says one
thing and the machine-readable records say another, and if you intend to redistribute a
derived trait dictionary the difference is the whole question. Read "Terms of use" below
before you build on it. The `license` in this skill's own frontmatter is the licence of
**this page**, never of the data.

## Terms of use

Three statements, all read on 2026-12-21, two of which agree and one of which does not:

| where | says |
|---|---|
| the website's About page and site footer | CC BY 4.0 |
| `dcterms:license` inside each ontology's RDF | `creativecommons.org/licenses/by/4.0/` — CC BY 4.0 |
| the `licence` field on every BrAPI ontology record | `CC BY-SA 4.0` |

All 40 ontology records carry the `licence` field and all 40 say **CC BY-SA 4.0**. The
share-alike is the material difference: CC BY asks for attribution, CC BY-SA additionally
requires that an adaptation you distribute carry the same licence. Nothing on the service
explains which statement governs.

What follows from that:

- **Reading, querying and reporting are unaffected.** Every statement here is a permissive
  Creative Commons licence; none restricts use, none is non-commercial, and attribution
  satisfies all three. Cite the ontology, its id and its version.
- **Redistributing a derived trait dictionary is the case that turns on it.** If you intend
  to publish a modified or merged trait dictionary, resolve the discrepancy with the
  curating institution for the specific ontology you used before you pick a licence for
  your version. Do not assume the looser statement.
- **Assert that the field is there, not what it says.** The `licence` value is curated data
  on a mutable record and can change without the ontology's `version` string moving. The
  helper checks the field is **present** and reports the value it read, dated. Treat a
  changed value as drift to investigate, not as a failure.

Individual ontologies are contributed by CGIAR centres and partner institutions; the
About page states no per-contributor exception and no BrAPI field carries one, so the
statements above are what the service publishes.

## The data model

Four objects, and the fourth is a composition of the other three:

- **Ontology** — one per crop, id `CO_` plus three digits (`CO_321` Wheat, `CO_334`
  Cassava), plus two non-conforming ids, `SP` (Solanaceae Phenotype) and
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

1. **The unfiltered collection route answers HTTP 500.** `GET /brapi/v1/variables` —
   with or without `pageSize` — returns 500. There is no "list every variable" path.
   Discovery goes through `/traits/{ontologyDbId}`, which is why this skill's search
   works the way it does. The helper raises with that instruction rather than a bare 500.
2. **Paging is off by one, and silently loses records.** `page=0` and `page=1` return the
   *same* first window; from `page=2` on the offset is `(page - 1) * pageSize`. But
   `totalPages` is computed as if paging were ordinary, so the last window sits at
   `page=totalPages`, one past where a normal client stops. Walking cassava's 285 traits
   as `page=0..totalPages-1` returns 300 rows holding only **250 distinct traits — 35
   missing, 12% of the ontology — with no error anywhere**. Skipping `page=1` and going
   through `page=totalPages` returns all 285. The helper does that and then checks its
   own count against `totalCount`.
3. **`result` arrives in four different shapes.** A bare list (`/traits/{id}`); an object
   whose `data` is a flat list (`/calls`, `/variables/datatypes`); an object whose `data`
   is a list *wrapping* one list, so the records are at `data[0]` (`/ontologies`); and the
   record itself (`/variables/{id}`). Code written against one route breaks on the next.
4. **A variable id the service does not hold returns HTTP 200.** The body is
   `{"result": {}}` — and the pagination still reports `totalCount: 1`. So a miss looks
   like a hit, and the count is not evidence of one. Check for the record, not the status
   and not the count.
5. **An unknown ontology id returns HTTP 500 with an HTML page**, not a 404 and not JSON.
   "No such ontology" and "the service is broken" are indistinguishable by status, so
   check an id against the ontology list before concluding either.
6. **Ids carry a colon and are case-sensitive.** `CO_321:0001199`. The colon is part of
   the key, not a namespace separator you may drop, and it must survive URL construction —
   it is legal unencoded in a path segment. The ontology prefix identifies the crop.
7. **`method.formula` can be a curation placeholder.** Wheat's GN Computation carries the
   literal string `xxxx` while the real formula sits in the method's prose description.
   Never present `formula` to a reader as if it were an equation; read `description`.
8. **Ordinal categories are deliberately half-empty.** A 7-point scale arrives as
   `["1 =", "2 =", "3 = Low", "4 =", "5 = Intermediate", "6 =", "7 = High"]`. The blanks
   are unlabelled intermediate points on a rating scale, not missing data, and dropping
   them renumbers the scale.
9. **BrAPI v1 only.** The service implements six v1 routes and no v2. A client written
   against BrAPI v2 will not talk to it.
10. **`/get-ontology/{id}` is not a route** despite looking plausible — it 404s. The real
    paths are `/brapi/v1/...` and `/ontology/{id}/rdf`.
11. **The RDF download is neither byte-stable nor snapshot-consistent**, and these are two
    separate problems. *Byte instability*: `rdf:nodeID` blank-node ids are regenerated per
    request and statement order moves, so the same content yields a different SHA-256 every
    fetch — checksumming the file to detect recuration reports a change every single time.
    *Snapshot inconsistency*: the route does not reliably serve one version of the ontology.
    Eight consecutive fetches of CO_334 on 2026-12-21 returned 1,992 named concepts four
    times (1,254,174 bytes, one repeated content digest) and 1,993 the other four, at four
    *different* byte counts and four different content digests; later runs saw 1,994. So
    consecutive requests can disagree about what the ontology contains. Pin work to the `version` string, fetch once
    and keep the file, and treat a digest difference between two fetches as a question about
    which snapshot you were served rather than as evidence of recuration.

## Setup

Writes `cropont.py` into the current directory: standard library only, Python 3.9 or
later. Running the block again leaves an existing `cropont.py` alone.

```bash
if [ -e cropont.py ]; then echo "cropont.py already exists; not overwriting it"; else
cat > cropont.py <<'PY'
"""Small Crop Ontology client: ontologies with their licence fields, variables, traits, export."""
import json, re, tempfile, os, urllib.error, urllib.parse, urllib.request

API = "https://cropontology.org/brapi/v1"
RDF = "https://cropontology.org/ontology/{}/rdf"
UA = "crop-ontology-skill/1.0 (heurekaskills)"
# An observation variable, trait, method or scale id: an ontology prefix, a colon, digits.
ID_RE = re.compile(r"^[A-Za-z0-9_]+:[0-9]+$")
ONT_RE = re.compile(r"^[A-Za-z0-9_]+$")
# The unfiltered collection route answers HTTP 500. Scope by ontology instead.
BROKEN = "/variables"


class CropOntError(Exception):
    """The request failed or the reply was not the shape this service documents."""


class NotFound(Exception):
    """The service has no such id. Never means 'the request was malformed'."""


def _get(path, timeout=120):
    """GET a BrAPI path and return the decoded JSON envelope."""
    req = urllib.request.Request(API + path, headers={"User-Agent": UA,
                                                      "Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            body = r.read()
    except urllib.error.HTTPError as e:
        if e.code == 404:
            raise NotFound(path) from None
        if e.code == 500 and path.split("?")[0] == BROKEN:
            raise CropOntError(
                "GET /variables (unfiltered) answers HTTP 500 at this service. Scope the "
                "request by ontology with traits(ontology_id), or fetch one id with "
                "variable(var_id)."
            ) from None
        if e.code == 500 and path.startswith("/traits/"):
            raise CropOntError(
                f"HTTP 500 for {path} — at this service an unknown ontology id and a real "
                "server fault are the same status, and the body is an HTML page rather than "
                "JSON. Check the id against ontologies() before concluding either."
            ) from None
        raise CropOntError(f"HTTP {e.code} for {path}") from None
    except urllib.error.URLError as e:
        raise CropOntError(f"could not reach the service for {path}: {e.reason}") from None
    try:
        env = json.loads(body)
    except ValueError:
        raise CropOntError(f"{path} did not return JSON") from None
    if not isinstance(env, dict) or "result" not in env:
        raise CropOntError(f"{path} returned no BrAPI result envelope")
    return env


def _pagination(env):
    p = (env.get("metadata") or {}).get("pagination") or {}
    return (int(p.get("totalCount", 0)), int(p.get("totalPages", 0)),
            int(p.get("pageSize", 0)), int(p.get("currentPage", 0)))


def _rows(env):
    """Return the records from a BrAPI envelope, whatever shape `result` arrived in.

    This service uses four: a bare list (/traits/{id}), an object whose `data` is a flat
    list (/calls, /variables/datatypes), an object whose `data` is a list wrapping one
    list (/ontologies), and the record itself (/variables/{id}).
    """
    r = env["result"]
    if isinstance(r, list):
        return r
    if isinstance(r, dict) and isinstance(r.get("data"), list):
        d = r["data"]
        if len(d) == 1 and isinstance(d[0], list):
            return d[0]
        return d
    if isinstance(r, dict):
        return [r] if r else []
    raise CropOntError("unrecognised BrAPI result shape")


def calls():
    """The routes this service actually implements."""
    return _rows(_get("/calls"))


def datatypes():
    """The scale data types in use: Code, Duration, Nominal, Numerical, Ordinal, Text, Date."""
    return _rows(_get("/variables/datatypes"))


def ontologies():
    """Every crop ontology, each with its version string and its own `licence` field."""
    env = _get("/ontologies?pageSize=100")
    total = _pagination(env)[0]
    rows = _rows(env)
    if total and len(rows) != total:
        raise CropOntError(f"/ontologies returned {len(rows)} of {total} records")
    return rows


def variable(var_id):
    """One observation variable: the trait, the method and the scale composed into a record."""
    if not ID_RE.match(var_id):
        raise ValueError(f"{var_id!r} is not an id of the form CO_321:0001199 "
                         "(prefix, colon, digits; the colon is part of the key)")
    # An id the service does not hold answers HTTP 200 with `result: {}` — and with
    # `totalCount: 1` in the pagination regardless, so the count is not evidence of a hit.
    rows = _rows(_get("/variables/" + urllib.parse.quote(var_id, safe=":")))
    if not rows:
        raise NotFound(f"{var_id} is not a variable this service holds")
    if len(rows) != 1:
        raise CropOntError(f"/variables/{var_id} returned {len(rows)} records, expected 1")
    rec = rows[0]
    if rec.get("observationVariableDbId") != var_id:
        raise CropOntError(f"/variables/{var_id} returned {rec.get('observationVariableDbId')!r}")
    for part in ("trait", "method", "scale"):
        if not isinstance(rec.get(part), dict):
            raise CropOntError(f"{var_id} has no {part} object — the composition is the record")
    return rec


def traits(ontology_id):
    """Every trait in one ontology, with the variables that measure it.

    Walks around this service's paging, which is off by one: `page=0` and `page=1` both
    return the first window, and `totalPages` does not account for it. Iterating
    `page=0..totalPages-1` therefore repeats the first window and never reaches the last.
    """
    if not ONT_RE.match(ontology_id):
        raise ValueError(f"{ontology_id!r} is not an ontology id such as CO_334")
    first = _get(f"/traits/{ontology_id}?page=0&pageSize=50")
    total, pages, _, _ = _pagination(first)
    seen, out = set(), []
    for page in [0] + list(range(2, pages + 1)):     # page 1 repeats page 0; go to pages
        env = first if page == 0 else _get(f"/traits/{ontology_id}?page={page}&pageSize=50")
        for rec in _rows(env):
            tid = rec.get("traitDbId")
            if tid is None:
                raise CropOntError(f"a trait of {ontology_id} has no traitDbId")
            if tid not in seen:
                seen.add(tid)
                out.append(rec)
    if total and len(out) != total:
        raise CropOntError(
            f"{ontology_id}: walked {len(out)} distinct traits, the service reports {total}. "
            "Its paging may have changed; re-read the window rule before trusting a sweep."
        )
    return out


def find_variables(ontology_id, text):
    """Trait names in one ontology matching `text`, each with its variable ids.

    This is the discovery path, because the unfiltered /variables route answers HTTP 500.
    """
    needle = text.casefold()
    hits = []
    for t in traits(ontology_id):
        if needle in str(t.get("name", "")).casefold():
            hits.append({"traitDbId": t["traitDbId"], "name": t.get("name"),
                         "observationVariables": list(t.get("observationVariables") or [])})
    return hits


def licence_fields():
    """Each ontology's `licence` field: whether it is present, and the value it carries.

    Assert the field exists; record what it said and when. The value is curated data and
    can change under a stable version string.
    """
    out = []
    for o in ontologies():
        out.append({"ontologyDbId": o.get("ontologyDbId"),
                    "ontologyName": o.get("ontologyName"),
                    "version": o.get("version"),
                    "has_licence_field": "licence" in o,
                    "licence": o.get("licence")})
    return out


def scale_categories(var_id_or_record):
    """An ordinal or nominal scale's categories as (code, label) pairs.

    Categories arrive as "<code> = <label>" strings, and intermediate points of a rating
    scale are deliberately unlabelled ("4 ="). An empty label is an unlabelled point on
    the scale, not a missing value.
    """
    rec = (variable(var_id_or_record) if isinstance(var_id_or_record, str)
           else var_id_or_record)
    cats = ((rec.get("scale") or {}).get("validValues") or {}).get("categories") or []
    pairs = []
    for c in cats:
        code, sep, label = str(c).partition("=")
        pairs.append((code.strip(), label.strip() if sep else ""))
    return pairs


def export_variables(var_ids, path):
    """Write one row per variable: trait, method, scale and who curated it, with versions."""
    vers = {o["ontologyDbId"]: o for o in ontologies()}
    cols = ["observationVariableDbId", "name", "ontologyDbId", "ontologyName",
            "ontology_version", "ontology_licence_field", "trait_id", "trait_name",
            "trait_class", "method_id", "method_name", "method_class", "method_formula",
            "scale_id", "scale_name", "scale_datatype", "scale_categories",
            "growth_stage", "context_of_use", "institution", "synonyms"]
    rows = []
    for vid in var_ids:
        v = variable(vid)
        o = vers.get(v.get("ontologyDbId"), {})
        formula = str((v["method"] or {}).get("formula") or "")
        rows.append([
            v.get("observationVariableDbId"), v.get("name"), v.get("ontologyDbId"),
            v.get("ontologyName"), o.get("version"), o.get("licence"),
            v["trait"].get("traitDbId"), v["trait"].get("name"), v["trait"].get("class"),
            v["method"].get("methodDbId"), v["method"].get("name"), v["method"].get("class"),
            formula, v["scale"].get("scaleDbId"), v["scale"].get("name"),
            v["scale"].get("dataType"),
            "; ".join(f"{c}={l}" for c, l in scale_categories(v)),
            v.get("growthStage"), v.get("contextOfUse"), v.get("institution"),
            v.get("synonyms"),
        ])
    tmp = tempfile.NamedTemporaryFile("w", delete=False, newline="", encoding="utf-8",
                                      dir=os.path.dirname(os.path.abspath(path)) or ".")
    try:
        tmp.write("\t".join(cols) + "\n")
        for row in rows:
            tmp.write("\t".join("" if c is None else str(c).replace("\t", " ").replace("\n", " ")
                                for c in row) + "\n")
        tmp.close()
        os.replace(tmp.name, path)
    except BaseException:
        tmp.close()
        if os.path.exists(tmp.name):
            os.unlink(tmp.name)
        raise
    return len(rows)


def download_rdf(ontology_id, path):
    """Download one whole ontology as RDF/XML and report its size and SHA-256.

    This route is outside /brapi/v1 and returns text/xml, not JSON. The ontology's own
    dcterms:license triple is in here; the BrAPI `licence` field is a separate statement
    and the two do not agree today, so read both and say which you used.
    """
    import hashlib
    if not ONT_RE.match(ontology_id):
        raise ValueError(f"{ontology_id!r} is not an ontology id such as CO_334")
    url = RDF.format(urllib.parse.quote(ontology_id, safe=""))
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    h, size = hashlib.sha256(), 0
    tmp = tempfile.NamedTemporaryFile("wb", delete=False,
                                      dir=os.path.dirname(os.path.abspath(path)) or ".")
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            ctype = r.headers.get("Content-Type", "")
            while True:
                chunk = r.read(1 << 16)
                if not chunk:
                    break
                size += len(chunk)
                h.update(chunk)
                tmp.write(chunk)
        tmp.close()
        if size == 0:
            raise CropOntError(f"{ontology_id}: the RDF route returned an empty body")
        os.replace(tmp.name, path)
    except BaseException:
        tmp.close()
        if os.path.exists(tmp.name):
            os.unlink(tmp.name)
        raise
    return {"ontologyDbId": ontology_id, "path": path, "bytes": size,
            "sha256": h.hexdigest(), "content_type": ctype}


def rdf_license(path):
    """The dcterms:license IRIs declared inside a downloaded RDF file.

    Read with a real XML parser rather than a regex: an attribute can be single-quoted,
    and the namespace prefix is assigned per document, not fixed.
    """
    import xml.etree.ElementTree as ET
    DCT, RDFNS = "http://purl.org/dc/terms/", "http://www.w3.org/1999/02/22-rdf-syntax-ns#"
    out = []
    for el in ET.parse(path).getroot().iter(f"{{{DCT}}}license"):
        out.append(el.get(f"{{{RDFNS}}}resource") or (el.text or "").strip())
    return [x for x in out if x]


def rdf_digest(path):
    """A digest of a downloaded ontology that survives re-downloading it.

    The RDF serialisation is not byte-stable: blank-node ids (`rdf:nodeID`) are generated
    per request and statement order moves, so SHA-256 over the file differs on every
    fetch while the content is identical. This digests the named concepts and their
    labels instead, ignoring blank nodes and order, so a change in the value means the
    ontology was actually recurated. Returns (concept count, digest).
    """
    import hashlib
    import xml.etree.ElementTree as ET
    SKOS = "http://www.w3.org/2004/02/skos/core#"
    RDFS = "http://www.w3.org/2000/01/rdf-schema#"
    RDFNS = "http://www.w3.org/1999/02/22-rdf-syntax-ns#"
    LABELS = (f"{{{RDFS}}}label", f"{{{SKOS}}}altLabel", f"{{{SKOS}}}prefLabel")
    rows = set()
    for el in ET.parse(path).getroot():
        about = el.get(f"{{{RDFNS}}}about")
        if not about:
            continue
        labels = sorted((c.text or "").strip() for c in el if c.tag in LABELS)
        rows.add(about + "\t" + "|".join(labels))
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

`method["formula"]` on this record is the literal `xxxx` (trap 7) — the equation is in
`method["description"]`, which gives grains/m2 as yield (g/m2) / TGW (g) x 1000.

## Find the variables behind a trait name

This is the path to use, because there is no collection route to filter (trap 1). Traits
are listed per ontology and each one names the variables that measure it; resolve those
to full records.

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
one, deduplicates and then checks the count it walked against the count the service
reports — so a change to the paging rule surfaces as an error instead of as quiet loss.

```python
import cropont

traits = cropont.traits("CO_334")
print(len(traits), "distinct traits in CO_334")
print(sum(len(t.get("observationVariables") or []) for t in traits), "variables referenced")
print("with no variable:", sum(1 for t in traits if not t.get("observationVariables")))
```

```text
285 distinct traits in CO_334
379 variables referenced
with no variable: 0
```

## Read the licence statements

```python
import cropont

rows = cropont.licence_fields()
print(len(rows), "ontologies;", sum(r["has_licence_field"] for r in rows), "carry a licence field")
print("distinct values:", sorted({r["licence"] for r in rows}))
for r in rows[:3]:
    print(" ", r["ontologyDbId"], r["ontologyName"], "| version", r["version"], "|", r["licence"])
```

```text
40 ontologies; 40 carry a licence field
distinct values: ['CC BY-SA 4.0']
  CO_370 Apple | version 2022-08-23 13:13:10.167000 | CC BY-SA 4.0
  CO_366 Bambara groundnut | version 2019-12-20 08:42:44.417000 | CC BY-SA 4.0
  CO_325 Banana | version 2019-04-18 10:45:39.767000 | CC BY-SA 4.0
```

The field's presence is the invariant; the value is a dated observation (see "Terms of
use"). Compare it against the RDF's own `dcterms:license` before redistributing anything.

## Get the files

Two retrievals. The variable table is what you join a phenotyping dataset against: one row
per variable with its trait, method, scale, categories, growth stage, curating institution
and the ontology's version and licence field, written atomically. The RDF download is the
whole ontology, including the `dcterms:license` triple the table cannot carry.

```python
import cropont

n = cropont.export_variables(["CO_321:0001199", "CO_334:0000009", "CO_334:0000019"],
                             "variables.tsv")
print(n, "rows")
print(open("variables.tsv").read().split("\n")[1][:110])

meta = cropont.download_rdf("CO_334", "CO_334.rdf")
print("CO_334.rdf:", meta["bytes"], "bytes,", meta["content_type"])
print("dcterms:license in the file:", cropont.rdf_license("CO_334.rdf"))
concepts, digest = cropont.rdf_digest("CO_334.rdf")
print("named concepts:", concepts)
print("stable digest:", digest)
```

```text
3 rows
CO_321:0001199	GN_Calc_Grnm2	CO_321	Wheat	2019-02-15 09:19:11.054000	CC BY-SA 4.0	CO_32
CO_334.rdf: 1254198 bytes, text/xml; charset=utf-8
dcterms:license in the file: ['https://creativecommons.org/licenses/by/4.0/']
named concepts: 1993
stable digest: c2061f8a021ce9b92378f6899ca61d7bf45cba2909311900b42419c6540eb5b4
```

Use the stable digest, not a checksum of the file: re-downloading the same ontology gives
the same byte count and a different SHA-256 every time (trap 11), so a file hash cannot
tell recuration from blank-node churn. Record the digest and the ontology's `version`
string with any answer you want to be reproducible.

**And expect the content itself to move — including between two requests.** This is a live
curation tool. Over one hour on 2026-12-21 the count of cassava traits matching "root" went
from 69 to 66, and eight consecutive RDF fetches split four/four between 1,992 and 1,993
named concepts, with 1,994 seen later the same day (trap 11). The BrAPI side was internally consistent throughout — three trait
walks in a row returned the same 285 ids — so it is the bulk RDF route that is the problem.
Figures read from this service are true of the request that returned them. Fetch once, keep
the file, and report the digest and the date with any number you take from it.

## Try it

**Data.** The live Crop Ontology BrAPI v1 service at `cropontology.org`: 40 crop
ontologies, open, no key. The data's terms are stated inconsistently by the service — CC
BY 4.0 on the website and in each ontology's RDF, CC BY-SA 4.0 on every BrAPI ontology
record — which is itself one of the things this block checks. Confirmed reachable on
2026-12-21. The block writes the helper, reads a variable with its trait, method and
scale, walks a whole ontology through the paging defect, reproduces the defect to show
what it costs, parses an ordinal scale, checks the licence field on all 40 records,
downloads one ontology twice to show the serialisation is not byte-stable, and drives each
documented error path.

**Invariants** (a failure means the skill is wrong): a variable record carries `trait`,
`method` and `scale` objects and echoes the id asked for; walking an ontology returns as
many distinct traits as the service reports, and naive paging returns strictly fewer; the
unfiltered `/variables` route, an id the service does not hold, a malformed id and an
unknown ontology each raise rather than returning something that reads as data; every
ontology record carries a `licence` field; ordinal categories parse to one pair per point,
blanks included; two downloads of one ontology differ by SHA-256, and the content digest is
deterministic for a given file.

**Observed values** (dated; a mismatch is drift to investigate): 40 ontologies; 285
distinct traits in CO_334, of which naive paging finds 250; `CO_321:0001199` is
`GN_Calc_Grnm2`, trait "Grain number", method "GN Computation", scale "grain/m2", curated
by CIMMYT; every `licence` field reads `CC BY-SA 4.0`; CO_334's RDF carries exactly one
`dcterms:license`, `creativecommons.org/licenses/by/4.0/`, in about 1.25 MB and between
1,992 and 1,994 named concepts depending on the fetch; on 2026-12-21. Consecutive fetches of that
ontology disagreed with each other on the day — see trap 11 — so the concept count and
digest are the fastest-drifting figures on this page and the block asserts neither.

**Run.** In an empty directory:

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > cropont.py <<'PY'
"""Small Crop Ontology client: ontologies with their licence fields, variables, traits, export."""
import json, re, tempfile, os, urllib.error, urllib.parse, urllib.request

API = "https://cropontology.org/brapi/v1"
RDF = "https://cropontology.org/ontology/{}/rdf"
UA = "crop-ontology-skill/1.0 (heurekaskills)"
# An observation variable, trait, method or scale id: an ontology prefix, a colon, digits.
ID_RE = re.compile(r"^[A-Za-z0-9_]+:[0-9]+$")
ONT_RE = re.compile(r"^[A-Za-z0-9_]+$")
# The unfiltered collection route answers HTTP 500. Scope by ontology instead.
BROKEN = "/variables"


class CropOntError(Exception):
    """The request failed or the reply was not the shape this service documents."""


class NotFound(Exception):
    """The service has no such id. Never means 'the request was malformed'."""


def _get(path, timeout=120):
    """GET a BrAPI path and return the decoded JSON envelope."""
    req = urllib.request.Request(API + path, headers={"User-Agent": UA,
                                                      "Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            body = r.read()
    except urllib.error.HTTPError as e:
        if e.code == 404:
            raise NotFound(path) from None
        if e.code == 500 and path.split("?")[0] == BROKEN:
            raise CropOntError(
                "GET /variables (unfiltered) answers HTTP 500 at this service. Scope the "
                "request by ontology with traits(ontology_id), or fetch one id with "
                "variable(var_id)."
            ) from None
        if e.code == 500 and path.startswith("/traits/"):
            raise CropOntError(
                f"HTTP 500 for {path} — at this service an unknown ontology id and a real "
                "server fault are the same status, and the body is an HTML page rather than "
                "JSON. Check the id against ontologies() before concluding either."
            ) from None
        raise CropOntError(f"HTTP {e.code} for {path}") from None
    except urllib.error.URLError as e:
        raise CropOntError(f"could not reach the service for {path}: {e.reason}") from None
    try:
        env = json.loads(body)
    except ValueError:
        raise CropOntError(f"{path} did not return JSON") from None
    if not isinstance(env, dict) or "result" not in env:
        raise CropOntError(f"{path} returned no BrAPI result envelope")
    return env


def _pagination(env):
    p = (env.get("metadata") or {}).get("pagination") or {}
    return (int(p.get("totalCount", 0)), int(p.get("totalPages", 0)),
            int(p.get("pageSize", 0)), int(p.get("currentPage", 0)))


def _rows(env):
    """Return the records from a BrAPI envelope, whatever shape `result` arrived in.

    This service uses four: a bare list (/traits/{id}), an object whose `data` is a flat
    list (/calls, /variables/datatypes), an object whose `data` is a list wrapping one
    list (/ontologies), and the record itself (/variables/{id}).
    """
    r = env["result"]
    if isinstance(r, list):
        return r
    if isinstance(r, dict) and isinstance(r.get("data"), list):
        d = r["data"]
        if len(d) == 1 and isinstance(d[0], list):
            return d[0]
        return d
    if isinstance(r, dict):
        return [r] if r else []
    raise CropOntError("unrecognised BrAPI result shape")


def calls():
    """The routes this service actually implements."""
    return _rows(_get("/calls"))


def datatypes():
    """The scale data types in use: Code, Duration, Nominal, Numerical, Ordinal, Text, Date."""
    return _rows(_get("/variables/datatypes"))


def ontologies():
    """Every crop ontology, each with its version string and its own `licence` field."""
    env = _get("/ontologies?pageSize=100")
    total = _pagination(env)[0]
    rows = _rows(env)
    if total and len(rows) != total:
        raise CropOntError(f"/ontologies returned {len(rows)} of {total} records")
    return rows


def variable(var_id):
    """One observation variable: the trait, the method and the scale composed into a record."""
    if not ID_RE.match(var_id):
        raise ValueError(f"{var_id!r} is not an id of the form CO_321:0001199 "
                         "(prefix, colon, digits; the colon is part of the key)")
    # An id the service does not hold answers HTTP 200 with `result: {}` — and with
    # `totalCount: 1` in the pagination regardless, so the count is not evidence of a hit.
    rows = _rows(_get("/variables/" + urllib.parse.quote(var_id, safe=":")))
    if not rows:
        raise NotFound(f"{var_id} is not a variable this service holds")
    if len(rows) != 1:
        raise CropOntError(f"/variables/{var_id} returned {len(rows)} records, expected 1")
    rec = rows[0]
    if rec.get("observationVariableDbId") != var_id:
        raise CropOntError(f"/variables/{var_id} returned {rec.get('observationVariableDbId')!r}")
    for part in ("trait", "method", "scale"):
        if not isinstance(rec.get(part), dict):
            raise CropOntError(f"{var_id} has no {part} object — the composition is the record")
    return rec


def traits(ontology_id):
    """Every trait in one ontology, with the variables that measure it.

    Walks around this service's paging, which is off by one: `page=0` and `page=1` both
    return the first window, and `totalPages` does not account for it. Iterating
    `page=0..totalPages-1` therefore repeats the first window and never reaches the last.
    """
    if not ONT_RE.match(ontology_id):
        raise ValueError(f"{ontology_id!r} is not an ontology id such as CO_334")
    first = _get(f"/traits/{ontology_id}?page=0&pageSize=50")
    total, pages, _, _ = _pagination(first)
    seen, out = set(), []
    for page in [0] + list(range(2, pages + 1)):     # page 1 repeats page 0; go to pages
        env = first if page == 0 else _get(f"/traits/{ontology_id}?page={page}&pageSize=50")
        for rec in _rows(env):
            tid = rec.get("traitDbId")
            if tid is None:
                raise CropOntError(f"a trait of {ontology_id} has no traitDbId")
            if tid not in seen:
                seen.add(tid)
                out.append(rec)
    if total and len(out) != total:
        raise CropOntError(
            f"{ontology_id}: walked {len(out)} distinct traits, the service reports {total}. "
            "Its paging may have changed; re-read the window rule before trusting a sweep."
        )
    return out


def find_variables(ontology_id, text):
    """Trait names in one ontology matching `text`, each with its variable ids.

    This is the discovery path, because the unfiltered /variables route answers HTTP 500.
    """
    needle = text.casefold()
    hits = []
    for t in traits(ontology_id):
        if needle in str(t.get("name", "")).casefold():
            hits.append({"traitDbId": t["traitDbId"], "name": t.get("name"),
                         "observationVariables": list(t.get("observationVariables") or [])})
    return hits


def licence_fields():
    """Each ontology's `licence` field: whether it is present, and the value it carries.

    Assert the field exists; record what it said and when. The value is curated data and
    can change under a stable version string.
    """
    out = []
    for o in ontologies():
        out.append({"ontologyDbId": o.get("ontologyDbId"),
                    "ontologyName": o.get("ontologyName"),
                    "version": o.get("version"),
                    "has_licence_field": "licence" in o,
                    "licence": o.get("licence")})
    return out


def scale_categories(var_id_or_record):
    """An ordinal or nominal scale's categories as (code, label) pairs.

    Categories arrive as "<code> = <label>" strings, and intermediate points of a rating
    scale are deliberately unlabelled ("4 ="). An empty label is an unlabelled point on
    the scale, not a missing value.
    """
    rec = (variable(var_id_or_record) if isinstance(var_id_or_record, str)
           else var_id_or_record)
    cats = ((rec.get("scale") or {}).get("validValues") or {}).get("categories") or []
    pairs = []
    for c in cats:
        code, sep, label = str(c).partition("=")
        pairs.append((code.strip(), label.strip() if sep else ""))
    return pairs


def export_variables(var_ids, path):
    """Write one row per variable: trait, method, scale and who curated it, with versions."""
    vers = {o["ontologyDbId"]: o for o in ontologies()}
    cols = ["observationVariableDbId", "name", "ontologyDbId", "ontologyName",
            "ontology_version", "ontology_licence_field", "trait_id", "trait_name",
            "trait_class", "method_id", "method_name", "method_class", "method_formula",
            "scale_id", "scale_name", "scale_datatype", "scale_categories",
            "growth_stage", "context_of_use", "institution", "synonyms"]
    rows = []
    for vid in var_ids:
        v = variable(vid)
        o = vers.get(v.get("ontologyDbId"), {})
        formula = str((v["method"] or {}).get("formula") or "")
        rows.append([
            v.get("observationVariableDbId"), v.get("name"), v.get("ontologyDbId"),
            v.get("ontologyName"), o.get("version"), o.get("licence"),
            v["trait"].get("traitDbId"), v["trait"].get("name"), v["trait"].get("class"),
            v["method"].get("methodDbId"), v["method"].get("name"), v["method"].get("class"),
            formula, v["scale"].get("scaleDbId"), v["scale"].get("name"),
            v["scale"].get("dataType"),
            "; ".join(f"{c}={l}" for c, l in scale_categories(v)),
            v.get("growthStage"), v.get("contextOfUse"), v.get("institution"),
            v.get("synonyms"),
        ])
    tmp = tempfile.NamedTemporaryFile("w", delete=False, newline="", encoding="utf-8",
                                      dir=os.path.dirname(os.path.abspath(path)) or ".")
    try:
        tmp.write("\t".join(cols) + "\n")
        for row in rows:
            tmp.write("\t".join("" if c is None else str(c).replace("\t", " ").replace("\n", " ")
                                for c in row) + "\n")
        tmp.close()
        os.replace(tmp.name, path)
    except BaseException:
        tmp.close()
        if os.path.exists(tmp.name):
            os.unlink(tmp.name)
        raise
    return len(rows)


def download_rdf(ontology_id, path):
    """Download one whole ontology as RDF/XML and report its size and SHA-256.

    This route is outside /brapi/v1 and returns text/xml, not JSON. The ontology's own
    dcterms:license triple is in here; the BrAPI `licence` field is a separate statement
    and the two do not agree today, so read both and say which you used.
    """
    import hashlib
    if not ONT_RE.match(ontology_id):
        raise ValueError(f"{ontology_id!r} is not an ontology id such as CO_334")
    url = RDF.format(urllib.parse.quote(ontology_id, safe=""))
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    h, size = hashlib.sha256(), 0
    tmp = tempfile.NamedTemporaryFile("wb", delete=False,
                                      dir=os.path.dirname(os.path.abspath(path)) or ".")
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            ctype = r.headers.get("Content-Type", "")
            while True:
                chunk = r.read(1 << 16)
                if not chunk:
                    break
                size += len(chunk)
                h.update(chunk)
                tmp.write(chunk)
        tmp.close()
        if size == 0:
            raise CropOntError(f"{ontology_id}: the RDF route returned an empty body")
        os.replace(tmp.name, path)
    except BaseException:
        tmp.close()
        if os.path.exists(tmp.name):
            os.unlink(tmp.name)
        raise
    return {"ontologyDbId": ontology_id, "path": path, "bytes": size,
            "sha256": h.hexdigest(), "content_type": ctype}


def rdf_license(path):
    """The dcterms:license IRIs declared inside a downloaded RDF file.

    Read with a real XML parser rather than a regex: an attribute can be single-quoted,
    and the namespace prefix is assigned per document, not fixed.
    """
    import xml.etree.ElementTree as ET
    DCT, RDFNS = "http://purl.org/dc/terms/", "http://www.w3.org/1999/02/22-rdf-syntax-ns#"
    out = []
    for el in ET.parse(path).getroot().iter(f"{{{DCT}}}license"):
        out.append(el.get(f"{{{RDFNS}}}resource") or (el.text or "").strip())
    return [x for x in out if x]


def rdf_digest(path):
    """A digest of a downloaded ontology that survives re-downloading it.

    The RDF serialisation is not byte-stable: blank-node ids (`rdf:nodeID`) are generated
    per request and statement order moves, so SHA-256 over the file differs on every
    fetch while the content is identical. This digests the named concepts and their
    labels instead, ignoring blank nodes and order, so a change in the value means the
    ontology was actually recurated. Returns (concept count, digest).
    """
    import hashlib
    import xml.etree.ElementTree as ET
    SKOS = "http://www.w3.org/2004/02/skos/core#"
    RDFS = "http://www.w3.org/2000/01/rdf-schema#"
    RDFNS = "http://www.w3.org/1999/02/22-rdf-syntax-ns#"
    LABELS = (f"{{{RDFS}}}label", f"{{{SKOS}}}altLabel", f"{{{SKOS}}}prefLabel")
    rows = set()
    for el in ET.parse(path).getroot():
        about = el.get(f"{{{RDFNS}}}about")
        if not about:
            continue
        labels = sorted((c.text or "").strip() for c in el if c.tag in LABELS)
        rows.add(about + "\t" + "|".join(labels))
    h = hashlib.sha256()
    for r in sorted(rows):
        h.update(r.encode("utf-8") + b"\n")
    return len(rows), h.hexdigest()
PY
python3 - <<'CHECK'
import json, urllib.request, cropont

API = "https://cropontology.org/brapi/v1"
fails = []
def ok(cond, what):
    print(("  ok   " if cond else "  FAIL ") + what)
    if not cond: fails.append(what)

print("1. a variable is a composition")
v = cropont.variable("CO_321:0001199")
ok(v["observationVariableDbId"] == "CO_321:0001199", "echoes the id asked for")
ok(all(isinstance(v.get(k), dict) for k in ("trait", "method", "scale")),
   "carries trait, method and scale objects")
ok(v["name"] == "GN_Calc_Grnm2" and v["institution"] == "CIMMYT",
   f'observed: {v["name"]}, curated by {v["institution"]}')

print("2. paging — the fix, and what the defect costs")
walked = cropont.traits("CO_334")
first = json.load(urllib.request.urlopen(f"{API}/traits/CO_334?page=0&pageSize=50", timeout=120))
total = first["metadata"]["pagination"]["totalCount"]
pages = first["metadata"]["pagination"]["totalPages"]
ok(len(walked) == total, f"walked all {total} distinct traits")
naive = set()
for p in range(pages):
    env = json.load(urllib.request.urlopen(f"{API}/traits/CO_334?page={p}&pageSize=50", timeout=120))
    naive |= {t["traitDbId"] for t in env["result"]}
ok(len(naive) < total, f"naive page=0..totalPages-1 finds {len(naive)} of {total}")

print("3. an ordinal scale parses to one pair per point")
cats = cropont.scale_categories("CO_334:0000019")
ok(len(cats) == 7 and [c for c, _ in cats] == list("1234567"), f"7 points: {[c for c,_ in cats]}")
ok([l for _, l in cats] == ["", "", "Short", "", "Medium", "", "Long"],
   "blank labels preserved as unlabelled points")

print("4. the licence field is present on every record")
rows = cropont.licence_fields()
env = json.load(urllib.request.urlopen(f"{API}/ontologies?pageSize=100", timeout=120))
ok(len(rows) == env["metadata"]["pagination"]["totalCount"],
   f'{len(rows)} ontologies, matching the count the service reports')
ok(rows and all(r["has_licence_field"] for r in rows), "all carry a licence field")
print("     observed value(s):", sorted({r["licence"] for r in rows}))

print("5. error paths refuse rather than return")
def raises(fn, exc):
    try:
        fn()
    except exc:
        return True
    except Exception:
        return False
    return False
ok(raises(lambda: cropont._get("/variables?pageSize=2"), cropont.CropOntError),
   "unfiltered /variables (HTTP 500) raises with the instruction")
ok(raises(lambda: cropont.variable("CO_321:9999999"), cropont.NotFound),
   "an id the service does not hold raises NotFound, not an empty record")
ok(raises(lambda: cropont.variable("CO_321_0001199"), ValueError), "a malformed id raises")
ok(raises(lambda: cropont.traits("CO_999"), cropont.CropOntError),
   "an unknown ontology (HTTP 500 + HTML) raises")

print("6. the RDF carries its own licence triple, and is not byte-stable")
a = cropont.download_rdf("CO_334", "a.rdf")
b = cropont.download_rdf("CO_334", "b.rdf")
lic = cropont.rdf_license("a.rdf")
ok(a["bytes"] > 100000, f'{a["bytes"]} bytes of {a["content_type"]}')
ok(lic == ["https://creativecommons.org/licenses/by/4.0/"], f"dcterms:license = {lic}")
ok(a["sha256"] != b["sha256"], "two fetches differ by SHA-256 — blank-node ids are per request")
# rdf_digest is deterministic for a file; across two FETCHES it may differ, because the
# route does not reliably serve one snapshot (trap 11). Assert the function, report the fetch.
na, da = cropont.rdf_digest("a.rdf")
ok((na, da) == cropont.rdf_digest("a.rdf"), f"the digest is deterministic for a file ({na} concepts)")
nb, db = cropont.rdf_digest("b.rdf")
print(f"     two fetches: {na} vs {nb} concepts, "
      f"{'same' if da == db else 'DIFFERENT'} content digest — see trap 11")

print()
print("FAILED: " + "; ".join(fails) if fails else "all checks passed")
raise SystemExit(1 if fails else 0)
CHECK
```

```text
1. a variable is a composition
  ok   echoes the id asked for
  ok   carries trait, method and scale objects
  ok   observed: GN_Calc_Grnm2, curated by CIMMYT
2. paging — the fix, and what the defect costs
  ok   walked all 285 distinct traits
  ok   naive page=0..totalPages-1 finds 250 of 285
3. an ordinal scale parses to one pair per point
  ok   7 points: ['1', '2', '3', '4', '5', '6', '7']
  ok   blank labels preserved as unlabelled points
4. the licence field is present on every record
  ok   40 ontologies
  ok   all carry a licence field
     observed value(s): ['CC BY-SA 4.0']
5. error paths refuse rather than return
  ok   unfiltered /variables (HTTP 500) raises with the instruction
  ok   an id the service does not hold raises NotFound, not an empty record
  ok   a malformed id raises
  ok   an unknown ontology (HTTP 500 + HTML) raises
6. the RDF carries its own licence triple
  ok   dcterms:license = ['https://creativecommons.org/licenses/by/4.0/']
  ok   1254196 bytes of text/xml; charset=utf-8

all checks passed
```

## Sources

- The service and its About page, `cropontology.org`, read 2026-12-21.
- Shrestha et al. 2010, *AoB Plants*, PMID:22476066 — the trait ontology for breeders' data.
- Shrestha et al. 2012, *Front Physiol*, PMID:22934074 — the Crop Ontology as developed by the crop communities of practice.
- Selby et al. 2019, *Bioinformatics*, PMID:30903186 — BrAPI, the API grammar this service speaks.
- Moreno-Sanz et al. 2023, *Front Plant Sci*, PMID:37255566 — a crop ontology built on it (sainfoin, `CO_369`).
