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

- the **registry** entry, the licence the OBO Foundry or the ontology's submitter declared;
- the **ontology file**, the `dcterms:license` the authors put in the OWL file itself.

From them, `ontology()` gives one of four statuses:

| status | meaning |
|---|---|
| `open` | every stated value is a recognised permissive licence (CC0 1.0, CC BY 3.0 or 4.0, Apache-2.0), and they agree |
| `conflict` | two stated values name different licences — read both before reusing anything |
| `check-terms` | a value points to terms the helper does not recognise (HPO's licence page, for example) — read them |
| `unstated` | OLS holds no licence for the ontology — silence grants nothing; find the owner's terms first |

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
  `term_replaced_by`, which can point into another ontology. Some carry only `consider`, a
  list of candidates with no single replacement.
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
   short JSON body: `{"status": 404, "message": "The requested resource was not found"}`. The
   helper raises `NotFound` only for exactly that body; anything else, including an HTML error
   page, raises `OlsError`. Looking up a CURIE no ontology carries returns HTTP 200 with a total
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
NOT_FOUND = {"The requested resource was not found", "The requested resource was not found."}
RELATIONS = {"parents", "children", "ancestors", "descendants",
             "hierarchicalParents", "hierarchicalChildren",
             "hierarchicalAncestors", "hierarchicalDescendants"}
# Licences recognised as permissive. Anything else is reported as found and marked check-terms.
KNOWN = [
    (r"creativecommons\.org/publicdomain/zero/1\.0|^cc0[- ]1\.0$|^cc0$", "CC0-1.0"),
    (r"creativecommons\.org/licenses/by/4\.0|^cc[- ]by[- ]4\.0$", "CC-BY-4.0"),
    (r"creativecommons\.org/licenses/by/3\.0|^cc[- ]by[- ]3\.0$", "CC-BY-3.0"),
    (r"apache\.org/licenses/license-2\.0|^apache[- ]2\.0$", "Apache-2.0"),
]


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
        if (isinstance(data, dict) and set(data) == {"status", "message"}
                and data["status"] == 404 and data["message"] in NOT_FOUND):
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
        for k in ("url", "label"):
            if isinstance(reg.get(k), str) and reg[k].strip():
                out.append(("registry", reg[k].strip()))
                break
    elif reg is not None:
        raise OlsError("ontology licence field has an unexpected shape")
    dct = v2.get("http://purl.org/dc/terms/license")
    for v in (dct if isinstance(dct, list) else [dct]):
        if isinstance(v, str) and v.strip():
            out.append(("ontology file", v.strip()))
        elif v is not None:
            raise OlsError("dcterms:license has an unexpected shape")
    return out


def classify_licence(values):
    """open | conflict | check-terms | unstated, plus the normalised ids found."""
    if not values:
        return "unstated", []
    ids = []
    for _, v in values:
        hit = next((name for pat, name in KNOWN if re.search(pat, v.lower())), None)
        ids.append(hit)
    if None in ids:
        return "check-terms", ids
    if len(set(ids)) > 1:
        return "conflict", ids
    return "open", ids


def ontology(oid):
    """Ontology record: loaded version, term count and every licence statement."""
    v1 = _get(f"{API}/ontologies/{urllib.parse.quote(oid)}")
    v2 = _get(f"{API}/v2/ontologies/{urllib.parse.quote(oid)}")
    if v1.get("ontologyId") != oid or v2.get("ontologyId") != oid:
        raise OlsError(f"asked for ontology {oid!r}, got {v1.get('ontologyId')!r}/{v2.get('ontologyId')!r}")
    cfg = _need(v1, "config", dict, oid)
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
        "label": rec.get("label"),
        "ontology": rec["ontology_name"],
        "defining": rec["is_defining_ontology"],
        "obsolete": rec["is_obsolete"],
        "replaced_by": rb,
        "consider": list(ann.get("consider", [])) if isinstance(ann, dict) else [],
    }


