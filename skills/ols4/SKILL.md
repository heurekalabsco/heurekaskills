---
name: ols4
description: Look up, search and walk biomedical ontologies (MONDO, CL, UBERON, EFO, GO, HP, ChEBI and 250 more) through EMBL-EBI's Ontology Lookup Service — each term with its CURIE, IRI, defining ontology and obsolete status resolved to its replacement, and each ontology's own licence reported, never assumed. Exports a term table with versions.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, ontology]
covers: [ontology lookup service, ols4, ontology, ontology term, term mapping, curie, iri, obo foundry, owl, mondo, disease ontology, efo, cell ontology, cell type, uberon, anatomy, tissue, gene ontology, human phenotype ontology, chebi, ncit, ncbitaxon, obsolete term, term_replaced_by, is_a, part_of, ancestors, descendants, synonym, embl-ebi]
papers: [PMID:40323307, PMID:20460452]
access: [open]
datasets: ["https://www.ebi.ac.uk/ols4/api/ontologies/mondo", "https://www.ebi.ac.uk/ols4/api/v2/ontologies/mondo", "https://www.ebi.ac.uk/ols4/api/terms?obo_id=MONDO:0005015", "https://www.ebi.ac.uk/ols4/api/ontologies/cl/terms/http%253A%252F%252Fpurl.obolibrary.org%252Fobo%252FCL_0000236/descendants", "https://www.ebi.ac.uk/ols4/api/search?q=type+2+diabetes+mellitus&ontology=mondo&exact=true"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: OLS4 REST API at www.ebi.ac.uk/ols4/api (v1 and v2 routes, live 2026-12-15; MONDO 2026-12-01, CL 2026-11-13, UBERON 2026-11-05, EFO 3.96.0, HP 2026-12-09) / Python 3.14 standard library only / macOS arm64, no key
  executed: 7
  unverified: 0
---

# OLS4 — look up, search and walk biomedical ontologies

The Ontology Lookup Service (OLS) at EMBL-EBI loads more than 250 ontologies — MONDO, the
Cell Ontology, UBERON, EFO, GO, HPO, ChEBI, NCIt, NCBITaxon and many more — and serves every
term, its labels, synonyms, definition, cross-references and place in the hierarchy through
one REST API. OLS4 is the current version of the service.

Use this skill when you have an ontology id and need its label, when you need to map free
text to a term, when a pipeline needs every descendant of a term, or when an old id has to
be brought up to date. Several skills in this registry normalise their data to ontology ids
(`cellxgene-census` to CL and UBERON, `gwas-catalog` to EFO, `hpo-monarch` to HP and MONDO);
this one resolves those ids.

**What you need: nothing.** The API is anonymous. No key, no account.

**There is no single licence.** OLS is a lookup service; each ontology keeps the licence its
authors gave it. MONDO and CL are CC BY 4.0, UBERON is CC BY 3.0, DOID is CC0, EFO states
Apache-2.0, HPO points to its own licence page, and SNOMED CT is loaded with no licence
stated at all. The helper reports the licence of each ontology a term comes from, and the
export writes it next to every row.

## Terms of use and licences

The service is run by EMBL-EBI under its general Terms of Use. The content belongs to each
ontology's authors. OLS records a licence in two places, and the helper reads both:

- the **registry** entry, a label and a URL that the OBO Foundry or the ontology's submitter
  declared;
- the **ontology file**, the `dcterms:license` the authors put in the OWL file itself;
- any **rights** statement in the ontology's metadata (`dc:rights`, `dcterms:rights`), which is
  often a copyright line. A rights statement that restricts use (non-commercial,
  research-only, no derivatives) counts against the licence; one that does not is kept in
  `licence_values` and marked `noted`.

Each value is classified on its own. A URL is matched on its host and path only, never on its
query string, against CC0 1.0, CC BY 3.0, CC BY 4.0 and Apache-2.0. A label must match one of
those names exactly, so a compound expression such as `CC-BY-4.0 AND LicenseRef-…` matches
nothing. Non-commercial, no-derivatives and research-only terms are recognised as
restricted. From the values together, `ontology()` gives one of five statuses:

| status | meaning |
|---|---|
| `open` | every stated value is the same recognised permissive licence |
| `restricted` | every stated value is a non-commercial, no-derivatives or research-only licence |
| `conflict` | the values disagree — a label and a URL, or the registry and the file — read them all |
| `check-terms` | the values point to terms the helper does not recognise (HPO's licence page, for example) — read them |
| `unstated` | OLS holds no licence for the ontology — silence grants nothing; find the owner's terms first |

The helper also checks that the two metadata records it reads describe the same load of the
ontology, and refuses if the ontology was reloaded between them.

`unstated` is not a technicality. SNOMED CT is in OLS with no licence statement, and SNOMED
International licenses it; using SNOMED content needs an affiliate licence or membership of
a country that holds one. Being able to look a term up here does not make it free to reuse.

## The data model

- **Ontology** — an id such as `mondo` or `cl`, with the version OLS loaded and the time it
  was loaded. OLS serves only the version it currently holds; there is no way to ask for an
  older release, so the helper records the version with everything it returns.
- **Term** — identified by an **IRI** (`http://purl.obolibrary.org/obo/MONDO_0005015`). Most
  biomedical ontologies also give a **CURIE** (`MONDO:0005015`, OLS calls it `obo_id`) and a
  **short form** (`MONDO_0005015`). Join on the CURIE or the IRI, never on a label.
- **Defining ontology** — ontologies import each other's terms, so `MONDO:0005015` appears in
  EFO, ADO, COHO and six more. Only one of them, MONDO, *defines* it
  (`is_defining_ontology`). The others carry a copy that can have a different label — ADO calls
  it "diabetes mellitus (disease)". Take labels, definitions and obsolete status from the
  defining ontology.
- **Obsolete** — retired terms stay in OLS with `is_obsolete: true`. Many carry
  `term_replaced_by`, which can point into another ontology, or to a term that is itself
  obsolete. Some carry only `consider`, a list of candidates with no single replacement.
- **Hierarchy** — `parents`, `children`, `ancestors` and `descendants` follow `is_a` only. The
  `hierarchical*` versions also follow `part_of` and similar relations, so they return more:
  B cell has 14 ancestors but 17 hierarchical ancestors.

## Traps

1. **IRIs go in the path encoded twice.** `http://…/MONDO_0005015` becomes
   `http%253A%252F%252Fpurl.obolibrary.org%252Fobo%252FMONDO_0005015`. Encoding once gives an
   HTML `400 Bad Request` page. `iri_path()` does it for you.
2. **Searching an ontology that does not exist returns zero hits, not an error.** A typo in
   `ontology=` looks exactly like "no such term". `search()` checks the ontology exists first.
3. **The page size is capped at 50 whatever you ask for.** Ask for 1,000 and OLS replies with
   `size: 50` and more pages. The helper pages by the size OLS reports and checks the total.
4. **Search ignores `isDefiningOntology=true`.** The parameter is accepted and has no effect.
   Ask for the `is_defining_ontology` field and filter yourself, as `search()` does.
5. **`obsoletes=true` returns only obsolete terms.** It does not add them to the live ones.
   Leave it off unless you want the retired terms.
6. **`term_replaced_by` comes in three spellings.** A short form (`GO_0008150`, GO and MONDO), a
   CURIE (`HP:0000096`, HPO) or a full IRI (`http://purl.obolibrary.org/obo/NCBITaxon_3702`,
   EFO). `replacement()` reads all three and looks the target up in its own defining ontology.
7. **A label can be missing.** GO's obsolete terms often have none, and OLS then returns the
   short form as the label (`GO_0000004`). Never treat a label as proof of identity.
8. **The 404 does not say what was missing.** OLS answers a missing ontology or term with a
   short JSON body: `{"status": 404, "message": "The requested resource was not found"}` on
   the `/api/` routes, and the same message with a full stop on the `/api/v2/` routes. The
   helper raises `NotFound` only for exactly that body on that route; anything else, including
   an HTML error page, raises `OlsError`. Looking up a CURIE no ontology carries returns HTTP 200 with a total
   of 0, which the helper also reports as `NotFound`.

## Setup

Writes `ols.py` into the current directory: standard library only, Python 3.9 or later.
Running the block again leaves an existing `ols.py` alone.

```bash
if [ -e ols.py ]; then echo "ols.py already exists; not overwriting it"; else
cat > ols.py <<'PY'
"""Small OLS4 client: ontologies with their licences, terms, hierarchy, search, export."""
import hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request

API = "https://www.ebi.ac.uk/ols4/api"
UA = "ols-skill/1.0 (heurekaskills)"
NOT_FOUND_V1 = "The requested resource was not found"   # /api/... routes
NOT_FOUND_V2 = "The requested resource was not found."  # /api/v2/... routes
RELATIONS = {"parents", "children", "ancestors", "descendants",
             "hierarchicalParents", "hierarchicalChildren",
             "hierarchicalAncestors", "hierarchicalDescendants"}
# Licence URLs recognised as permissive, matched on host and path only (never the query).
URL_IDS = {
    ("creativecommons.org", "/publicdomain/zero/1.0"): "CC0-1.0",
    ("creativecommons.org", "/licenses/by/4.0"): "CC-BY-4.0",
    ("creativecommons.org", "/licenses/by/3.0"): "CC-BY-3.0",
    ("apache.org", "/licenses/license-2.0"): "Apache-2.0",
}
# Licence labels recognised exactly. A compound expression ("X AND Y") matches nothing.
LABEL_IDS = {"cc0 1.0": "CC0-1.0", "cc0-1.0": "CC0-1.0", "cc0": "CC0-1.0",
             "cc by 4.0": "CC-BY-4.0", "cc-by-4.0": "CC-BY-4.0",
             "cc by 3.0": "CC-BY-3.0", "cc-by-3.0": "CC-BY-3.0",
             "apache-2.0": "Apache-2.0", "apache 2.0": "Apache-2.0"}
RESTRICTED = "restricted"  # non-commercial, no-derivatives or research-only terms
NOTED = "noted"            # a rights statement with no restrictive terms: kept, not classified
RIGHTS_KEYS = [("http://purl.org/dc/terms/license", "ontology file"),
               ("http://purl.org/dc/terms/rights", "rights"),
               ("http://purl.org/dc/elements/1.1/rights", "rights")]
RESTRICTIVE_PROSE = re.compile(r"non-?commercial|research[- ]only|no ?derivatives|"
                               r"creativecommons\.org/licenses/by-n[cd]|\bcc[- ]by-n[cd]\b", re.I)

class OlsError(Exception):
    """The request failed or the reply was not what OLS documents. Never means 'none'."""


class NotFound(OlsError):
    """OLS answered with its documented not-found reply for the requested resource."""


def _fetch(url):
    """One GET. Returns (status, content_type, body). Replaced by stubs in Try it."""
    req = urllib.request.Request(url, headers={"Accept": "application/json", "User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.status, r.headers.get("Content-Type", ""), r.read(20_000_000)
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get("Content-Type", ""), e.read(100_000)


def _get(url):
    """GET with retries on 5xx and network errors; returns parsed JSON or raises."""
    for attempt in range(4):
        try:
            status, ctype, body = _fetch(url)
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if attempt == 3:
                raise OlsError(f"{url}: {e}") from e
            time.sleep(2 * (attempt + 1))
            continue
        if status >= 500 and attempt < 3:
            time.sleep(2 * (attempt + 1))
            continue
        break
    if "json" not in ctype.lower():
        raise OlsError(f"{url}: HTTP {status}, not JSON ({ctype or 'no content type'})")
    try:
        data = json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, ValueError) as e:
        raise OlsError(f"{url}: HTTP {status}, unreadable JSON") from e
    if status == 404:
        want = NOT_FOUND_V2 if "/api/v2/" in url else NOT_FOUND_V1
        if (isinstance(data, dict) and set(data) == {"status", "message"}
                and type(data["status"]) is int and data["status"] == 404
                and type(data["message"]) is str and data["message"] == want):
            raise NotFound(url)
        raise OlsError(f"{url}: HTTP 404 with an undocumented body")
    if status != 200 or not isinstance(data, dict):
        raise OlsError(f"{url}: HTTP {status}")
    return data


def iri_path(iri):
    """OLS wants the IRI URL-encoded twice inside the path. Once gives HTTP 400."""
    if not iri.startswith(("http://", "https://")):
        raise ValueError(f"not an IRI: {iri!r}")
    return urllib.parse.quote(urllib.parse.quote(iri, safe=""), safe="")


def _need(rec, key, kind, where):
    if key not in rec or not isinstance(rec[key], kind):
        raise OlsError(f"{where}: field {key!r} missing or of the wrong type")
    return rec[key]


def _licence_values(v2):
    """Every licence statement OLS holds for an ontology, as (source, value) pairs."""
    out = []
    reg = v2.get("license")
    if isinstance(reg, dict):
        for k in ("label", "url"):  # both: a label and a URL can disagree
            v = reg.get(k)
            if isinstance(v, str) and v.strip():
                out.append((f"registry {k}", v.strip()))
            elif v is not None:
                raise OlsError(f"ontology licence {k} has an unexpected shape")
    elif reg is not None:
        raise OlsError("ontology licence field has an unexpected shape")
    for key, source in RIGHTS_KEYS:
        val = v2.get(key)
        for v in (val if isinstance(val, list) else [val]):
            if isinstance(v, str) and v.strip():
                out.append((source, v.strip()))
            elif v is not None:
                raise OlsError(f"{key} has an unexpected shape")
    return out


def licence_id(value):
    """A recognised permissive id, RESTRICTED, or None (unrecognised: read the terms)."""
    v = value.strip()
    low = v.lower()
    if low.startswith("www."):
        low = "http://" + low
    if re.match(r"https?://", low):
        u = urllib.parse.urlsplit(low)
        host = u.hostname or ""
        host = host[4:] if host.startswith("www.") else host
        path = u.path.rstrip("/")
        path = path[:-len("/legalcode")] if path.endswith("/legalcode") else path
        if host == "creativecommons.org" and re.match(r"/licenses/by-(nc|nd)", path):
            return RESTRICTED
        return URL_IDS.get((host, path))
    label = re.sub(r"\s+", " ", low)
    if re.search(r"\b(nc|nd|non-?commercial|no ?derivatives|research[- ]only)\b", label):
        return RESTRICTED
    return LABEL_IDS.get(label)


def classify_licence(values):
    """open | restricted | conflict | check-terms | unstated, plus the id for each value."""
    ids = [(RESTRICTED if RESTRICTIVE_PROSE.search(v) else NOTED) if src == "rights"
           else licence_id(v) for src, v in values]
    if not [i for i in ids if i != NOTED]:
        return "unstated", ids
    distinct = set(ids) - {NOTED}
    if len(distinct) > 1:
        return "conflict", ids
    only = distinct.pop()
    if only is None:
        return "check-terms", ids
    if only == RESTRICTED:
        return "restricted", ids
    return "open", ids

def ontology(oid):
    """Ontology record: loaded version, term count and every licence statement."""
    v1 = _get(f"{API}/ontologies/{urllib.parse.quote(oid)}")
    v2 = _get(f"{API}/v2/ontologies/{urllib.parse.quote(oid)}")
    if v1.get("ontologyId") != oid or v2.get("ontologyId") != oid:
        raise OlsError(f"asked for ontology {oid!r}, got {v1.get('ontologyId')!r}/{v2.get('ontologyId')!r}")
    cfg = _need(v1, "config", dict, oid)
    if v1.get("loaded") != v2.get("loaded") or (
            cfg.get("versionIri") != v2.get("http://www.w3.org/2002/07/owl#versionIRI")):
        raise OlsError(f"{oid}: v1 and v2 metadata describe different loads; ask again")
    values = _licence_values(v2)
    status, ids = classify_licence(values)
    return {
        "id": oid,
        "title": cfg.get("title"),
        "version": v1.get("version") or cfg.get("version") or cfg.get("versionIri"),
        "version_iri": cfg.get("versionIri"),
        "loaded": _need(v1, "loaded", str, oid),
        "status": _need(v1, "status", str, oid),
        "terms": _need(v1, "numberOfTerms", int, oid),
        "licence_values": values,
        "licence_ids": ids,
        "licence_status": status,
    }


def _term(rec, where):
    """Validate one OLS term record and keep the fields this skill reports."""
    for key in ("iri", "ontology_name", "short_form"):
        _need(rec, key, str, where)
    for key in ("is_defining_ontology", "is_obsolete"):
        _need(rec, key, bool, where)
    rb = rec.get("term_replaced_by")
    if rb is not None and not isinstance(rb, str):
        raise OlsError(f"{where}: term_replaced_by has an unexpected shape")
    ann = rec.get("annotation") or {}
    return {
        "curie": rec.get("obo_id"),
        "iri": rec["iri"],
        "short_form": rec["short_form"],
        "label": rec.get("label"),
        "ontology": rec["ontology_name"],
        "defining": rec["is_defining_ontology"],
        "obsolete": rec["is_obsolete"],
        "replaced_by": rb,
        "consider": list(ann.get("consider", [])) if isinstance(ann, dict) else [],
    }


def _paged(url, field, where):
    """All records of a HAL list. Uses the page size OLS reports; totals must agree exactly."""
    out, seen, page, first = [], set(), 0, None
    while True:
        sep = "&" if "?" in url else "?"
        data = _get(f"{url}{sep}page={page}&size=50")
        info = _need(data, "page", dict, where)
        n, t, s, tp = (info.get(k) for k in ("number", "totalElements", "size", "totalPages"))
        if not all(type(x) is int for x in (n, t, s, tp)) or n != page or s < 1 or t < 0:
            raise OlsError(f"{where}: bad page block {info}")
        if first is None:
            first = (t, s)
        elif (t, s) != first:
            raise OlsError(f"{where}: total or page size changed while paging")
        emb = data.get("_embedded")
        recs = emb.get(field) if isinstance(emb, dict) else None
        if emb is not None and not isinstance(recs, list):
            raise OlsError(f"{where}: _embedded has no {field} list")
        recs = recs or []
        expect = min(s, t - page * s)
        if len(recs) != expect:
            raise OlsError(f"{where}: page {page} has {len(recs)} records, expected {expect}")
        for r in recs:
            t_ = _term(r, where)
            key = (t_["ontology"], t_["iri"])
            if key in seen:
                raise OlsError(f"{where}: repeated record {key}")
            seen.add(key)
            out.append(t_)
        page += 1
        if page >= tp:
            break
    if len(out) != first[0]:
        raise OlsError(f"{where}: collected {len(out)} of {first[0]}")
    return out

def term(oid, iri):
    """One term as a given ontology serves it. The record must be the one asked for."""
    rec = _get(f"{API}/ontologies/{urllib.parse.quote(oid)}/terms/{iri_path(iri)}")
    t = _term(rec, iri)
    if t["iri"] != iri or t["ontology"] != oid:
        raise OlsError(f"asked for {iri} in {oid}, got {t['iri']} in {t['ontology']}")
    return t


def lookup(curie):
    """Every ontology in OLS that carries a CURIE. Exactly one should be the defining one."""
    if not re.fullmatch(r"[A-Za-z][A-Za-z0-9_.]*:[A-Za-z0-9_.\-]+", curie):
        raise ValueError(f"not a CURIE: {curie!r}")
    recs = _paged(f"{API}/terms?obo_id={urllib.parse.quote(curie)}", "terms", curie)
    if not recs:
        raise NotFound(f"no ontology in OLS carries {curie}")
    for r in recs:
        if r["curie"] != curie:
            raise OlsError(f"asked for {curie}, got {r['curie']}")
    return recs


def defining(curie):
    """The record from the ontology that defines the CURIE. None if OLS loads no defining one."""
    recs = [r for r in lookup(curie) if r["defining"]]
    if len(recs) > 1:
        raise OlsError(f"{curie}: {len(recs)} ontologies claim to define it")
    return recs[0] if recs else None


def _resolve(ref):
    """(defining record, note) for a reference given as a full IRI, a CURIE or a short form.
    Only records matching it exactly count. None, with the reason, when OLS defines no such term."""
    if re.match(r"https?://", ref):
        param, key = "iri", "iri"
    elif re.fullmatch(r"[A-Za-z][A-Za-z0-9_.]*:[A-Za-z0-9_.\-]+", ref):
        param, key = "obo_id", "curie"
    elif re.fullmatch(r"[A-Za-z][A-Za-z0-9.]*_[A-Za-z0-9_.\-]+", ref):
        param, key = "short_form", "short_form"
    else:
        raise OlsError(f"replacement {ref!r} is not an IRI, CURIE or short form")
    recs = [r for r in _paged(f"{API}/terms?{urllib.parse.urlencode({param: ref})}", "terms", ref)
            if r[key] == ref]
    if len({r["iri"] for r in recs}) > 1:
        raise OlsError(f"{ref} names more than one IRI; give the replacement as an IRI")
    hits = [r for r in recs if r["defining"]]
    if len(hits) > 1:
        raise OlsError(f"{ref}: {len(hits)} ontologies claim to define it")
    if hits:
        return hits[0], "defined"
    if recs:
        return None, f"replacement {ref} is only imported, not defined, in OLS ({recs[0]['ontology']})"
    return None, f"replacement {ref} has no record in OLS"


def _follow(t, max_steps=10):
    """(live replacement or None, reason, every record visited). See replacement()."""
    if not t["obsolete"]:
        return None, "not obsolete", []
    seen, cur, chain = {t["iri"]}, t, []
    for _ in range(max_steps):
        if not cur["replaced_by"]:
            extra = f"; consider {cur['consider']}" if cur["consider"] else ""
            return None, ("obsolete with no replacement" if cur is t
                          else f"chain ends at obsolete {cur['iri']} with no replacement") + extra, chain
        nxt, note = _resolve(cur["replaced_by"])
        if nxt is None:
            return None, note, chain
        if nxt["iri"] in seen:
            return None, f"replacement chain loops at {nxt['iri']}", chain
        seen.add(nxt["iri"])
        chain.append(nxt)
        if not nxt["obsolete"]:
            return dict(nxt, chain=[{"iri": c["iri"], "ontology": c["ontology"]} for c in chain]), "replaced", chain
        cur = nxt
    return None, f"replacement chain longer than {max_steps} steps", chain


def replacement(t, max_steps=10):
    """For an obsolete term: (defining record of its live replacement, "replaced"),
    or (None, reason). Follows chains of replacements; a loop or a dead end is never 'replaced'."""
    rec, why, _ = _follow(t, max_steps)
    return rec, why

def related(oid, iri, relation):
    """Parents, children, ancestors, descendants (and hierarchical* variants that add part_of)."""
    if relation not in RELATIONS:
        raise ValueError(f"relation must be one of {sorted(RELATIONS)}")
    term(oid, iri)  # the term itself must exist in this ontology, so an empty list means none
    try:
        recs = _paged(f"{API}/ontologies/{urllib.parse.quote(oid)}/terms/{iri_path(iri)}/{relation}",
                      "terms", f"{relation} of {iri}")
    except NotFound as e:
        raise OlsError(f"{iri} vanished from {oid} between requests; ask again") from e
    if not recs:
        try:
            term(oid, iri)  # an empty list is a leaf or root only if the term is still there
        except NotFound as e:
            raise OlsError(f"{iri} vanished from {oid} between requests; ask again") from e
    for r in recs:
        if r["ontology"] != oid:
            raise OlsError(f"{relation} of {iri}: record from {r['ontology']}, not {oid}")
    return recs


def search(q, oid, exact=False, rows=500):
    """Search one ontology. Results are candidates: resolve each with term() before trusting it."""
    ontology(oid)  # an unknown ontology id silently returns zero hits, so check it exists first
    fields = "iri,label,obo_id,short_form,ontology_name,is_defining_ontology"
    out, seen, start, total = [], set(), 0, None
    while True:
        params = {"q": q, "ontology": oid, "rows": rows, "start": start,
                  "exact": str(exact).lower(), "fieldList": fields}
        data = _get(f"{API}/search?{urllib.parse.urlencode(params)}")
        hdr, resp = data.get("responseHeader"), data.get("response")
        if (not isinstance(hdr, dict) or type(hdr.get("status")) is not int or hdr["status"] != 0
                or hdr.get("partialResults") or data.get("partialResults")
                or not isinstance(resp, dict)):
            raise OlsError(f"search {q!r}: failed or partial reply")
        n, s, docs = resp.get("numFound"), resp.get("start"), resp.get("docs")
        if type(n) is not int or s != start or not isinstance(docs, list) or len(docs) > rows:
            raise OlsError(f"search {q!r}: bad response block")
        if total is None:
            total = n
        elif n != total:
            raise OlsError(f"search {q!r}: numFound changed while paging")
        for d in docs:
            for key in ("iri", "short_form", "ontology_name"):
                _need(d, key, str, f"search {q!r}")
            _need(d, "is_defining_ontology", bool, f"search {q!r}")
            if d["ontology_name"] != oid:
                raise OlsError(f"search {q!r}: hit from {d['ontology_name']}, not {oid}")
            if d["iri"] in seen:
                raise OlsError(f"search {q!r}: repeated hit {d['iri']}")
            seen.add(d["iri"])
            out.append({"curie": d.get("obo_id"), "iri": d["iri"], "label": d.get("label"),
                        "ontology": oid, "defining": d["is_defining_ontology"]})
        if len(out) >= total:
            break
        if not docs:
            raise OlsError(f"search {q!r}: empty page before numFound was reached")
        start += len(docs)
    if len(out) != total:
        raise OlsError(f"search {q!r}: collected {len(out)} of {total}")
    return out


def _rows(curies):
    """Resolve each CURIE; return rows (without licence columns) and every ontology touched."""
    rows, touched = [], set()
    for c in curies:
        t = defining(c)
        if t is None:
            raise OlsError(f"{c}: no defining ontology loaded in OLS")
        rep, why, visited = _follow(t)
        touched.add(t["ontology"])
        touched.update(v["ontology"] for v in visited)  # resolved or not
        rows.append((c, t, rep, why))
    return rows, touched


def export_terms(curies, path):
    """Write a TSV of defining records with each ontology's version and licence, atomically.
    Takes the version of every ontology involved before reading the terms used in the file,
    and refuses if any of them is reloaded before the file is written."""
    _, touched = _rows(curies)                      # discover the ontologies involved
    onts = {oid: ontology(oid) for oid in sorted(touched)}   # baseline
    found, touched2 = _rows(curies)                 # the reads the file is built from
    if not touched2 <= set(onts):
        raise OlsError("replacements moved to another ontology during the export; run it again")
    for oid, o in onts.items():                     # refuse to mix releases
        now = ontology(oid)
        if (now["version"], now["loaded"]) != (o["version"], o["loaded"]):
            raise OlsError(f"{oid} was reloaded during the export; run it again")
    rows = []
    for c, t, rep, why in found:
        o = onts[t["ontology"]]
        lic = sorted({i if i and i != RESTRICTED else v
                      for i, (_, v) in zip(o["licence_ids"], o["licence_values"]) if i != NOTED})
        rows.append([c, t["label"] or "", t["iri"], t["ontology"], o["version"] or "",
                     ";".join(lic), o["licence_status"],
                     str(t["obsolete"]).lower(), t["replaced_by"] or "",
                     rep["curie"] or rep["iri"] if rep else "",
                     why if t["obsolete"] and not rep else ""])
    head = ["curie", "label", "iri", "defining_ontology", "ontology_version", "licence",
            "licence_status", "obsolete", "replaced_by", "replacement_curie", "note"]
    text = "\n".join("\t".join(r) for r in [head] + rows) + "\n"
    for r in rows:
        if any("\t" in x or "\n" in x for x in r):
            raise OlsError(f"{r[0]}: a field contains a tab or newline")
    d = os.path.dirname(os.path.abspath(path))
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".ols-", suffix=".tsv")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(text)
        with open(tmp, encoding="utf-8") as f:
            back = [line.rstrip("\n").split("\t") for line in f]
        if back != [head] + rows:
            raise OlsError("written file does not read back identically")
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise
    data = text.encode("utf-8")
    side = {"file": os.path.basename(path), "size": len(data),
            "sha256": hashlib.sha256(data).hexdigest(), "source": API,
            "ontologies": {k: {"version": v["version"], "version_iri": v["version_iri"],
                               "loaded": v["loaded"], "licence_values": v["licence_values"],
                               "licence_status": v["licence_status"]} for k, v in onts.items()}}
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".ols-", suffix=".json")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(side, f, indent=1)
    os.replace(tmp, path + ".json")
    return len(rows)
PY
fi
```

Every function raises `OlsError` when a request fails or a reply is not what OLS documents,
and `NotFound` (a kind of `OlsError`) only for OLS's documented not-found reply. Neither ever
comes back as an empty list. An empty list means OLS said there was nothing.

## Licences, per ontology

```python
import ols

for oid in ["mondo", "uberon", "efo", "hp", "snomed"]:
    o = ols.ontology(oid)
    print(oid, o["licence_status"], o["licence_ids"], "| version", o["version"])
```

```text
mondo open ['CC-BY-4.0', 'CC-BY-4.0', 'CC-BY-4.0'] | version 2026-12-01
uberon open ['CC-BY-3.0', 'CC-BY-3.0', 'CC-BY-3.0'] | version http://purl.obolibrary.org/obo/uberon/releases/2026-11-05/uberon.owl
efo open ['Apache-2.0', 'noted'] | version 3.96.0
hp check-terms [None, None, None, 'noted'] | version 2026-12-09
snomed unstated [] | version http://snomed.info/sct/900000000000207008/version/20251017
```

`licence_ids` has one entry per statement (registry label, registry URL, ontology file,
rights), and
`licence_values` holds the raw statements with where each came from. UBERON states no
version string, so the helper falls back to its version IRI. EFO's licence appears only in
its file. HPO's points to https://hpo.jax.org/app/license, which returned HTTP 404 on
2026-12-15; read HPO's current terms on its own site before reusing its content.

## Look up a term

```python
import ols

# One CURIE, many ontologies: only one of them defines it.
for r in ols.lookup("MONDO:0005015"):
    print(f"{r['ontology']:7} defining={r['defining']!s:5} {r['label']}")

t = ols.defining("MONDO:0005015")
print(t["curie"], t["iri"], t["label"])
```

```text
ado     defining=False diabetes mellitus (disease)
coho    defining=False diabetes mellitus
covoc   defining=False diabetes mellitus
cpont   defining=False diabetes mellitus
efo     defining=False diabetes mellitus
mondo   defining=True  diabetes mellitus
oba     defining=False diabetes mellitus
opmi    defining=False diabetes mellitus
pride   defining=False diabetes mellitus
MONDO:0005015 http://purl.obolibrary.org/obo/MONDO_0005015 diabetes mellitus
```

`defining()` returns `None` when OLS loads the CURIE only as an import and not its defining
ontology, and raises if two ontologies claim to define it. `term(ontology, iri)` fetches one
term as one ontology serves it, and checks that the record is the one asked for.

## Obsolete terms and their replacements

```python
import ols

for curie in ["GO:0000004", "HP:0030761", "EFO:0000091", "GO:0005625"]:
    t = ols.defining(curie)
    new, why = ols.replacement(t)
    print(curie, t["obsolete"], t["replaced_by"], "->",
          f"{new['curie']} {new['label']}" if new else why)
```

```text
GO:0000004 True GO_0008150 -> GO:0008150 biological_process
HP:0030761 True HP:0000096 -> HP:0000096 Glomerular sclerosis
EFO:0000091 True http://purl.obolibrary.org/obo/NCBITaxon_3702 -> NCBITaxon:3702 Arabidopsis thaliana
GO:0005625 True None -> obsolete with no replacement; consider ['http://purl.obolibrary.org/obo/GO_0005575']
```

The EFO term is replaced by a term in another ontology, NCBITaxon. `replacement()` looks a
reference up by exactly what it is (a full IRI by its IRI, a CURIE by its CURIE, a short form
by its short form), ignores any other record OLS returns, and refuses a short form that names
two different IRIs. It follows a chain of replacements, up to ten steps, until it reaches a
term that is not obsolete. It returns `"replaced"` only then; a loop, a chain that ends on an
obsolete term, or a replacement OLS does not define comes back as `(None, reason)`, and the
export writes that reason in its `note` column. `chain` on the result lists every step. A
`consider` list is a set of candidates for a person to choose from, so the helper does not
pick one.

## Hierarchy and search

```python
import ols

bcell = "http://purl.obolibrary.org/obo/CL_0000236"
for rel in ["parents", "children", "descendants", "hierarchicalAncestors"]:
    print(rel, len(ols.related("cl", bcell, rel)))
for k in ols.related("cl", bcell, "children"):
    print(" ", k["curie"], k["label"])

for h in ols.search("type 2 diabetes mellitus", "efo")[:4]:
    print(h["curie"], h["defining"], h["label"])
```

```text
parents 1
children 7
descendants 98
hierarchicalAncestors 17
  CL:0001201 B cell, CD19-positive
  CL:0009032 B cell of appendix
  CL:0009037 lymph node mantle zone B cell
  CL:0009045 B cell of medullary sinus of lymph node
  CL:0009050 B cell of anorectum
  CL:0009114 monocytoid B cell
  CL:4033068 cycling B cell
MONDO:0005148 False type 2 diabetes mellitus
EFO:1001503 True type II diabetes mellitus with acanthosis nigricans
EFO:0000195 True metabolic syndrome
OBA:2001013 False age of onset of type 2 diabetes mellitus
```

`related()` first confirms the term exists in that ontology, so an empty list means a leaf
(or a root), not a typo; if the term disappears between that check and the hierarchy request,
it raises instead of returning an empty list. The 98 descendants arrive in two pages of 50. Search results are ranked text
matches, not mappings: in EFO the top hit is MONDO's term imported into EFO
(`defining=False`), followed by terms that merely mention the phrase. Resolve a hit with
`defining()` before you rely on it, and pass `exact=True` to match a label or synonym exactly.

## Joining to other resources

- Join on the CURIE or the IRI from the **defining** ontology. Labels change between releases
  and differ between importing ontologies.
- Replace obsolete ids before joining, with `replacement()`. Record the version of the
  ontology you resolved against; OLS will have moved on next month.
- For gene annotations to GO terms, use the `gene-ontology` skill; this one resolves the terms
  themselves. For HPO annotations and disease–phenotype links, use `hpo-monarch`. For ChEBI
  structures and Rhea reactions, use `chebi-rhea`.

## Get the files

`export_terms()` resolves a list of CURIEs to their defining records and writes a
tab-separated table, one row per CURIE, with each ontology's loaded version and licence,
obsolete status and replacement. It writes to a temporary file in the target directory, reads
it back, and only then replaces the target. It also writes a `.json` sidecar with the size,
SHA-256, source and, for every ontology used, its version, version IRI, load time and raw
licence statements. "Every ontology used" includes every ontology a replacement chain
passes through, whether or not the chain resolves. The export first finds those ontologies, records their versions, then reads the terms
the file is built from, and records the versions again; if any ontology was reloaded in
between, it refuses rather than mix two releases in one file.

```python
import ols

n = ols.export_terms(["MONDO:0005148", "UBERON:0002107", "CL:0000236", "GO:0000004", "HP:0030761"],
                     "terms.tsv")
print(n, "rows")
print(open("terms.tsv").read())
```

```text
5 rows
curie	label	iri	defining_ontology	ontology_version	licence	licence_status	obsolete	replaced_by	replacement_curie	note
MONDO:0005148	type 2 diabetes mellitus	http://purl.obolibrary.org/obo/MONDO_0005148	mondo	2026-12-01	CC-BY-4.0	open	false			
UBERON:0002107	liver	http://purl.obolibrary.org/obo/UBERON_0002107	uberon	http://purl.obolibrary.org/obo/uberon/releases/2026-11-05/uberon.owl	CC-BY-3.0	open	false			
CL:0000236	B cell	http://purl.obolibrary.org/obo/CL_0000236	cl	2026-11-13	CC-BY-4.0	open	false			
GO:0000004	GO_0000004	http://purl.obolibrary.org/obo/GO_0000004	go	2026-07-26	CC-BY-4.0	open	true	GO_0008150	GO:0008150	
HP:0030761	obsolete Renal glomerular fibrosis	http://purl.obolibrary.org/obo/HP_0030761	hp	2026-12-09	hpo;https://hpo.jax.org/app/license	check-terms	true	HP:0000096	HP:0000096	
```

Empty cells mean the field does not apply: a term that is not obsolete has no replacement,
and the `note` column is filled only when an obsolete term has none. The table holds ids,
labels and licence facts, not ontology content; the whole ontology file is at each
ontology's own release URL (the `version_iri` in the sidecar), under that ontology's licence.

## Try it

**Data.** The live OLS4 API at EMBL-EBI: MONDO (CC BY 4.0), CL (CC BY 4.0), UBERON (CC BY
3.0), EFO (Apache-2.0), GO (CC BY 4.0), HPO (its own licence) and SNOMED CT (no licence
stated in OLS; only its licence metadata is read). Open, no key. Confirmed reachable on
2026-12-15. The block writes the helper, checks licences, defining ontologies, obsolete-term
replacements in all three spellings, paged hierarchy, search and the export, and then feeds
the helper malformed replies to check that each one raises.

**Invariants** (a failure means the skill is wrong): only one ontology defines MONDO:0005015;
children are a subset of descendants and paging returns no repeats; an unknown ontology and a
missing term are `NotFound`, while a single-encoded IRI (HTTP 400), HTML, odd 404 bodies,
wrong records, short, over-full or repeated pages, partial search replies, two defining
ontologies and a reload during export all raise `OlsError`; replacements resolve to live terms
by exact identity, and loops or dead ends are never `replaced`; licences in query strings or
compound expressions are never `open`; the export's sidecar covers every ontology touched and
its hash matches the file.

**Observed values** (dated; a mismatch is drift to investigate): the licences above, the three
replacements, 98 descendants of B cell and MONDO:0005148 as the exact match, on 2026-12-15.

**Run.** In an empty directory:

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > ols.py <<'PY'
"""Small OLS4 client: ontologies with their licences, terms, hierarchy, search, export."""
import hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request

API = "https://www.ebi.ac.uk/ols4/api"
UA = "ols-skill/1.0 (heurekaskills)"
NOT_FOUND_V1 = "The requested resource was not found"   # /api/... routes
NOT_FOUND_V2 = "The requested resource was not found."  # /api/v2/... routes
RELATIONS = {"parents", "children", "ancestors", "descendants",
             "hierarchicalParents", "hierarchicalChildren",
             "hierarchicalAncestors", "hierarchicalDescendants"}
# Licence URLs recognised as permissive, matched on host and path only (never the query).
URL_IDS = {
    ("creativecommons.org", "/publicdomain/zero/1.0"): "CC0-1.0",
    ("creativecommons.org", "/licenses/by/4.0"): "CC-BY-4.0",
    ("creativecommons.org", "/licenses/by/3.0"): "CC-BY-3.0",
    ("apache.org", "/licenses/license-2.0"): "Apache-2.0",
}
# Licence labels recognised exactly. A compound expression ("X AND Y") matches nothing.
LABEL_IDS = {"cc0 1.0": "CC0-1.0", "cc0-1.0": "CC0-1.0", "cc0": "CC0-1.0",
             "cc by 4.0": "CC-BY-4.0", "cc-by-4.0": "CC-BY-4.0",
             "cc by 3.0": "CC-BY-3.0", "cc-by-3.0": "CC-BY-3.0",
             "apache-2.0": "Apache-2.0", "apache 2.0": "Apache-2.0"}
RESTRICTED = "restricted"  # non-commercial, no-derivatives or research-only terms
NOTED = "noted"            # a rights statement with no restrictive terms: kept, not classified
RIGHTS_KEYS = [("http://purl.org/dc/terms/license", "ontology file"),
               ("http://purl.org/dc/terms/rights", "rights"),
               ("http://purl.org/dc/elements/1.1/rights", "rights")]
RESTRICTIVE_PROSE = re.compile(r"non-?commercial|research[- ]only|no ?derivatives|"
                               r"creativecommons\.org/licenses/by-n[cd]|\bcc[- ]by-n[cd]\b", re.I)

class OlsError(Exception):
    """The request failed or the reply was not what OLS documents. Never means 'none'."""


class NotFound(OlsError):
    """OLS answered with its documented not-found reply for the requested resource."""


def _fetch(url):
    """One GET. Returns (status, content_type, body). Replaced by stubs in Try it."""
    req = urllib.request.Request(url, headers={"Accept": "application/json", "User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.status, r.headers.get("Content-Type", ""), r.read(20_000_000)
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get("Content-Type", ""), e.read(100_000)


def _get(url):
    """GET with retries on 5xx and network errors; returns parsed JSON or raises."""
    for attempt in range(4):
        try:
            status, ctype, body = _fetch(url)
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if attempt == 3:
                raise OlsError(f"{url}: {e}") from e
            time.sleep(2 * (attempt + 1))
            continue
        if status >= 500 and attempt < 3:
            time.sleep(2 * (attempt + 1))
            continue
        break
    if "json" not in ctype.lower():
        raise OlsError(f"{url}: HTTP {status}, not JSON ({ctype or 'no content type'})")
    try:
        data = json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, ValueError) as e:
        raise OlsError(f"{url}: HTTP {status}, unreadable JSON") from e
    if status == 404:
        want = NOT_FOUND_V2 if "/api/v2/" in url else NOT_FOUND_V1
        if (isinstance(data, dict) and set(data) == {"status", "message"}
                and type(data["status"]) is int and data["status"] == 404
                and type(data["message"]) is str and data["message"] == want):
            raise NotFound(url)
        raise OlsError(f"{url}: HTTP 404 with an undocumented body")
    if status != 200 or not isinstance(data, dict):
        raise OlsError(f"{url}: HTTP {status}")
    return data


def iri_path(iri):
    """OLS wants the IRI URL-encoded twice inside the path. Once gives HTTP 400."""
    if not iri.startswith(("http://", "https://")):
        raise ValueError(f"not an IRI: {iri!r}")
    return urllib.parse.quote(urllib.parse.quote(iri, safe=""), safe="")


def _need(rec, key, kind, where):
    if key not in rec or not isinstance(rec[key], kind):
        raise OlsError(f"{where}: field {key!r} missing or of the wrong type")
    return rec[key]


def _licence_values(v2):
    """Every licence statement OLS holds for an ontology, as (source, value) pairs."""
    out = []
    reg = v2.get("license")
    if isinstance(reg, dict):
        for k in ("label", "url"):  # both: a label and a URL can disagree
            v = reg.get(k)
            if isinstance(v, str) and v.strip():
                out.append((f"registry {k}", v.strip()))
            elif v is not None:
                raise OlsError(f"ontology licence {k} has an unexpected shape")
    elif reg is not None:
        raise OlsError("ontology licence field has an unexpected shape")
    for key, source in RIGHTS_KEYS:
        val = v2.get(key)
        for v in (val if isinstance(val, list) else [val]):
            if isinstance(v, str) and v.strip():
                out.append((source, v.strip()))
            elif v is not None:
                raise OlsError(f"{key} has an unexpected shape")
    return out


def licence_id(value):
    """A recognised permissive id, RESTRICTED, or None (unrecognised: read the terms)."""
    v = value.strip()
    low = v.lower()
    if low.startswith("www."):
        low = "http://" + low
    if re.match(r"https?://", low):
        u = urllib.parse.urlsplit(low)
        host = u.hostname or ""
        host = host[4:] if host.startswith("www.") else host
        path = u.path.rstrip("/")
        path = path[:-len("/legalcode")] if path.endswith("/legalcode") else path
        if host == "creativecommons.org" and re.match(r"/licenses/by-(nc|nd)", path):
            return RESTRICTED
        return URL_IDS.get((host, path))
    label = re.sub(r"\s+", " ", low)
    if re.search(r"\b(nc|nd|non-?commercial|no ?derivatives|research[- ]only)\b", label):
        return RESTRICTED
    return LABEL_IDS.get(label)


def classify_licence(values):
    """open | restricted | conflict | check-terms | unstated, plus the id for each value."""
    ids = [(RESTRICTED if RESTRICTIVE_PROSE.search(v) else NOTED) if src == "rights"
           else licence_id(v) for src, v in values]
    if not [i for i in ids if i != NOTED]:
        return "unstated", ids
    distinct = set(ids) - {NOTED}
    if len(distinct) > 1:
        return "conflict", ids
    only = distinct.pop()
    if only is None:
        return "check-terms", ids
    if only == RESTRICTED:
        return "restricted", ids
    return "open", ids

def ontology(oid):
    """Ontology record: loaded version, term count and every licence statement."""
    v1 = _get(f"{API}/ontologies/{urllib.parse.quote(oid)}")
    v2 = _get(f"{API}/v2/ontologies/{urllib.parse.quote(oid)}")
    if v1.get("ontologyId") != oid or v2.get("ontologyId") != oid:
        raise OlsError(f"asked for ontology {oid!r}, got {v1.get('ontologyId')!r}/{v2.get('ontologyId')!r}")
    cfg = _need(v1, "config", dict, oid)
    if v1.get("loaded") != v2.get("loaded") or (
            cfg.get("versionIri") != v2.get("http://www.w3.org/2002/07/owl#versionIRI")):
        raise OlsError(f"{oid}: v1 and v2 metadata describe different loads; ask again")
    values = _licence_values(v2)
    status, ids = classify_licence(values)
    return {
        "id": oid,
        "title": cfg.get("title"),
        "version": v1.get("version") or cfg.get("version") or cfg.get("versionIri"),
        "version_iri": cfg.get("versionIri"),
        "loaded": _need(v1, "loaded", str, oid),
        "status": _need(v1, "status", str, oid),
        "terms": _need(v1, "numberOfTerms", int, oid),
        "licence_values": values,
        "licence_ids": ids,
        "licence_status": status,
    }


def _term(rec, where):
    """Validate one OLS term record and keep the fields this skill reports."""
    for key in ("iri", "ontology_name", "short_form"):
        _need(rec, key, str, where)
    for key in ("is_defining_ontology", "is_obsolete"):
        _need(rec, key, bool, where)
    rb = rec.get("term_replaced_by")
    if rb is not None and not isinstance(rb, str):
        raise OlsError(f"{where}: term_replaced_by has an unexpected shape")
    ann = rec.get("annotation") or {}
    return {
        "curie": rec.get("obo_id"),
        "iri": rec["iri"],
        "short_form": rec["short_form"],
        "label": rec.get("label"),
        "ontology": rec["ontology_name"],
        "defining": rec["is_defining_ontology"],
        "obsolete": rec["is_obsolete"],
        "replaced_by": rb,
        "consider": list(ann.get("consider", [])) if isinstance(ann, dict) else [],
    }


def _paged(url, field, where):
    """All records of a HAL list. Uses the page size OLS reports; totals must agree exactly."""
    out, seen, page, first = [], set(), 0, None
    while True:
        sep = "&" if "?" in url else "?"
        data = _get(f"{url}{sep}page={page}&size=50")
        info = _need(data, "page", dict, where)
        n, t, s, tp = (info.get(k) for k in ("number", "totalElements", "size", "totalPages"))
        if not all(type(x) is int for x in (n, t, s, tp)) or n != page or s < 1 or t < 0:
            raise OlsError(f"{where}: bad page block {info}")
        if first is None:
            first = (t, s)
        elif (t, s) != first:
            raise OlsError(f"{where}: total or page size changed while paging")
        emb = data.get("_embedded")
        recs = emb.get(field) if isinstance(emb, dict) else None
        if emb is not None and not isinstance(recs, list):
            raise OlsError(f"{where}: _embedded has no {field} list")
        recs = recs or []
        expect = min(s, t - page * s)
        if len(recs) != expect:
            raise OlsError(f"{where}: page {page} has {len(recs)} records, expected {expect}")
        for r in recs:
            t_ = _term(r, where)
            key = (t_["ontology"], t_["iri"])
            if key in seen:
                raise OlsError(f"{where}: repeated record {key}")
            seen.add(key)
            out.append(t_)
        page += 1
        if page >= tp:
            break
    if len(out) != first[0]:
        raise OlsError(f"{where}: collected {len(out)} of {first[0]}")
    return out

def term(oid, iri):
    """One term as a given ontology serves it. The record must be the one asked for."""
    rec = _get(f"{API}/ontologies/{urllib.parse.quote(oid)}/terms/{iri_path(iri)}")
    t = _term(rec, iri)
    if t["iri"] != iri or t["ontology"] != oid:
        raise OlsError(f"asked for {iri} in {oid}, got {t['iri']} in {t['ontology']}")
    return t


def lookup(curie):
    """Every ontology in OLS that carries a CURIE. Exactly one should be the defining one."""
    if not re.fullmatch(r"[A-Za-z][A-Za-z0-9_.]*:[A-Za-z0-9_.\-]+", curie):
        raise ValueError(f"not a CURIE: {curie!r}")
    recs = _paged(f"{API}/terms?obo_id={urllib.parse.quote(curie)}", "terms", curie)
    if not recs:
        raise NotFound(f"no ontology in OLS carries {curie}")
    for r in recs:
        if r["curie"] != curie:
            raise OlsError(f"asked for {curie}, got {r['curie']}")
    return recs


def defining(curie):
    """The record from the ontology that defines the CURIE. None if OLS loads no defining one."""
    recs = [r for r in lookup(curie) if r["defining"]]
    if len(recs) > 1:
        raise OlsError(f"{curie}: {len(recs)} ontologies claim to define it")
    return recs[0] if recs else None


def _resolve(ref):
    """(defining record, note) for a reference given as a full IRI, a CURIE or a short form.
    Only records matching it exactly count. None, with the reason, when OLS defines no such term."""
    if re.match(r"https?://", ref):
        param, key = "iri", "iri"
    elif re.fullmatch(r"[A-Za-z][A-Za-z0-9_.]*:[A-Za-z0-9_.\-]+", ref):
        param, key = "obo_id", "curie"
    elif re.fullmatch(r"[A-Za-z][A-Za-z0-9.]*_[A-Za-z0-9_.\-]+", ref):
        param, key = "short_form", "short_form"
    else:
        raise OlsError(f"replacement {ref!r} is not an IRI, CURIE or short form")
    recs = [r for r in _paged(f"{API}/terms?{urllib.parse.urlencode({param: ref})}", "terms", ref)
            if r[key] == ref]
    if len({r["iri"] for r in recs}) > 1:
        raise OlsError(f"{ref} names more than one IRI; give the replacement as an IRI")
    hits = [r for r in recs if r["defining"]]
    if len(hits) > 1:
        raise OlsError(f"{ref}: {len(hits)} ontologies claim to define it")
    if hits:
        return hits[0], "defined"
    if recs:
        return None, f"replacement {ref} is only imported, not defined, in OLS ({recs[0]['ontology']})"
    return None, f"replacement {ref} has no record in OLS"


def _follow(t, max_steps=10):
    """(live replacement or None, reason, every record visited). See replacement()."""
    if not t["obsolete"]:
        return None, "not obsolete", []
    seen, cur, chain = {t["iri"]}, t, []
    for _ in range(max_steps):
        if not cur["replaced_by"]:
            extra = f"; consider {cur['consider']}" if cur["consider"] else ""
            return None, ("obsolete with no replacement" if cur is t
                          else f"chain ends at obsolete {cur['iri']} with no replacement") + extra, chain
        nxt, note = _resolve(cur["replaced_by"])
        if nxt is None:
            return None, note, chain
        if nxt["iri"] in seen:
            return None, f"replacement chain loops at {nxt['iri']}", chain
        seen.add(nxt["iri"])
        chain.append(nxt)
        if not nxt["obsolete"]:
            return dict(nxt, chain=[{"iri": c["iri"], "ontology": c["ontology"]} for c in chain]), "replaced", chain
        cur = nxt
    return None, f"replacement chain longer than {max_steps} steps", chain


def replacement(t, max_steps=10):
    """For an obsolete term: (defining record of its live replacement, "replaced"),
    or (None, reason). Follows chains of replacements; a loop or a dead end is never 'replaced'."""
    rec, why, _ = _follow(t, max_steps)
    return rec, why

def related(oid, iri, relation):
    """Parents, children, ancestors, descendants (and hierarchical* variants that add part_of)."""
    if relation not in RELATIONS:
        raise ValueError(f"relation must be one of {sorted(RELATIONS)}")
    term(oid, iri)  # the term itself must exist in this ontology, so an empty list means none
    try:
        recs = _paged(f"{API}/ontologies/{urllib.parse.quote(oid)}/terms/{iri_path(iri)}/{relation}",
                      "terms", f"{relation} of {iri}")
    except NotFound as e:
        raise OlsError(f"{iri} vanished from {oid} between requests; ask again") from e
    if not recs:
        try:
            term(oid, iri)  # an empty list is a leaf or root only if the term is still there
        except NotFound as e:
            raise OlsError(f"{iri} vanished from {oid} between requests; ask again") from e
    for r in recs:
        if r["ontology"] != oid:
            raise OlsError(f"{relation} of {iri}: record from {r['ontology']}, not {oid}")
    return recs


def search(q, oid, exact=False, rows=500):
    """Search one ontology. Results are candidates: resolve each with term() before trusting it."""
    ontology(oid)  # an unknown ontology id silently returns zero hits, so check it exists first
    fields = "iri,label,obo_id,short_form,ontology_name,is_defining_ontology"
    out, seen, start, total = [], set(), 0, None
    while True:
        params = {"q": q, "ontology": oid, "rows": rows, "start": start,
                  "exact": str(exact).lower(), "fieldList": fields}
        data = _get(f"{API}/search?{urllib.parse.urlencode(params)}")
        hdr, resp = data.get("responseHeader"), data.get("response")
        if (not isinstance(hdr, dict) or type(hdr.get("status")) is not int or hdr["status"] != 0
                or hdr.get("partialResults") or data.get("partialResults")
                or not isinstance(resp, dict)):
            raise OlsError(f"search {q!r}: failed or partial reply")
        n, s, docs = resp.get("numFound"), resp.get("start"), resp.get("docs")
        if type(n) is not int or s != start or not isinstance(docs, list) or len(docs) > rows:
            raise OlsError(f"search {q!r}: bad response block")
        if total is None:
            total = n
        elif n != total:
            raise OlsError(f"search {q!r}: numFound changed while paging")
        for d in docs:
            for key in ("iri", "short_form", "ontology_name"):
                _need(d, key, str, f"search {q!r}")
            _need(d, "is_defining_ontology", bool, f"search {q!r}")
            if d["ontology_name"] != oid:
                raise OlsError(f"search {q!r}: hit from {d['ontology_name']}, not {oid}")
            if d["iri"] in seen:
                raise OlsError(f"search {q!r}: repeated hit {d['iri']}")
            seen.add(d["iri"])
            out.append({"curie": d.get("obo_id"), "iri": d["iri"], "label": d.get("label"),
                        "ontology": oid, "defining": d["is_defining_ontology"]})
        if len(out) >= total:
            break
        if not docs:
            raise OlsError(f"search {q!r}: empty page before numFound was reached")
        start += len(docs)
    if len(out) != total:
        raise OlsError(f"search {q!r}: collected {len(out)} of {total}")
    return out


def _rows(curies):
    """Resolve each CURIE; return rows (without licence columns) and every ontology touched."""
    rows, touched = [], set()
    for c in curies:
        t = defining(c)
        if t is None:
            raise OlsError(f"{c}: no defining ontology loaded in OLS")
        rep, why, visited = _follow(t)
        touched.add(t["ontology"])
        touched.update(v["ontology"] for v in visited)  # resolved or not
        rows.append((c, t, rep, why))
    return rows, touched


def export_terms(curies, path):
    """Write a TSV of defining records with each ontology's version and licence, atomically.
    Takes the version of every ontology involved before reading the terms used in the file,
    and refuses if any of them is reloaded before the file is written."""
    _, touched = _rows(curies)                      # discover the ontologies involved
    onts = {oid: ontology(oid) for oid in sorted(touched)}   # baseline
    found, touched2 = _rows(curies)                 # the reads the file is built from
    if not touched2 <= set(onts):
        raise OlsError("replacements moved to another ontology during the export; run it again")
    for oid, o in onts.items():                     # refuse to mix releases
        now = ontology(oid)
        if (now["version"], now["loaded"]) != (o["version"], o["loaded"]):
            raise OlsError(f"{oid} was reloaded during the export; run it again")
    rows = []
    for c, t, rep, why in found:
        o = onts[t["ontology"]]
        lic = sorted({i if i and i != RESTRICTED else v
                      for i, (_, v) in zip(o["licence_ids"], o["licence_values"]) if i != NOTED})
        rows.append([c, t["label"] or "", t["iri"], t["ontology"], o["version"] or "",
                     ";".join(lic), o["licence_status"],
                     str(t["obsolete"]).lower(), t["replaced_by"] or "",
                     rep["curie"] or rep["iri"] if rep else "",
                     why if t["obsolete"] and not rep else ""])
    head = ["curie", "label", "iri", "defining_ontology", "ontology_version", "licence",
            "licence_status", "obsolete", "replaced_by", "replacement_curie", "note"]
    text = "\n".join("\t".join(r) for r in [head] + rows) + "\n"
    for r in rows:
        if any("\t" in x or "\n" in x for x in r):
            raise OlsError(f"{r[0]}: a field contains a tab or newline")
    d = os.path.dirname(os.path.abspath(path))
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".ols-", suffix=".tsv")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(text)
        with open(tmp, encoding="utf-8") as f:
            back = [line.rstrip("\n").split("\t") for line in f]
        if back != [head] + rows:
            raise OlsError("written file does not read back identically")
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise
    data = text.encode("utf-8")
    side = {"file": os.path.basename(path), "size": len(data),
            "sha256": hashlib.sha256(data).hexdigest(), "source": API,
            "ontologies": {k: {"version": v["version"], "version_iri": v["version_iri"],
                               "loaded": v["loaded"], "licence_values": v["licence_values"],
                               "licence_status": v["licence_status"]} for k, v in onts.items()}}
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".ols-", suffix=".json")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(side, f, indent=1)
    os.replace(tmp, path + ".json")
    return len(rows)
PY
cat > check.py <<'PY'
import json, os, sys, hashlib
sys.path.insert(0, os.getcwd())
import ols

fails = 0
def ok(cond, what):
    global fails
    print(("ok   " if cond else "FAIL ") + what)
    fails += 0 if cond else 1

def raises(fn, kind, what, not_kind=None, match=None):
    try:
        fn()
    except Exception as e:
        good = (isinstance(e, kind) and not (not_kind and isinstance(e, not_kind))
                and (match is None or match in str(e)))
        ok(good, f"{what} -> {type(e).__name__}")
        return
    ok(False, f"{what} -> no error")

STUB_ONLY = os.environ.get("OLS_STUB_ONLY") == "1"  # for mutation runs only; never a pass
if STUB_ONLY:
    print("LIVE CHECKS SKIPPED (OLS_STUB_ONLY=1)")
else:
    # ---- live: licences are per ontology, never one blanket licence ----
    lic = {o: ols.ontology(o) for o in ["mondo", "uberon", "efo", "hp", "snomed"]}
    ok(lic["mondo"]["licence_status"] == "open" and set(lic["mondo"]["licence_ids"]) == {"CC-BY-4.0"}, "MONDO is CC BY 4.0")
    ok(set(lic["uberon"]["licence_ids"]) == {"CC-BY-3.0"}, "UBERON is CC BY 3.0")
    ok(lic["efo"]["licence_status"] == "open" and lic["efo"]["licence_ids"] == ["Apache-2.0", "noted"],
       "EFO states Apache-2.0 in its file, plus a copyright line")
    ok(lic["hp"]["licence_status"] == "check-terms", "HPO has its own licence page: check-terms")
    ok(lic["snomed"]["licence_status"] == "unstated", "SNOMED CT states no licence in OLS: unstated")
    # ---- live: one CURIE, many ontologies, one defining ----
    recs = ols.lookup("MONDO:0005015")
    ok(len(recs) >= 2 and [r["ontology"] for r in recs if r["defining"]] == ["mondo"], "MONDO:0005015 defined only by mondo")
    ok(any(r["ontology"] == "efo" and not r["defining"] for r in recs), "EFO imports it without defining it")
    ok(ols.defining("MONDO:0005015")["label"] == "diabetes mellitus", "label from the defining ontology")
    # ---- live: obsolete terms and their replacements, in all three formats ----
    for old, new, label in [("GO:0000004", "GO:0008150", "biological_process"),
                            ("HP:0030761", "HP:0000096", "Glomerular sclerosis"),
                            ("EFO:0000091", "NCBITaxon:3702", "Arabidopsis thaliana")]:
        t = ols.defining(old)
        r, why = ols.replacement(t)
        ok(t["obsolete"] and why == "replaced" and r["curie"] == new and r["label"] == label
           and r["obsolete"] is False, f"{old} -> live {new} {label}")
    r, why = ols.replacement(ols.defining("GO:0005625"))
    ok(r is None and "GO_0005575" in why, "GO:0005625 obsolete, no replacement, consider GO:0005575")
    # ---- live: hierarchy, paged across more than one page ----
    bcell = "http://purl.obolibrary.org/obo/CL_0000236"
    kids = ols.related("cl", bcell, "children")
    desc = ols.related("cl", bcell, "descendants")
    ok(len(desc) > 50 and len({d["iri"] for d in desc}) == len(desc), f"B cell descendants span pages ({len(desc)})")
    ok({k["iri"] for k in kids} <= {d["iri"] for d in desc}, "children are descendants")
    # ---- live: search ----
    hits = ols.search("type 2 diabetes mellitus", "mondo", exact=True)
    ok([h["curie"] for h in hits] == ["MONDO:0005148"], "exact search finds MONDO:0005148")
    raises(lambda: ols.search("diabetes", "nosuchontology"), ols.NotFound, "unknown ontology is NotFound, not zero hits")
    raises(lambda: ols.term("mondo", "http://purl.obolibrary.org/obo/MONDO_9999999"), ols.NotFound, "missing term is NotFound")
    single = ols.urllib.parse.quote("http://purl.obolibrary.org/obo/MONDO_0005015", safe="")
    raises(lambda: ols._get(f"{ols.API}/ontologies/mondo/terms/{single}"), ols.OlsError, "single-encoded IRI fails", ols.NotFound, match="HTTP 400")
    # ---- live: files on disk ----
    n = ols.export_terms(["MONDO:0005015", "GO:0000004", "HP:0030761"], "terms.tsv")
    side = json.load(open("terms.tsv.json"))
    data = open("terms.tsv", "rb").read()
    ok(n == 3 and side["sha256"] == hashlib.sha256(data).hexdigest(), "export written and its sidecar matches")
    ok(set(side["ontologies"]) == {"mondo", "go", "hp"}, "sidecar records each ontology's version and licence")

# ---- stubbed replies: each must raise, and only the documented 404 is NotFound ----
real_fetch, real_sleep = ols._fetch, ols.time.sleep
ols.time.sleep = lambda s: None
J = "application/json"
NF = {"status": 404, "message": "The requested resource was not found"}
def stub(routes):
    def f(url):
        for key, reply in routes:
            if key in url:
                return reply() if callable(reply) else reply
        raise AssertionError(f"unrouted {url}")
    ols._fetch = f
def jb(x):
    return json.dumps(x).encode()
def rec(n=1, ont="x", **kw):
    iri = f"http://purl.obolibrary.org/obo/X_{n}"
    r = {"iri": iri, "ontology_name": ont, "short_form": f"X_{n}", "obo_id": f"X:{n}",
         "label": "x", "is_defining_ontology": True, "is_obsolete": False, "term_replaced_by": None}
    r.update(kw)
    return r
def page(recs, n=0, total=None, size=2, pages=None):
    t = len(recs) if total is None else total
    return 200, J, jb({"page": {"number": n, "size": size, "totalElements": t,
                                "totalPages": -(-t // size) if pages is None else pages},
                       "_embedded": {"terms": recs}})
def empty():
    return 200, J, jb({"page": {"number": 0, "size": 50, "totalElements": 0, "totalPages": 0}})
X = "http://purl.obolibrary.org/obo/X_1"

stub([("terms/", (400, "text/html", b"<html>Bad Request</html>"))])
raises(lambda: ols.term("x", X), ols.OlsError, "HTML 400 is a failure", ols.NotFound)
stub([("terms/", (200, "text/html", jb(rec())))])
raises(lambda: ols.term("x", X), ols.OlsError, "JSON served as text/html is refused")
stub([("terms/", (404, J, jb(dict(NF, error="x"))))])
raises(lambda: ols.term("x", X), ols.OlsError, "404 with an extra field is not NotFound", ols.NotFound)
stub([("terms/", (404, J, jb({"status": 404, "message": "Upstream index unavailable"})))])
raises(lambda: ols.term("x", X), ols.OlsError, "404 with another message is not NotFound", ols.NotFound)
stub([("terms/", (404, J, jb({"status": 404.0, "message": NF["message"]})))])
raises(lambda: ols.term("x", X), ols.OlsError, "404 with a float status is not NotFound", ols.NotFound)
stub([("terms/", (404, J, jb({"status": 404, "message": NF["message"] + "."})))])
raises(lambda: ols.term("x", X), ols.OlsError, "404 with the v2 message on a v1 route is not NotFound", ols.NotFound)
stub([("terms/", (404, J, jb({"status": 404, "message": [NF["message"]]})))])
raises(lambda: ols.term("x", X), ols.OlsError, "404 with a list message is OlsError, not TypeError", ols.NotFound)
stub([("terms/", (404, J, jb(NF)))])
raises(lambda: ols.term("x", X), ols.NotFound, "documented 404 is NotFound")
stub([("terms/", (200, J, b"\xef\xbb\xbf" + b"not json"))])
raises(lambda: ols.term("x", X), ols.OlsError, "BOM plus garbage is a failure", ols.NotFound)
stub([("terms/", (503, J, jb({})))])
raises(lambda: ols.term("x", X), ols.OlsError, "repeated 503 is a failure", ols.NotFound)
stub([("terms/", (200, J, jb(rec(2))))])
raises(lambda: ols.term("x", X), ols.OlsError, "a different term back is refused")
stub([("terms/", (200, J, jb(rec(ont="y"))))])
raises(lambda: ols.term("x", X), ols.OlsError, "a term from another ontology is refused")
r = rec(); del r["is_obsolete"]
stub([("terms/", (200, J, jb(r)))])
raises(lambda: ols.term("x", X), ols.OlsError, "missing is_obsolete is refused")
stub([("terms/", (200, J, jb(rec(is_defining_ontology="true"))))])
raises(lambda: ols.term("x", X), ols.OlsError, "a string where a boolean belongs is refused")

# paging
x1, x2, x3, x4, x5 = (rec(i, obo_id="X:1") for i in range(1, 6))
stub([("page=0", page([x1, x2], 0, 3)), ("page=1", page([], 1, 3))])
raises(lambda: ols.lookup("X:1"), ols.OlsError, "a short page before the total is refused")
stub([("page=0", page([x1, x2], 0, 5)), ("page=1", page([x3], 1, 5)), ("page=2", page([x4, x5], 2, 5))])
raises(lambda: ols.lookup("X:1"), ols.OlsError, "a short page in the middle is refused")
stub([("page=0", page([x1, x2], 0, 4)), ("page=1", page([x2, x3], 1, 4))])
raises(lambda: ols.lookup("X:1"), ols.OlsError, "a repeated record across pages is refused")
stub([("page=0", page([x1, x2], 0, 3)), ("page=1", page([x3], 0, 3))])
raises(lambda: ols.lookup("X:1"), ols.OlsError, "a page that reports the wrong number is refused")
stub([("page=0", page([x1, x2], 0, 3)), ("page=1", page([x3], 1, 5))])
raises(lambda: ols.lookup("X:1"), ols.OlsError, "a total that changes mid-run is refused")
stub([("page=0", page([x1], 0, 3, size=1)), ("page=1", page([x2], 1, 4, size=1)),
      ("page=2", page([x3], 2, 3, size=1))])
raises(lambda: ols.lookup("X:1"), ols.OlsError, "a total that differs on one page is refused")
stub([("page=0", page([x1, x2, x3], 0, 4, size=2, pages=2))])
raises(lambda: ols.lookup("X:1"), ols.OlsError, "an over-full page is refused")
stub([("page=0", page([x1, x2], 0, 4, pages=1))])
raises(lambda: ols.lookup("X:1"), ols.OlsError, "a totalPages that stops short of the total is refused")
stub([("page=0", page([x1], 0, total=0))])
raises(lambda: ols.lookup("X:1"), ols.OlsError, "a total of 0 with a record is refused", ols.NotFound)
stub([("page=0", page([x1, x2], 0, 3)), ("page=1", page([rec(3, obo_id="X:3")], 1, 3))])
raises(lambda: ols.lookup("X:1"), ols.OlsError, "a record for another CURIE is refused")
stub([("page=0", page([x1, x2], 0, 3)), ("page=1", page([x3], 1, 3))])
ok(len(ols.lookup("X:1")) == 3, "a complete two-page list is accepted")
stub([("page=0", page([rec(), rec(ont="y")], 0, 2))])
raises(lambda: ols.defining("X:1"), ols.OlsError, "two defining ontologies are refused")
stub([("page=0", empty())])
raises(lambda: ols.lookup("X:1"), ols.NotFound, "a CURIE no ontology carries is NotFound")
stub([("page=0", (200, J, jb({"page": {"number": 0, "size": 50, "totalElements": 1, "totalPages": 1}})))])
raises(lambda: ols.lookup("X:1"), ols.OlsError, "a total of 1 with no records is a failure", ols.NotFound)
stub([("page=0", page([rec(), rec(ont="y", is_defining_ontology=False)], 0, 2))])
ok(ols.defining("X:1")["ontology"] == "x", "defining() picks the defining record")

# hierarchy
stub([("/children", page([rec(2, ont="y")], 0, 1)), ("terms/", (200, J, jb(rec())))])
raises(lambda: ols.related("x", X, "children"), ols.OlsError, "a child from another ontology is refused")
stub([("/children", empty()), ("terms/", (404, J, jb(NF)))])
raises(lambda: ols.related("x", X, "children"), ols.NotFound, "children of a missing term is NotFound, not empty")
stub([("/children", empty()), ("terms/", (200, J, jb(rec())))])
ok(ols.related("x", X, "children") == [], "a leaf term has no children")
stub([("/children", (404, J, jb(NF))), ("terms/", (200, J, jb(rec())))])
raises(lambda: ols.related("x", X, "children"), ols.OlsError, "a 404 on the hierarchy after the check is an error", ols.NotFound)
gone = iter([(200, J, jb(rec())), (404, J, jb(NF))])
stub([("/children", empty()), ("terms/", lambda: next(gone))])
raises(lambda: ols.related("x", X, "children"), ols.OlsError, "a term that vanishes is an error, not a leaf", ols.NotFound)

# search
def v1(version="1", oid="x"):
    return 200, J, jb({"ontologyId": oid, "config": {"title": oid}, "loaded": "t", "status": "LOADED",
                       "numberOfTerms": 1, "version": version})
def v2(oid="x", lic=None, loaded="t", **extra):
    return 200, J, jb(dict({"ontologyId": oid, "license": lic, "loaded": loaded}, **extra))
def sr(docs, n, start=0, status=0, **hdr):
    return 200, J, jb({"responseHeader": dict({"status": status}, **hdr),
                       "response": {"numFound": n, "start": start, "docs": docs}})
hit = {"iri": X, "short_form": "X_1", "ontology_name": "x", "is_defining_ontology": True, "obo_id": "X:1"}
base = [("/v2/ontologies/", v2()), ("/ontologies/", v1())]
stub(base + [("/search", sr([hit], 1, status=1))])
raises(lambda: ols.search("q", "x"), ols.OlsError, "a search reply with a bad status is refused")
stub(base + [("/search", sr([], 0, partialResults=True))])
raises(lambda: ols.search("q", "x"), ols.OlsError, "a partial search reply is refused, not zero hits")
stub(base + [("/search", sr([dict(hit, ontology_name="y")], 1))])
raises(lambda: ols.search("q", "x"), ols.OlsError, "a search hit from another ontology is refused")
stub(base + [("start=0", sr([hit], 3)), ("start=1", sr([], 3, 1))])
raises(lambda: ols.search("q", "x"), ols.OlsError, "an empty search page before numFound is refused")
stub(base + [("/search", sr([dict(hit, is_defining_ontology=None)], 1))])
raises(lambda: ols.search("q", "x"), ols.OlsError, "a hit without is_defining_ontology is refused")

# licences
C = ols.classify_licence
ok(C([("registry url", "https://creativecommons.org/licenses/by/4.0/"),
      ("ontology file", "https://creativecommons.org/publicdomain/zero/1.0/")])[0] == "conflict",
   "two different licences are a conflict")
ok(C([("registry label", "CC-BY-NC-4.0"), ("registry url", "https://creativecommons.org/licenses/by/4.0/")])[0]
   == "conflict", "a non-commercial label beside a CC BY URL is a conflict")
ok(C([("ontology file", "https://example.org/terms?see=https://creativecommons.org/licenses/by/4.0/")])[0]
   == "check-terms", "a CC BY URL in a query string is not a licence")
ok(C([("ontology file", "CC-BY-4.0 AND LicenseRef-Research-Only")])[0] != "open", "a compound expression is not open")
ok(C([("ontology file", "https://creativecommons.org/licenses/by-nc/4.0/")])[0] == "restricted", "CC BY-NC is restricted")
ok(C([("registry label", "CC BY 4.0"), ("registry url", "http://creativecommons.org/licenses/by/4.0/")])[0]
   == "open", "a matching label and URL are open")
ok(C([("ontology file", "https://example.org/terms")])[0] == "check-terms", "an unknown licence is check-terms")
ok(C([])[0] == "unstated", "no licence is unstated")
stub([("/v2/ontologies/", v2(lic=["CC BY"])), ("/ontologies/", v1())])
raises(lambda: ols.ontology("x"), ols.OlsError, "a licence field of the wrong shape is refused")
stub([("/v2/ontologies/", v2(lic={"label": "CC BY-NC 4.0", "url": "https://creativecommons.org/licenses/by/4.0/"})),
      ("/ontologies/", v1())])
ok(ols.ontology("x")["licence_status"] == "conflict", "the registry label is read as well as its URL")
stub([("/v2/ontologies/", v2(lic={"label": "CC BY 4.0", "url": "https://creativecommons.org/licenses/by/4.0/"},
                              **{"http://purl.org/dc/elements/1.1/rights": "Free for non-commercial research use only"})),
      ("/ontologies/", v1())])
ok(ols.ontology("x")["licence_status"] == "conflict", "a restrictive rights statement beside CC BY is a conflict")
stub([("/v2/ontologies/", v2(loaded="u")), ("/ontologies/", v1())])
raises(lambda: ols.ontology("x"), ols.OlsError, "v1 and v2 from different loads are refused")
stub([("/v2/ontologies/", v2(oid="y")), ("/ontologies/", v1())])
raises(lambda: ols.ontology("x"), ols.OlsError, "a different ontology back is refused")

# replacements: exact identity, chains, loops, dead ends
obs = lambda n, by, ont="x": rec(n, ont=ont, obo_id=f"X:{n}", is_obsolete=True, term_replaced_by=by)
Y = "http://example.org/ordo/Orphanet_1"
y_rec = dict(rec(1, ont="y"), iri=Y, short_form="Orphanet_1", obo_id="Orphanet:1")
stub([("iri=http%3A%2F%2Fexample.org", page([y_rec], 0, 1))])
r, why = ols.replacement(ols._term(obs(1, Y), "t"))
ok(why == "replaced" and r["iri"] == Y, "a full non-OBO IRI replacement resolves on its exact IRI")
stub([("iri=http%3A%2F%2Fexample.org", page([dict(y_rec, iri=Y + "0")], 0, 1))])
r, why = ols.replacement(ols._term(obs(1, Y), "t"))
ok(r is None and "no record" in why, "a record with another IRI is not the replacement")
other = dict(y_rec, iri="http://example.org/other/Orphanet_1")
stub([("iri=http%3A%2F%2Fexample.org", page([dict(y_rec, is_defining_ontology=False), other], 0, 2))])
r, why = ols.replacement(ols._term(obs(1, Y), "t"))
ok(r is None and "only imported" in why, "an IRI target never resolves to another IRI with the same short form")
stub([("short_form=Orphanet_1", page([y_rec, dict(other, ontology_name="z", is_defining_ontology=False)], 0, 2))])
raises(lambda: ols.replacement(ols._term(obs(1, "Orphanet_1"), "t")), ols.OlsError, "a short form naming two IRIs is refused")
stub([("short_form=X_2", page([obs(2, "X_3")], 0, 1)), ("short_form=X_3", page([rec(3)], 0, 1))])
r, why = ols.replacement(ols._term(obs(1, "X_2"), "t"))
ok(why == "replaced" and r["iri"].endswith("X_3") and [c["iri"][-3:] for c in r["chain"]] == ["X_2", "X_3"],
   "a chain is followed to its live end")
stub([("short_form=X_2", page([obs(2, "X_1")], 0, 1)), ("short_form=X_1", page([obs(1, "X_2")], 0, 1))])
r, why = ols.replacement(ols._term(obs(1, "X_2"), "t"))
ok(r is None and "loops" in why, "a two-term loop is unresolved")
stub([("short_form=X_1", page([obs(1, "X_1")], 0, 1))])
r, why = ols.replacement(ols._term(obs(1, "X_1"), "t"))
ok(r is None and "loops" in why, "a self-loop is unresolved")
stub([("short_form=X_2", page([obs(2, None)], 0, 1))])
r, why = ols.replacement(ols._term(obs(1, "X_2"), "t"))
ok(r is None and "obsolete" in why, "a chain ending on an obsolete term is unresolved")
stub([("short_form=X_2", empty())])
r, why = ols.replacement(ols._term(obs(1, "X_2"), "t"))
ok(r is None and "no record" in why, "an absent replacement is unresolved, not an error")

# export: every ontology touched is baselined, and a reload anywhere is refused
target = dict(rec(9, ont="y"), obo_id="Y:9", short_form="Y_9", iri="http://purl.obolibrary.org/obo/Y_9")
src = obs(1, "Y_9")
yv = iter(["1", "2"])
stub([("obo_id=X%3A1", page([src], 0, 1)), ("short_form=Y_9", page([target], 0, 1)),
      ("/v2/ontologies/x", v2("x")), ("/v2/ontologies/y", v2("y")),
      ("/ontologies/x", v1()), ("/ontologies/y", lambda: v1(next(yv), "y"))])
with open("guard.tsv", "w") as f:
    f.write("keep\n")
raises(lambda: ols.export_terms(["X:1"], "guard.tsv"), ols.OlsError, "a reload of the replacement's ontology is refused")
ok(open("guard.tsv").read() == "keep\n", "the existing file is untouched")
stub([("obo_id=X%3A1", page([src], 0, 1)), ("short_form=Y_9", page([target], 0, 1)),
      ("/v2/ontologies/x", v2("x")), ("/v2/ontologies/y", v2("y")),
      ("/ontologies/x", v1()), ("/ontologies/y", v1("1", "y"))])
ols.export_terms(["X:1"], "two.tsv")
ok(set(json.load(open("two.tsv.json"))["ontologies"]) == {"x", "y"}, "the sidecar records the replacement's ontology")
stub([("obo_id=X%3A1", page([obs(1, "X_2")], 0, 1)), ("short_form=X_2", empty()),
      ("/v2/ontologies/x", v2("x")), ("/ontologies/x", v1())])
ok(ols.export_terms(["X:1"], "dead.tsv") == 1 and "no record" in open("dead.tsv").read(),
   "an absent replacement is written as unresolved, not an abort")

dead_y = dict(target, is_obsolete=True, term_replaced_by=None)
yv = iter(["1", "2"])
stub([("obo_id=X%3A1", page([src], 0, 1)), ("short_form=Y_9", page([dead_y], 0, 1)),
      ("/v2/ontologies/x", v2("x")), ("/v2/ontologies/y", v2("y")),
      ("/ontologies/x", v1()), ("/ontologies/y", lambda: v1(next(yv), "y"))])
raises(lambda: ols.export_terms(["X:1"], "guard.tsv"), ols.OlsError, "a reload where an unresolved chain ends is refused")

ols._fetch, ols.time.sleep = real_fetch, real_sleep
if fails:
    print(f"{fails} check(s) failed")
    sys.exit(1)
if STUB_ONLY:
    print("stub checks passed; live checks were skipped, so this is not a pass")
    sys.exit(2)
print("all checks passed")
PY
python3 check.py
```

**Expect.** Eighty-six `ok` lines, then `all checks passed`, and exit status 0. It takes
about a minute and a half, almost all of it the live calls.

## Sources

- Ontology Lookup Service: https://www.ebi.ac.uk/ols4, API documentation at
  https://www.ebi.ac.uk/ols4/help
- McLaughlin J et al. OLS4: a new Ontology Lookup Service for a growing interdisciplinary
  knowledge ecosystem. Bioinformatics 2025. PMID:40323307
- Côté R et al. The Ontology Lookup Service: bigger and better. Nucleic Acids Res 2010.
  PMID:20460452
- EMBL-EBI Terms of Use: https://www.ebi.ac.uk/about/terms-of-use