def _paged(url, field, where):
    """All records of a HAL list. Uses the page size OLS reports; total must be met exactly."""
    out, seen, page, total, size = [], set(), 0, None, None
    while True:
        sep = "&" if "?" in url else "?"
        data = _get(f"{url}{sep}page={page}&size=50")
        info = _need(data, "page", dict, where)
        n, t, s = info.get("number"), info.get("totalElements"), info.get("size")
        if not all(type(x) is int for x in (n, t, s)) or n != page or s < 1:
            raise OlsError(f"{where}: bad page block {info}")
        if total is None:
            total, size = t, s
        elif (t, s) != (total, size):
            raise OlsError(f"{where}: total or page size changed while paging")
        emb = data.get("_embedded", {}) if t else {}
        recs = emb.get(field) if isinstance(emb, dict) else None
        recs = recs if isinstance(recs, list) else []  # a missing list fails as a short page
        for r in recs:
            t_ = _term(r, where)
            key = (t_["ontology"], t_["iri"])
            if key in seen:
                raise OlsError(f"{where}: repeated record {key}")
            seen.add(key)
            out.append(t_)
        if len(out) >= total:
            break
        if not recs or len(recs) != size:
            raise OlsError(f"{where}: short page {page} before the total was reached")
        page += 1
    if len(out) != total:
        raise OlsError(f"{where}: collected {len(out)} of {total}")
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


def as_curie(ref):
    """term_replaced_by comes as a CURIE, a short form (GO_0008150) or an OBO PURL IRI."""
    m = re.fullmatch(r"https?://purl\.obolibrary\.org/obo/([A-Za-z][A-Za-z0-9]*)_([A-Za-z0-9]+)", ref)
    if m:
        return f"{m.group(1)}:{m.group(2)}"
    if re.fullmatch(r"[A-Za-z][A-Za-z0-9]*:[A-Za-z0-9]+", ref):
        return ref
    m = re.fullmatch(r"([A-Za-z][A-Za-z0-9]*)_([A-Za-z0-9]+)", ref)
    if m:
        return f"{m.group(1)}:{m.group(2)}"
    return None


def replacement(t):
    """For an obsolete term: the defining record of its replacement, or None with the reason."""
    if not t["obsolete"]:
        return None, "not obsolete"
    if not t["replaced_by"]:
        return None, "obsolete with no replacement" + (f"; consider {t['consider']}" if t["consider"] else "")
    curie = as_curie(t["replaced_by"])
    if curie is None:
        return None, f"replacement {t['replaced_by']!r} is not a CURIE, short form or OBO IRI"
    rec = defining(curie)
    if rec is None:
        return None, f"replacement {curie} has no defining ontology loaded in OLS"
    return rec, "replaced"


def related(oid, iri, relation):
    """Parents, children, ancestors, descendants (and hierarchical* variants that add part_of)."""
    if relation not in RELATIONS:
        raise ValueError(f"relation must be one of {sorted(RELATIONS)}")
    term(oid, iri)  # the term itself must exist in this ontology, so an empty list means none
    recs = _paged(f"{API}/ontologies/{urllib.parse.quote(oid)}/terms/{iri_path(iri)}/{relation}",
                  "terms", f"{relation} of {iri}")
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
        if not isinstance(hdr, dict) or hdr.get("status") != 0 or not isinstance(resp, dict):
            raise OlsError(f"search {q!r}: bad reply header")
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


def export_terms(curies, path):
    """Write a TSV of defining records with each ontology's version and licence, atomically."""
    rows, onts = [], {}
    for c in curies:
        t = defining(c)
        if t is None:
            raise OlsError(f"{c}: no defining ontology loaded in OLS")
        if t["ontology"] not in onts:
            onts[t["ontology"]] = ontology(t["ontology"])
        rep, why = replacement(t)
        o = onts[t["ontology"]]
        lic = sorted({i or v for i, (_, v) in zip(o["licence_ids"], o["licence_values"])})
        rows.append([c, t["label"] or "", t["iri"], t["ontology"], o["version"] or "",
                     ";".join(lic), o["licence_status"],
                     str(t["obsolete"]).lower(), t["replaced_by"] or "",
                     rep["curie"] if rep else "", why if t["obsolete"] and not rep else ""])
    for oid, o in onts.items():  # refuse to mix releases: the version must not move mid-export
        now = ontology(oid)
        if (now["version"], now["loaded"]) != (o["version"], o["loaded"]):
            raise OlsError(f"{oid} was reloaded during the export; run it again")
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
mondo open ['CC-BY-4.0', 'CC-BY-4.0'] | version 2026-12-01
uberon open ['CC-BY-3.0', 'CC-BY-3.0'] | version http://purl.obolibrary.org/obo/uberon/releases/2026-11-05/uberon.owl
efo open ['Apache-2.0'] | version 3.96.0
hp check-terms [None, None] | version 2026-12-09
snomed unstated [] | version http://snomed.info/sct/900000000000207008/version/20251017
```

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

The EFO term is replaced by a term in another ontology, NCBITaxon. A `consider` list is a set
of candidates for a person to choose from, so the helper does not pick one.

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

`related()` first confirms the term exists in that ontology, so an empty list means a leaf,
not a typo. The 98 descendants arrive in two pages of 50. Search results are ranked text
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
licence statements. If an ontology is reloaded during the export, it refuses rather than mix
two releases in one file.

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
HP:0030761	obsolete Renal glomerular fibrosis	http://purl.obolibrary.org/obo/HP_0030761	hp	2026-12-09	https://hpo.jax.org/app/license	check-terms	true	HP:0000096	HP:0000096	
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
missing term are `NotFound`, while a single-encoded IRI, HTML, odd 404 bodies, wrong records,
short or repeated pages, changing totals, two defining ontologies and a reload during export
all raise `OlsError`; the export's sidecar hash matches the file.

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
NOT_FOUND = {"The requested resource was not found", "The requested resource was not found."}
RELATIONS = {"parents", "children", "ancestors", "descendants",
             "hierarchicalParents", "hierarchicalChildren",
             "hierarchicalAncestors", "hierarchicalDescendants"}
# Licences recognised as permissive. Anything else is reported as found and marked check-terms.
KNOWN = [
    (r"creativecommons\.org/publicdomain/zero/1\.0|^cc0[- ]1\.0$|^cc0$", "CC0-1.0"),
    (r"creativecommons\.org/licenses/by/4\.0|^cc[- ]by[- ]4\.0$", "CC-BY-4.0"),
    (r"creativecommons\.org/licenses/by/3\.0|^cc[- ]by[- ]3\.0$", "CC-BY-3.0"),
    (r"apache\.org/licenses/license-2\.0|^apache[- ]2\.0$", "Apache-2.0"),
]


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
        if (isinstance(data, dict) and set(data) == {"status", "message"}
                and data["status"] == 404 and data["message"] in NOT_FOUND):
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
        for k in ("url", "label"):
            if isinstance(reg.get(k), str) and reg[k].strip():
                out.append(("registry", reg[k].strip()))
                break
    elif reg is not None:
        raise OlsError("ontology licence field has an unexpected shape")
    dct = v2.get("http://purl.org/dc/terms/license")
    for v in (dct if isinstance(dct, list) else [dct]):
        if isinstance(v, str) and v.strip():
            out.append(("ontology file", v.strip()))
        elif v is not None:
            raise OlsError("dcterms:license has an unexpected shape")
    return out


def classify_licence(values):
    """open | conflict | check-terms | unstated, plus the normalised ids found."""
    if not values:
        return "unstated", []
    ids = []
    for _, v in values:
        hit = next((name for pat, name in KNOWN if re.search(pat, v.lower())), None)
        ids.append(hit)
    if None in ids:
        return "check-terms", ids
    if len(set(ids)) > 1:
        return "conflict", ids
    return "open", ids


def ontology(oid):
    """Ontology record: loaded version, term count and every licence statement."""
    v1 = _get(f"{API}/ontologies/{urllib.parse.quote(oid)}")
    v2 = _get(f"{API}/v2/ontologies/{urllib.parse.quote(oid)}")
    if v1.get("ontologyId") != oid or v2.get("ontologyId") != oid:
        raise OlsError(f"asked for ontology {oid!r}, got {v1.get('ontologyId')!r}/{v2.get('ontologyId')!r}")
    cfg = _need(v1, "config", dict, oid)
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
        "label": rec.get("label"),
        "ontology": rec["ontology_name"],
        "defining": rec["is_defining_ontology"],
        "obsolete": rec["is_obsolete"],
        "replaced_by": rb,
        "consider": list(ann.get("consider", [])) if isinstance(ann, dict) else [],
    }


def _paged(url, field, where):
    """All records of a HAL list. Uses the page size OLS reports; total must be met exactly."""
    out, seen, page, total, size = [], set(), 0, None, None
    while True:
        sep = "&" if "?" in url else "?"
        data = _get(f"{url}{sep}page={page}&size=50")
        info = _need(data, "page", dict, where)
        n, t, s = info.get("number"), info.get("totalElements"), info.get("size")
        if not all(type(x) is int for x in (n, t, s)) or n != page or s < 1:
            raise OlsError(f"{where}: bad page block {info}")
        if total is None:
            total, size = t, s
        elif (t, s) != (total, size):
            raise OlsError(f"{where}: total or page size changed while paging")
        emb = data.get("_embedded", {}) if t else {}
        recs = emb.get(field) if isinstance(emb, dict) else None
        recs = recs if isinstance(recs, list) else []  # a missing list fails as a short page
        for r in recs:
            t_ = _term(r, where)
            key = (t_["ontology"], t_["iri"])
            if key in seen:
                raise OlsError(f"{where}: repeated record {key}")
            seen.add(key)
            out.append(t_)
        if len(out) >= total:
            break
        if not recs or len(recs) != size:
            raise OlsError(f"{where}: short page {page} before the total was reached")
        page += 1
    if len(out) != total:
        raise OlsError(f"{where}: collected {len(out)} of {total}")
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


def as_curie(ref):
    """term_replaced_by comes as a CURIE, a short form (GO_0008150) or an OBO PURL IRI."""
    m = re.fullmatch(r"https?://purl\.obolibrary\.org/obo/([A-Za-z][A-Za-z0-9]*)_([A-Za-z0-9]+)", ref)
    if m:
        return f"{m.group(1)}:{m.group(2)}"
    if re.fullmatch(r"[A-Za-z][A-Za-z0-9]*:[A-Za-z0-9]+", ref):
        return ref
    m = re.fullmatch(r"([A-Za-z][A-Za-z0-9]*)_([A-Za-z0-9]+)", ref)
    if m:
        return f"{m.group(1)}:{m.group(2)}"
    return None


def replacement(t):
    """For an obsolete term: the defining record of its replacement, or None with the reason."""
    if not t["obsolete"]:
        return None, "not obsolete"
    if not t["replaced_by"]:
        return None, "obsolete with no replacement" + (f"; consider {t['consider']}" if t["consider"] else "")
    curie = as_curie(t["replaced_by"])
    if curie is None:
        return None, f"replacement {t['replaced_by']!r} is not a CURIE, short form or OBO IRI"
    rec = defining(curie)
    if rec is None:
        return None, f"replacement {curie} has no defining ontology loaded in OLS"
    return rec, "replaced"


def related(oid, iri, relation):
    """Parents, children, ancestors, descendants (and hierarchical* variants that add part_of)."""
    if relation not in RELATIONS:
        raise ValueError(f"relation must be one of {sorted(RELATIONS)}")
    term(oid, iri)  # the term itself must exist in this ontology, so an empty list means none
    recs = _paged(f"{API}/ontologies/{urllib.parse.quote(oid)}/terms/{iri_path(iri)}/{relation}",
                  "terms", f"{relation} of {iri}")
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
        if not isinstance(hdr, dict) or hdr.get("status") != 0 or not isinstance(resp, dict):
            raise OlsError(f"search {q!r}: bad reply header")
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


def export_terms(curies, path):
    """Write a TSV of defining records with each ontology's version and licence, atomically."""
    rows, onts = [], {}
    for c in curies:
        t = defining(c)
        if t is None:
            raise OlsError(f"{c}: no defining ontology loaded in OLS")
        if t["ontology"] not in onts:
            onts[t["ontology"]] = ontology(t["ontology"])
        rep, why = replacement(t)
        o = onts[t["ontology"]]
        lic = sorted({i or v for i, (_, v) in zip(o["licence_ids"], o["licence_values"])})
        rows.append([c, t["label"] or "", t["iri"], t["ontology"], o["version"] or "",
                     ";".join(lic), o["licence_status"],
                     str(t["obsolete"]).lower(), t["replaced_by"] or "",
                     rep["curie"] if rep else "", why if t["obsolete"] and not rep else ""])
    for oid, o in onts.items():  # refuse to mix releases: the version must not move mid-export
        now = ontology(oid)
        if (now["version"], now["loaded"]) != (o["version"], o["loaded"]):
            raise OlsError(f"{oid} was reloaded during the export; run it again")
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

def raises(fn, kind, what, not_kind=None):
    try:
        fn()
    except Exception as e:
        good = isinstance(e, kind) and not (not_kind and isinstance(e, not_kind))
        ok(good, f"{what} -> {type(e).__name__}")
        return
    ok(False, f"{what} -> no error")

if os.environ.get("OLS_STUB_ONLY") != "1":
    # ---- live: licences are per ontology, never one blanket licence ----
    lic = {o: ols.ontology(o) for o in ["mondo", "uberon", "efo", "hp", "snomed"]}
    ok(lic["mondo"]["licence_status"] == "open" and set(lic["mondo"]["licence_ids"]) == {"CC-BY-4.0"}, "MONDO is CC BY 4.0")
    ok(set(lic["uberon"]["licence_ids"]) == {"CC-BY-3.0"}, "UBERON is CC BY 3.0")
    ok(lic["efo"]["licence_ids"] == ["Apache-2.0"], "EFO states Apache-2.0 in its file only")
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
        ok(t["obsolete"] and r is not None and r["curie"] == new and r["label"] == label, f"{old} -> {new} {label}")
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
    raises(lambda: ols._get(f"{ols.API}/ontologies/mondo/terms/{single}"), ols.OlsError, "single-encoded IRI fails", ols.NotFound)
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
def stub(routes):
    def f(url):
        for key, reply in routes:
            if key in url:
                return reply() if callable(reply) else reply
        raise AssertionError(f"unrouted {url}")
    ols._fetch = f
def jb(x):
    return json.dumps(x).encode()
def rec(iri="http://purl.obolibrary.org/obo/X_1", ont="x", **kw):
    r = {"iri": iri, "ontology_name": ont, "short_form": iri.rsplit("/", 1)[1], "obo_id": "X:1",
         "label": "x", "is_defining_ontology": True, "is_obsolete": False, "term_replaced_by": None}
    r.update(kw)
    return r
def page(recs, n=0, total=None, size=2):
    return 200, J, jb({"page": {"number": n, "size": size, "totalElements": len(recs) if total is None else total},
                       "_embedded": {"terms": recs}})
X = "http://purl.obolibrary.org/obo/X_1"

stub([("terms/", (400, "text/html", b"<html>Bad Request</html>"))])
raises(lambda: ols.term("x", X), ols.OlsError, "HTML 400 is a failure", ols.NotFound)
stub([("terms/", (404, J, jb({"status": 404, "message": "The requested resource was not found", "error": "x"})))])
raises(lambda: ols.term("x", X), ols.OlsError, "404 with an extra field is not NotFound", ols.NotFound)
stub([("terms/", (404, J, jb({"status": 404, "message": "Upstream index unavailable"})))])
raises(lambda: ols.term("x", X), ols.OlsError, "404 with another message is not NotFound", ols.NotFound)
stub([("terms/", (404, J, jb({"status": 404, "message": "The requested resource was not found"})))])
raises(lambda: ols.term("x", X), ols.NotFound, "documented 404 is NotFound")
stub([("terms/", (200, "text/html", jb(rec())))])
raises(lambda: ols.term("x", X), ols.OlsError, "JSON served as text/html is refused")
stub([("terms/", (200, J, b"\xef\xbb\xbf" + b"not json"))])
raises(lambda: ols.term("x", X), ols.OlsError, "BOM plus garbage is a failure", ols.NotFound)
stub([("terms/", (503, J, jb({})))])
raises(lambda: ols.term("x", X), ols.OlsError, "repeated 503 is a failure", ols.NotFound)
stub([("terms/", (200, J, jb(rec(iri="http://purl.obolibrary.org/obo/X_2"))))])
raises(lambda: ols.term("x", X), ols.OlsError, "a different term back is refused")
stub([("terms/", (200, J, jb(rec(ont="y"))))])
raises(lambda: ols.term("x", X), ols.OlsError, "a term from another ontology is refused")
r = rec(); del r["is_obsolete"]
stub([("terms/", (200, J, jb(r)))])
raises(lambda: ols.term("x", X), ols.OlsError, "missing is_obsolete is refused")
stub([("terms/", (200, J, jb(rec(is_defining_ontology="true"))))])
raises(lambda: ols.term("x", X), ols.OlsError, "a string where a boolean belongs is refused")

# paging
a, b, c = (rec(iri=f"http://purl.obolibrary.org/obo/X_{i}") for i in (1, 2, 3))
stub([("page=0", page([a, b], 0, 3)), ("page=1", page([], 1, 3))])
raises(lambda: ols.lookup("X:1"), ols.OlsError, "a short page before the total is refused")
d_, e_ = (rec(iri=f"http://purl.obolibrary.org/obo/X_{i}") for i in (4, 5))
stub([("page=0", page([a, b], 0, 5)), ("page=1", page([c], 1, 5)), ("page=2", page([d_, e_], 2, 5))])
raises(lambda: ols.lookup("X:1"), ols.OlsError, "a short page in the middle is refused")
stub([("page=0", page([a, b], 0, 4)), ("page=1", page([b, c], 1, 4))])
raises(lambda: ols.lookup("X:1"), ols.OlsError, "a repeated record across pages is refused")
stub([("page=0", page([a, b], 0, 3)), ("page=1", page([c], 0, 3))])
raises(lambda: ols.lookup("X:1"), ols.OlsError, "a page that reports the wrong number is refused")
stub([("page=0", page([a, b], 0, 3)), ("page=1", page([c], 1, 5))])
raises(lambda: ols.lookup("X:1"), ols.OlsError, "a total that changes mid-run is refused")
stub([("page=0", page([a, b], 0, 3)), ("page=1", page([dict(c, obo_id="X:3")], 1, 3))])
raises(lambda: ols.lookup("X:1"), ols.OlsError, "a record for another CURIE is refused")
stub([("page=0", page([a, b], 0, 3)), ("page=1", page([c], 1, 3))])
ok(len(ols.lookup("X:1")) == 3, "a complete two-page list is accepted")
two = [rec(obo_id="X:1"), rec(iri="http://purl.obolibrary.org/obo/X_1", ont="y", obo_id="X:1")]
stub([("page=0", page(two, 0, 2))])
raises(lambda: ols.defining("X:1"), ols.OlsError, "two defining ontologies are refused")
stub([("page=0", (200, J, jb({"page": {"number": 0, "size": 50, "totalElements": 0}})))])
raises(lambda: ols.lookup("X:1"), ols.NotFound, "a CURIE no ontology carries is NotFound")
stub([("page=0", (200, J, jb({"page": {"number": 0, "size": 50, "totalElements": 1}})))])
raises(lambda: ols.lookup("X:1"), ols.OlsError, "a total of 1 with no records is a failure", ols.NotFound)
one = [rec(obo_id="X:1"), rec(iri="http://purl.obolibrary.org/obo/X_1", ont="y", obo_id="X:1", is_defining_ontology=False)]
stub([("page=0", page(one, 0, 2))])
ok(ols.defining("X:1")["ontology"] == "x", "defining() picks the defining record")

# hierarchy
stub([("/children", page([rec(iri="http://purl.obolibrary.org/obo/X_2", ont="y")], 0, 1)),
      ("terms/", (200, J, jb(rec())))])
raises(lambda: ols.related("x", X, "children"), ols.OlsError, "a child from another ontology is refused")
stub([("/children", (200, J, jb({"page": {"number": 0, "size": 50, "totalElements": 0}}))),
      ("terms/", (404, J, jb({"status": 404, "message": "The requested resource was not found"})))])
raises(lambda: ols.related("x", X, "children"), ols.NotFound, "children of a missing term is NotFound, not empty")
stub([("/children", (200, J, jb({"page": {"number": 0, "size": 50, "totalElements": 0}}))),
      ("terms/", (200, J, jb(rec())))])
ok(ols.related("x", X, "children") == [], "a leaf term has no children")

# search
v1 = (200, J, jb({"ontologyId": "x", "config": {"title": "X"}, "loaded": "t", "status": "LOADED",
                  "numberOfTerms": 1, "version": "1"}))
v2 = (200, J, jb({"ontologyId": "x", "license": None}))
def sr(docs, n, start=0, status=0):
    return 200, J, jb({"responseHeader": {"status": status}, "response": {"numFound": n, "start": start, "docs": docs}})
hit = {"iri": X, "short_form": "X_1", "ontology_name": "x", "is_defining_ontology": True, "obo_id": "X:1"}
stub([("/v2/ontologies/", v2), ("/ontologies/", v1), ("/search", sr([hit], 1, status=1))])
raises(lambda: ols.search("q", "x"), ols.OlsError, "a search reply with a bad status is refused")
stub([("/v2/ontologies/", v2), ("/ontologies/", v1), ("/search", sr([dict(hit, ontology_name="y")], 1))])
raises(lambda: ols.search("q", "x"), ols.OlsError, "a search hit from another ontology is refused")
stub([("/v2/ontologies/", v2), ("/ontologies/", v1), ("start=0", sr([hit], 3)), ("start=1", sr([], 3, 1))])
raises(lambda: ols.search("q", "x"), ols.OlsError, "an empty search page before numFound is refused")
stub([("/v2/ontologies/", v2), ("/ontologies/", v1), ("/search", sr([dict(hit, is_defining_ontology=None)], 1))])
raises(lambda: ols.search("q", "x"), ols.OlsError, "a hit without is_defining_ontology is refused")

# licences and ontology records
ok(ols.classify_licence([("registry", "https://creativecommons.org/licenses/by/4.0/"),
                         ("ontology file", "https://creativecommons.org/publicdomain/zero/1.0/")])[0] == "conflict",
   "two different licences are a conflict")
ok(ols.classify_licence([("registry", "https://example.org/terms")])[0] == "check-terms", "an unknown licence is check-terms")
ok(ols.classify_licence([])[0] == "unstated", "no licence is unstated")
stub([("/v2/ontologies/", (200, J, jb({"ontologyId": "x", "license": ["CC BY"]}))), ("/ontologies/", v1)])
raises(lambda: ols.ontology("x"), ols.OlsError, "a licence field of the wrong shape is refused")
stub([("/v2/ontologies/", (200, J, jb({"ontologyId": "y", "license": None}))), ("/ontologies/", v1)])
raises(lambda: ols.ontology("x"), ols.OlsError, "a different ontology back is refused")

# replacements come in three spellings
ok([ols.as_curie(x) for x in ["GO_0008150", "HP:0000096", "http://purl.obolibrary.org/obo/NCBITaxon_3702"]]
   == ["GO:0008150", "HP:0000096", "NCBITaxon:3702"], "replacement spellings normalise to CURIEs")

# export refuses a reload mid-run and leaves the existing file alone
with open("guard.tsv", "w") as f:
    f.write("keep\n")
versions = iter(["1", "2"])
def v1_moving():
    return 200, J, jb({"ontologyId": "x", "config": {"title": "X"}, "loaded": "t", "status": "LOADED",
                       "numberOfTerms": 1, "version": next(versions)})
stub([("page=0", page([rec()], 0, 1)), ("/v2/ontologies/", v2), ("/ontologies/", v1_moving)])
raises(lambda: ols.export_terms(["X:1"], "guard.tsv"), ols.OlsError, "a reload during the export is refused")
ok(open("guard.tsv").read() == "keep\n", "the existing file is untouched")

ols._fetch, ols.time.sleep = real_fetch, real_sleep
print("all checks passed" if fails == 0 else f"{fails} check(s) failed")
sys.exit(1 if fails else 0)
PY
python3 check.py
```

**Expect.** Fifty-seven `ok` lines, then `all checks passed`, and exit status 0. It takes
about a minute and a half, almost all of it the live calls.

## Sources

- Ontology Lookup Service: https://www.ebi.ac.uk/ols4, API documentation at
  https://www.ebi.ac.uk/ols4/help
- McLaughlin J et al. OLS4: a new Ontology Lookup Service for a growing interdisciplinary
  knowledge ecosystem. Bioinformatics 2025. PMID:40323307
- Côté R et al. The Ontology Lookup Service: bigger and better. Nucleic Acids Res 2010.
  PMID:20460452
- EMBL-EBI Terms of Use: https://www.ebi.ac.uk/about/terms-of-use
