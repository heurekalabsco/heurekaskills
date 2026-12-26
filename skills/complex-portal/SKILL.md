---
name: complex-portal
description: Find curated macromolecular complexes in Complex Portal (CC0) — which complexes contain a protein, which subunits they hold and in how many copies, and what disease the assembly is tied to. Keeps ML-predicted complexes apart from curated ones, matches mature-chain accessions, and never reads an HTTP error as an empty result.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, protein-interaction, ppi, uniprot]
covers: [complex portal, complexportal, macromolecular complex, protein complex, stable complex, assembly, subunit, stoichiometry, copy number, heterotetramer, heteropentamer, kinetochore, ndc80, haemoglobin, hemoglobin, nicotinic acetylcholine receptor, ribosome, proteasome, spliceosome, cpx accession, humap, predicted complex, machine learning prediction, complextab, psi-mi, uniprot accession, chebi, gene ontology cellular component, human, yeast]
papers: [PMID:39558156, PMID:34718729]
access: [open]
datasets: ["https://www.ebi.ac.uk/intact/complex-ws/complex/CPX-2158", "https://www.ebi.ac.uk/intact/complex-ws/find?proteinAcs=P17787", "https://www.ebi.ac.uk/intact/complex-ws/find?proteinAcs=Q15554,P54274,Q96AP0,Q9BSI4", "https://www.ebi.ac.uk/intact/complex-ws/search/ndc80?first=0&number=25", "https://ftp.ebi.ac.uk/pub/databases/intact/complex/2026-11-20/complextab/9606.tsv", "https://ftp.ebi.ac.uk/pub/databases/intact/complex/2026-11-20/complextab/9606_predicted.tsv", "https://ftp.ebi.ac.uk/pub/databases/intact/complex/2026-11-20/SHA256SUMS", "https://ftp.ebi.ac.uk/pub/databases/intact/complex/current/release-metadata.json"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-19
  against: Complex Portal release 2026-11-20 pinned by date (baseline 2026-10-17, exports generated 2026-11-23), read over the complex-ws web service and the ComplexTab FTP tree with every table checked against the published SHA-256 manifest / Python 3.14 standard library only / macOS arm64, no key
  executed: 10
  unverified: 0
---

# Complex Portal — curated assemblies and their stoichiometry

Complex Portal is EMBL-EBI's reference catalogue of **stable macromolecular complexes**: which
molecules assemble into one machine, how many copies of each, what the assembly is called, and
which diseases it is annotated against. Each complex has a stable `CPX-` accession and is
curated as an *assembly*, not as a list of pairwise contacts.

That is what separates it from the interaction databases. IntAct (the `intact` skill) answers
*did these two molecules interact in an experiment*, one evidence row per publication; STRING
(the `string` skill) scores functional association; `signor` carries signed causal relations.
None of them tells you that adult haemoglobin is two α chains, two β chains and four haem
groups; Complex Portal does, and subunit copy number is the field it has that they do not.
Use `intact` for evidence about a pair, and this skill when the question is *what is the
machine, and what is in it*.

Two populations live in the same catalogue and must never be merged. Curated complexes are
assembled by a curator from experimental and literature evidence. **ML-predicted complexes** —
from hu.MAP and MuSIC for human, YeastMAP for yeast — are machine predictions, they carry no
stoichiometry at all, and they get retracted between releases. Every route below says which you
are holding.

**Nothing to obtain.** No key, no account, no registration, no click-through. The licence is
set out in the resource's own About page under *License and Privacy*, whose text is served as
Markdown from the project's documentation repository:

> The terms of the Creative Commons Public Domain (CC0) License, meaning you are free to use,
> reproduce and adapt our data, apply to all Complex Portal data, e.g. PSI-MI XML, MI-JSON and
> ComplexTab files, as well as data directly accessed via web pages/services.
>
> The terms of the Apache License, Version 2.0 apply to all software relating to the
> functionality of Complex Portal, derived websites and webservices, the Curator Tool, SQL and
> Graph Database data dumps, and Art and Branding Materials.

— [`about/license_privacy.md`](https://raw.githubusercontent.com/Complex-Portal/complex-portal-documentation/master/about/license_privacy.md),
read 2026-12-19 (1,295 bytes, HTTP 200, `text/plain`). So the data is **CC0** and the software
is **Apache-2.0**, and the grant names by name the two surfaces this page uses — the ComplexTab
files and the web services. The 2025 database paper states the same thing
([PMID 39558156](https://europepmc.org/article/MED/39558156), data-availability section:
"The Complex Portal is an open source (Apache 2.0), open data (CC0) project"). Attribution is
not required by CC0, but cite the paper anyway.

**The terms do not vary by record.** The grant above is unqualified and covers the predicted
complexes alongside the curated ones. What varies per record is the *evidence*, not the
licence, and the section on telling them apart is below. (hu.MAP's own site publishes no
separate licence statement that this page could find; nothing on the Complex Portal side
carves its records out of the CC0 grant.)

Two base URLs, and the first one is the trap:

```
https://www.ebi.ac.uk/intact/complex-ws              # the service lives under the IntAct path
https://ftp.ebi.ac.uk/pub/databases/intact/complex/2026-11-20
```

There is no `complexportal-ws`. The FTP path names a **dated release** rather than `current/`,
for the reason set out under *Get the files*: `current/` moves, and a manifest and a data file
fetched from it minutes apart can belong to different releases. Everything below uses the Python
standard library.

## Never scrape the website

`https://www.ebi.ac.uk/complexportal/about` and every path under it answer **HTTP 200 with an
83,866-byte HTML shell that contains none of the content** — it is an Angular single-page app
that assembles each page in the browser. A text extractor pointed at it returns nothing, and a
status-only probe passes forever. The licence quoted above had to be read out of the
documentation repository the app fetches at runtime, not off the rendered page.

Use `complex-ws` or the FTP tree. Both return real bodies with honest content types.

## Read it so an error cannot look like an absence

This is the first thing to get right. A protein being in no complex and a request having
failed look identical unless the reader refuses to confuse them, and Complex Portal offers
several ways to confuse them: a 404 body is HTML, the service root answers 200 with an HTML
help page, `ftp.ebi.ac.uk` truncates long reads, and a query for a nonexistent protein answers
200 with zero rows.

```python
import csv, hashlib, http.client, io, json, re, time, urllib.error, urllib.parse, urllib.request

RELEASE = "2026-11-20"                   # pin it; `current` moves under you
# Constants of the pinned release, measured 2026-12-19. A pinned release cannot move, so
# these are fixed facts about it, and each one closes a way of certifying a subset.
MANIFEST_SHA256 = "867b3253eb2236d8d22d23bbb0cf20a7103e6f47464ac859aa7347151cd6bbbe"
MANIFEST_ENTRIES = 42303
MANIFEST_TABLES = 30
RELEASED_COMPLEXES = 21162
ABSENT_FROM_TABLES = {"CPX-26556"}       # the one released complex no table holds
WS = "https://www.ebi.ac.uk/intact/complex-ws"
FTP = f"https://ftp.ebi.ac.uk/pub/databases/intact/complex/{RELEASE}"

def origin_of(url):
    """(scheme, host, port), case-folded, with the default port made explicit."""
    u = urllib.parse.urlsplit(url)
    scheme = u.scheme.lower()
    default = {"http": 80, "https": 443}.get(scheme)
    # `u.port or default` is the bug this replaced: port 0 is falsy, so an explicit
    # `:0` read as the default port and a redirect to it passed as same-origin.
    return scheme, (u.hostname or "").lower(), u.port if u.port is not None else default

class SameOriginRedirects(urllib.request.HTTPRedirectHandler):
    """Refuse a redirect off the requested origin, at the hop, before any body is read."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        want = getattr(req, "pinned_origin", None) or origin_of(req.full_url)
        if origin_of(newurl) != want:
            raise urllib.error.HTTPError(
                req.full_url, code, f"redirect to another origin: {newurl}", headers, fp)
        nxt = super().redirect_request(req, fp, code, msg, headers, newurl)
        if nxt is not None:
            nxt.pinned_origin = want          # every later hop is judged against the first
        return nxt

OPENER = urllib.request.build_opener(SameOriginRedirects)

def fetch(url, want, timeout=300, attempts=5):
    """Return the whole body, or raise. A short read is retried, never returned."""
    for i in range(attempts):
        try:
            with OPENER.open(url, timeout=timeout) as r:
                served, ctype = r.geturl(), r.headers.get("Content-Type", "")
                declared, body = r.headers.get("Content-Length"), r.read()
            if origin_of(served) != origin_of(url):
                raise RuntimeError(f"{url}: served by {served} — refusing another origin")
            if declared is not None and len(body) != int(declared):
                raise http.client.IncompleteRead(body, int(declared) - len(body))
            break
        except urllib.error.HTTPError:
            raise                            # 404/429/500/503 are never an empty result
        except (urllib.error.URLError, http.client.HTTPException,
                ConnectionError, TimeoutError) as e:
            if i == attempts - 1:
                raise RuntimeError(f"{url}: {type(e).__name__} after {attempts} attempts") from e
            time.sleep(2 * (i + 1))
    if want not in ctype.lower():
        raise RuntimeError(f"{url}: expected {want}, got {ctype!r} ({len(body)} bytes)")
    if not body.strip():
        raise RuntimeError(f"{url}: empty body")
    return body

def get_json(url):
    body = fetch(url, "json")
    try:
        doc = json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as e:
        raise RuntimeError(f"{url}: {len(body)} bytes that are not JSON — {e}") from e
    if doc is None:
        raise RuntimeError(f"{url}: body decoded to null")
    return doc

def complex_record(cpx):
    """One complex by CPX accession. Case-sensitive, and the record must be the one asked for."""
    doc = get_json(f"{WS}/complex/{urllib.parse.quote(cpx)}")
    if not isinstance(doc, dict):
        raise RuntimeError(f"{cpx}: server returned a {type(doc).__name__}, not a record")
    if doc.get("complexAc") != cpx:
        raise RuntimeError(f"{cpx}: server returned {doc.get('complexAc')!r}")
    if not doc.get("participants"):
        raise RuntimeError(f"{cpx}: no participants — every complex in the catalogue has at least one")
    return doc

print(complex_record("CPX-2158")["name"])
for bad, why in [("cpx-2158", "wrong case"), ("CPX-99999999", "no such complex"),
                 ("EBI-9008420", "the internal ac, not the CPX accession")]:
    try:
        complex_record(bad)
        print(f"  {bad:<14} {why:<40} returned a record")
    except urllib.error.HTTPError as e:
        print(f"  {bad:<14} {why:<40} HTTP {e.code}")
```

All three failed with `HTTP 404` on 2026-12-19, and the 404 body is 77 bytes of HTML — so a
reader that parses the body without checking the status gets a parse error, and one that
catches the parse error and returns an empty list has invented an absence.

Five properties of `fetch` and `complex_record` matter, and each was mutation-tested in the
blocks further down:

- **The content type is checked, not just the status.** A 200 carrying `text/html` is a
  failure, because the service root and every website path answer exactly that.
- **A redirect off the origin is refused at the hop, before its body is read.** `urlopen`
  follows a `302` wherever it points, and a valid-looking JSON page from another host reads as an
  answer: a redirect to a second local server returned `{"totalNumberOfResults": 0}` and a pager
  without this guard reported zero complexes. Three details make the difference between a guard
  and the look of one. Checking only the **final** URL lets a chain that leaves the origin and
  comes back pass, and reads the foreign reply before complaining, so the check belongs in a
  `HTTPRedirectHandler` where each hop is judged against the first. Comparing **raw network
  locations** rejects honest requests — `WWW.EBI.AC.UK` and an explicit `:443` are the same origin
  as `www.ebi.ac.uk`, so case-fold the scheme and host and make the default port explicit. And a
  same-origin redirect must still be followed, or the guard is just an outage.
- **`Content-Length` is compared against what arrived — a backstop, not the main guard.** Be
  clear about what this does and does not catch. `ftp.ebi.ac.uk` cut a read of `9606.tsv` at
  4,271,724 of 5,362,905 bytes during this verification, and `complex-ws` cut a chunked page at
  359,785 bytes. In both cases `http.client` raised `IncompleteRead` inside `r.read()` **before**
  this comparison ran, so the comparison is a second line that `urllib` usually pre-empts. It
  catches nothing at all when the transfer is chunked, because there is no declared length. **The
  truncation it cannot catch is a body that ends on a complete record**, and for the ComplexTab
  tables the guard that does catch that is the published SHA-256 digest — see *Which complexes
  hold my protein* below, where the reader refuses to parse a table without one.
- **Transport failures retry; HTTP status failures do not.** `http.client.HTTPException` is in
  the retry set precisely because of that chunked truncation; `HTTPError` is re-raised at once,
  because a 429 or a 503 is an answer about the request and hammering it five times is the wrong
  response to both.
- **The returned record is checked against what was asked for.** The service has no reason to
  answer with a different complex, and when it does, nothing else in the pipeline will notice.

Every participant object the web service returns spells the key **`stochiometry`**, without the
`i` in `stoi`. So `p.get("stoichiometry")` — the correct spelling — returns `None` for every
participant of every complex, which is indistinguishable from a complex whose stoichiometry was
never curated, and roughly a quarter of curated human complexes genuinely have none. Read the
key the service sends, and let a missing key raise rather than resolve to `None`:

```python
def stoichiometry(p):
    """(min, max) copies, or None when it was never curated. Note the key's spelling."""
    if "stochiometry" not in p:
        raise KeyError("participant carries no 'stochiometry' key — the spelling may have been fixed")
    raw = p["stochiometry"]
    if raw is None:
        return None
    return int(raw.split("minValue:")[1].split(",")[0]), int(raw.split("maxValue:")[1])

hba = complex_record("CPX-2158")
print(hba["name"], "|", hba["systematicName"], "|", hba["species"],
      "| predicted:", hba["predictedComplex"])
for p in hba["participants"]:
    print(f"  {p['identifier']:<12} {p['name']:<8} {p['interactorType']:<14}"
          f" {stoichiometry(p)}  bioRole={p['bioRole']}")
print("assembly:", hba["complexAssemblies"])
print("evidence:", hba["evidenceType"])
print("diseases:", len(hba["diseases"]), "| first:", hba["diseases"][0][:60])
```

On release 2026-11-20 that printed haemoglobin HbA as `2xHBA1:2xHBB`, a `Heterotetramer`, with
`P69905` ×2, `P68871` ×2 and `CHEBI:30413` (haem) ×4, evidence `ECO:0000353` (physical
interaction evidence, `confidenceScore` 5), and five disease annotations beginning with Heinz
body anaemia.

**`systematicName` is not a substitute for the participant list.** It reads `2xHBA1:2xHBB` and
omits the four haem groups entirely — it carries protein subunits only. Where a complex has no
curated stoichiometry at all, it carries no multipliers either, and that is silent: `CPX-900`
(SAGA, KAT2A variant) has a 20-gene systematic name and 21 participants with `stochiometry`
null on every one of them.

Disease annotation comes back as `diseases`, a list of free-text strings with the ontology term
in brackets — `"Sickle cell anemia [MONDO:0011382]: a chronic hemolytic …"`. Parse
the identifier out of the brackets rather than matching the prose. In the human curated table
723 of 2,533 rows carry a disease annotation (column 14) and none of the predicted rows do.
`crossReferences` carries the rest: `CPX-2158` has 29 of them — 8 Gene Ontology terms (the
`gene-ontology` skill), 5 EFO entries carrying MONDO disease identifiers, 4 Reactome pathways
(`reactome`), 3 PubMed references, 3 wwPDB structures, and one each from IntAct, ChEMBL, SIGNOR
(`signor`), QSproteome, the Evidence Ontology and Complex Portal itself. **Its
`database` values are the PSI-MI display names, not the prefixes you would guess** — the GO
entries are filed under `"gene ontology"`, so `[x for x in xrefs if x["database"] == "go"]`
returns an empty list for a complex with eight GO terms. Collect the distinct values you
actually get before filtering on any of them.

## Which complexes hold my protein? Three routes, three answers

This is the question the resource exists for, and the three ways to ask it do not return the
same set. Measured on release 2026-11-20, for `P04637` (TP53):

| route | result | what it actually asks |
|---|---|---|
| `GET find?proteinAcs=P04637` | 3 complexes | complexes whose **curated** composition contains this UniProt accession |
| `GET search/P04637` | 20 complexes, **11** of which list it as a participant | a Solr free-text query over the whole indexed document |
| `9606.tsv` + `9606_predicted.tsv` | 3 curated + 8 predicted | the per-species composition tables, one record short of the release (see *Get the files*) |

All nine extra `search` hits mention TP53 in their **Description** field and nowhere else —
SAGA in two variants, NuA4, TFIID and five ubiquitin ligases — so none of them has TP53 in its
composition. State that as a rate, because the counts alone understate it: **9 of 20 returned
rows are false positives, a 45% false-positive share, and 20 results against 11 true members is
an 82% overcount.** The eight `find` misses are the ML-predicted complexes, which `find` does
not search at all: every one of the 3 matches for TP53 and all 8 for CHRNB2 came back with
`predictedComplex: false`.

`find` is the right route for the live question, and it has two shapes of trap.

```python
def find(*accessions):
    """Curated complexes containing all of these UniProt accessions. Bare accessions only."""
    qs = urllib.parse.urlencode({"proteinAcs": ",".join(accessions)})
    doc = get_json(f"{WS}/find?{qs}")
    for key in ("proteins", "exactMatches", "partialMatches"):
        if key not in doc:
            raise RuntimeError(f"find: response has no {key!r}")
    if doc["proteins"] != list(accessions):
        raise RuntimeError(f"find: asked for {accessions}, server echoed {doc['proteins']}")
    whole = []
    for m in doc["exactMatches"] + doc["partialMatches"]:
        missing, matching = m.get("proteinMissingInComplex"), m.get("matchingProteins")
        # `not None` is True, so a null match list would pass for "nothing missing".
        ac = m.get("complexAc")
        if not isinstance(missing, list) or not isinstance(matching, list):
            raise RuntimeError(f"{ac}: match lists are "
                               f"{type(missing).__name__}/{type(matching).__name__}, not lists")
        if not all(isinstance(a, str) and a.strip() for a in missing + matching):
            raise RuntimeError(f"{ac}: a match list holds a blank or non-string entry — "
                               f"matching={matching}, missing={missing}")
        both = {a.strip() for a in matching} & {a.strip() for a in missing}
        if both:
            raise RuntimeError(f"{ac}: {sorted(both)} listed as both matching and missing")
        if missing:
            continue
        if {a.strip() for a in matching} != set(accessions):
            raise RuntimeError(f"{ac}: nothing missing, yet it matches "
                               f"{matching} rather than {list(accessions)}")
        whole.append(m)
    return doc, whole

doc, whole = find("Q15554", "P54274", "Q96AP0", "Q9BSI4")      # shelterin subunits
print("exactMatches:", len(doc["exactMatches"]),
      "| partialMatches:", len(doc["partialMatches"]),
      "| complexes holding all four:", len(whole))
for m in doc["partialMatches"]:
    print(f"  {m['complexAc']:<10} {m['matchType']:<32} matched={len(m['matchingProteins'])}"
          f" missing={m['proteinMissingInComplex']} extra={m['extraProteinsInComplex']}")
```

**`exactMatches` is almost always empty, and reading it alone says "no complexes".** It means
*the complex is exactly this set of proteins and nothing else*, so it is empty for every query
that does not enumerate a whole complex. For the four shelterin subunits above it was empty
while `partialMatches` held two entries, only one of which contains all four.

**A `partialMatch` is not necessarily a complex containing your proteins.** The two match types
differ in a way the name hides: `PARTIAL_MATCH_SUBSET_OF_COMPLEX` means your set sits inside the
complex, while `PARTIAL_MATCH_OTHER` means only some of your proteins do. The shelterin query
returned `CPX-484` as a `PARTIAL_MATCH_OTHER` matching one of four accessions and missing three —
`Q8IY92` was in the complex and `P54274`, `Q96AP0` and `Q9BSI4` were not. Filter on
`proteinMissingInComplex` being empty, as `find` does above, rather than on the match type string.

**Check the type of those two lists before trusting them.** `not m["proteinMissingInComplex"]` is
the obvious filter and it is wrong: `not None` is also `True`, so a hit whose
`proteinMissingInComplex` is `null` passes for "nothing missing". Fed such a record — nothing
missing, nothing matching — the obvious filter accepted a complex that contains none of the
query. `find` above requires both lists to *be* lists and requires `matchingProteins` to cover
the query set exactly, so the same record raises instead. Neither shape has been seen from the
live service; the point is that one of them cannot be told from a real answer after the fact.

### The two routes want opposite spellings of the same identifier

`find` takes the **bare** UniProt accession. The ComplexTab files often do not carry it. The
human curated table holds 228 dash-suffixed participant identifiers — 161 mature-chain
accessions of the form `P17787-PRO_0000000379` and 67 isoform accessions of the form
`O60583-2` — and they sit behind 152 parent accessions of which **117 never appear bare
anywhere in the file**. For those 117 human proteins, an exact match on the bare accession over
ComplexTab finds nothing at all. Each route returns zero for the other's spelling, with a 200
and no complaint: `find?proteinAcs=O60583` returns two complexes and
`find?proteinAcs=O60583-2` returns none.

CHRNB2, the nicotinic acetylcholine receptor β2 subunit, is the clean case: it sits in 8 curated
human complexes, **none of which names `P17787`**.

```python
COLUMNS = ["#Complex ac", "Recommended name", "Aliases for complex", "Taxonomy identifier",
           "Identifiers (and stoichiometry) of molecules in complex", "Evidence Code",
           "Experimental evidence", "Go Annotations", "Cross references", "Description",
           "Complex properties", "Complex assembly", "Ligand", "Disease", "Agonist",
           "Antagonist", "Comment", "Source", "Expanded participant list"]

class Manifest:
    """The release manifest, held as the bytes it verifies itself from.

    Every lookup re-derives its answer from those bytes and re-checks them, so there is no
    mapping for a later line to edit, and one cannot be built by hand without a file that
    hashes to MANIFEST_SHA256 — which is the real manifest.
    """
    __slots__ = ("_body",)

    def __init__(self, body):
        self._body = body
        self._verified_entries()          # refuse to exist unless the bytes check out

    def _verified_entries(self):
        got = hashlib.sha256(self._body).hexdigest()
        if got != MANIFEST_SHA256:
            raise RuntimeError(f"SHA256SUMS: sha256 {got} against the pinned {MANIFEST_SHA256} — "
                               f"a manifest cut on an entry boundary parses perfectly well")
        if not self._body.endswith(b"\n"):
            raise RuntimeError("SHA256SUMS: no trailing newline, so the last entry may be cut")
        entries = []
        for line in self._body.decode("utf-8").splitlines():
            digest, _, path = line.partition("  ")
            if len(digest) != 64 or not path.strip():
                raise RuntimeError(f"SHA256SUMS: cannot parse {line[:60]!r}")
            entries.append((path.strip(), digest))
        if len(entries) != MANIFEST_ENTRIES:
            raise RuntimeError(f"SHA256SUMS: {len(entries)} entries against the pinned "
                               f"{MANIFEST_ENTRIES}")
        return entries

    def digest_for(self, path):
        for p, digest in self._verified_entries():
            if p == path:
                return digest
        raise RuntimeError(f"{path}: not in the release manifest")

    def covers(self, path):
        return any(p == path for p, _ in self._verified_entries())

    def paths(self, prefix="", suffix=""):
        return {p for p, _ in self._verified_entries()
                if p.startswith(prefix) and p.endswith(suffix)}

    def size(self):
        return len(self._verified_entries())

def digests():
    """The pinned release's manifest. The object refuses to exist unless its bytes check out."""
    return Manifest(fetch(f"{FTP}/SHA256SUMS", ""))

def complextab_bytes(taxid, predicted=False, sums=None):
    """Download one table and check it against ITS OWN entry in the release manifest."""
    name = f"{taxid}_predicted.tsv" if predicted else f"{taxid}.tsv"
    path = f"complextab/{name}"
    if not isinstance(sums, Manifest):
        raise RuntimeError(f"{name}: pass the manifest from digests(). A mapping of digests "
                           f"certifies only that somebody had those digests — including whoever "
                           f"shortened the file")
    want = sums.digest_for(path)          # re-derived from the verified bytes, every time
    body = fetch(f"{FTP}/{path}", "tab-separated")
    got = hashlib.sha256(body).hexdigest()
    if got != want:
        raise RuntimeError(f"{name}: sha256 {got} against the manifest's {want} — a short "
                           f"read, another table, or a different release")
    return name, body

def parse_complextab(body, name="complextab"):
    """Verified bytes to dicts. A changed schema raises; it never returns fewer rows."""
    rows = list(csv.reader(io.StringIO(body.decode("utf-8")), delimiter="\t"))
    if rows[0] != COLUMNS:
        raise RuntimeError(f"{name}: header is {rows[0]}")
    bad = [r[0] for r in rows[1:] if len(r) != len(COLUMNS)]
    if bad:
        raise RuntimeError(f"{name}: {len(bad)} rows of the wrong width, first {bad[0]}")
    out = [dict(zip(COLUMNS, r)) for r in rows[1:]]
    if not out:
        raise RuntimeError(f"{name}: header only, no complexes")
    seen = {r["#Complex ac"] for r in out}
    if len(seen) != len(out):
        raise RuntimeError(f"{name}: {len(out)} rows but {len(seen)} distinct accessions — "
                           f"a duplicate row has displaced a complex")
    return out

def complextab(taxid, predicted=False, sums=None):
    """One ComplexTab table, checked against the release manifest. No manifest, no table."""
    name, body = complextab_bytes(taxid, predicted, sums)
    return parse_complextab(body, name)

PART = re.compile(r"([^|()]+)\((\d+)\)")

def parts(row, column=COLUMNS[4]):
    """[(id, copies)]. copies == 0 means not curated. Rejects anything it cannot account for."""
    field = row[column]
    # `== "-"` misses " - " and "   "; a blank field is not an empty complex.
    if not field.strip() or field.strip() == "-":
        raise RuntimeError(f"{row['#Complex ac']}: {column} is {field!r}, which the format forbids")
    out = []
    for member in field.split("|"):
        m = PART.fullmatch(member.strip())      # fullmatch, so trailing garbage cannot hide
        if not m:
            raise RuntimeError(f"{row['#Complex ac']}: cannot account for member {member!r}")
        ident = m.group(1).strip()              # strip, so " P17787" still equals "P17787"
        if not ident:
            raise RuntimeError(f"{row['#Complex ac']}: blank identifier in {member!r}")
        out.append((ident, int(m.group(2))))
    return out

def holds(row, accession):
    """True when the complex lists this accession, or one of its chains or isoforms."""
    return any(i == accession or i.startswith(accession + "-") for i, _ in parts(row))

sums = digests()                                  # one 4.6 MB manifest for the whole release
curated = complextab(9606, sums=sums)
ACC = "P17787"                                    # CHRNB2

exact = [r for r in curated if any(i == ACC for i, _ in parts(r))]
chains = [r for r in curated if holds(r, ACC)]
print(f"{ACC}: exact accession match -> {len(exact)}; chain-aware match -> {len(chains)}")
for r in chains:
    print(f"  {r['#Complex ac']:<10} {r['Complex assembly']:<16} {r['Recommended name']}")
    print("      ", ", ".join(f"{i} x{n}" if n else f"{i} (uncurated)" for i, n in parts(r)))
```

`complextab` is split in three on purpose. `complextab_bytes` downloads and checks the digest,
`parse_complextab` turns verified bytes into rows, and `complextab` is the two together for the
common case. *Get the files* below needs the bytes as well as the rows — to write them to disk —
and without the split it would download every table twice.

**The digest has to come from a manifest that has checked itself, and it has to be the entry for
that exact path.** Those two conditions are what make the digest a guarantee rather than a
gesture, and each closes a way of certifying a short answer:

- A digest handed in as a bare value certifies only that *somebody* had that digest — including
  whoever shortened the file. So `complextab_bytes` takes the whole manifest and looks the digest
  up by the path it is about to fetch, and refuses anything that is not a `Manifest` from
  `digests()`. That also disposes of a digest for a file the manifest does not list, and of the
  wrong table served at the right URL. **`Manifest` holds the bytes, not a mapping**, and
  re-derives every answer from them: a mapping can be edited by a later line, and an object that
  merely carries the pinned hash as a field can be built by hand from that published constant.
  Holding the bytes means a forgery needs a file that hashes to `MANIFEST_SHA256`, which is the
  real manifest.
- **The manifest is itself a file that can end on a complete entry.** A `SHA256SUMS` cut one
  entry short parses perfectly and yields a manifest that will happily certify the 29 tables it
  still lists. `digests()` therefore checks the manifest against its own pinned digest, its
  pinned entry count and a trailing newline *before* returning it. For a pinned release those are
  constants, which is the other reason not to read from `current/`: against a moving pointer there
  is nothing to pin them to.

**What to do when the pinned digest stops matching.** A pinned release is meant to be immutable,
and this page treats it as such — but EBI can regenerate a directory, and the day that happens
every block here stops with a sha256 mismatch. That failure is correct and it is not a reason to
delete the check. The recovery is: read
`https://ftp.ebi.ac.uk/pub/databases/intact/complex/current/release-metadata.json` to find the
release that is now current, point `RELEASE` at that dated directory, download its `SHA256SUMS`,
and re-measure `MANIFEST_SHA256`, `MANIFEST_ENTRIES`, `MANIFEST_TABLES`, `RELEASED_COMPLEXES` and
`ABSENT_FROM_TABLES` from it — `ABSENT_FROM_TABLES` by re-running the reconciliation in *Get the
files* and reading the accessions out of the failure, not by carrying this page's copy forward.
Every number in this page is a measurement of release 2026-11-20 and none of them should be
assumed to survive it. If the digest of **2026-11-20 specifically** has changed, that is a
regenerated release rather than a new one, and it is worth saying so on the issue tracker before
re-pinning, because it means a dated directory moved.

That printed `0` for the exact match and `8` for the chain-aware one. Two of the eight are the
same two subunits in different ratios — `CPX-168` is 3×α4 with 2×β2 and `CPX-2180` is 2×α4 with
3×β2, the high- and low-sensitivity stoichiometries of the α4β2 receptor. Code that matched only
bare accessions would report that CHRNB2 is in no curated complex. That is wrong, and it is
wrong in the way that is hardest to notice, because it looks like a negative result.

Match with `holds`, which accepts `ACC` and `ACC-…` and nothing else. Do not test `accession in
field`: `P0463` is a substring of `P04637`, so a bare `in` over the raw column returns the wrong
complexes rather than none.

### Stoichiometry in the tables

Column 5 encodes it as `accession(copies)`, and the README states the convention plainly:
"When the stoichiometry of a molecule is unknown, it is represented by (0)." **`(0)` is not
zero copies.** Summing the column over a complex with uncurated stoichiometry gives 0 subunits,
which is wrong rather than empty.

Measured on release 2026-11-20: 593 of the 2,533 curated human complexes (23%) carry `(0)` for
every participant, and **all 15,282 predicted human complexes do**. Decide what an uncurated
stoichiometry means for your analysis before you aggregate, and report the count.

**The table holds one number where the web service holds a range, and the number it keeps is the
maximum.** `CPX-2158` has `minValue` equal to `maxValue` on every participant, but ranges exist:
`CPX-37` (calprotectin) reports `minValue: 0, maxValue: 1` for manganese, and ComplexTab writes
that participant as `CHEBI:29035(1)`. So in the tables a participant that *may be absent* is
indistinguishable from one always present in a single copy, and `(0)` is doing two jobs — "never
curated", where the service returns `null`, and nothing else; the lower bound of a range is lost
rather than written as `(0)`. When a floor matters, read `stochiometry` from the service, not the
table.

Column 19, *Expanded participant list*, is the one to reach for when a complex contains another
complex — 94 curated human rows name a `CPX-` participant, and column 19 resolves those to
their proteins. It is **not** a superset of column 5: the README says it "lists only UniProt
ac's and stoichiometry from column 5, where UniProt ac's are expanded for participants that are
complexes", so it drops ChEBI small molecules and RNAcentral RNAs. For `CPX-2158` column 19 is
`P68871(2)|P69905(2)` with no haem, and for `CPX-37` (calprotectin) it drops three ChEBI ions.
Across the human curated table 383 rows differ between the two columns — 94 of them name a
`CPX-` participant and the other 289 differ only because a non-protein was dropped. Read
column 5 for composition, column 19 for protein-level membership, and never treat one as the
other.

Two relations hold across all 5,367 curated rows and are worth knowing before you compare the
columns. Be clear about what the `Try it` block checks of them, because it is less: it runs on
`CPX-2158` only, a row with no sub-complex to expand, so it exercises the *drop* side — the haem
coming out — and the shared-copy relation only vacuously, since `CPX-2158` shares nothing with a
sub-complex. The counts below come from reading all 30 digest-verified tables in this session; a
reader who needs them for their own analysis should re-derive them rather than trust them, and
the inline block above is the loop to do it with. **Column 19 is not a subset of column 5**: in 132 rows it names a protein column 5 does
not, because expanding a sub-complex brings that complex's own subunits in. And **its copy
numbers are sums, not copies**: where a complex and its sub-complex share a subunit the counts
add, so `CPX-26429` carries `P14678(2)` in column 5 and `P14678(4)` in column 19. A shared
identifier's count in column 19 was never *lower* than in column 5 in any row, which is the
relation to assert if you need one; equality is not it.

## Curated and ML-predicted must stay apart

A curated complex has a person's reading of the literature behind it and a predicted one has a
model's output; reporting them together states more than the evidence supports. There are three
machine-readable ways to tell, and they agreed exactly on release 2026-11-20:

| surface | curated | predicted |
|---|---|---|
| file name | `9606.tsv` | `9606_predicted.tsv` |
| column 6, headed `Evidence Code` in the file and *Confidence* in the README | `ECO:0000353`, `ECO:0005543`, `ECO:0005544`, `ECO:0005546`, `ECO:0005547`, `ECO:0005610` | `ECO:0008004` (machine learning), `ECO:0007653` |
| web service | `predictedComplex: false`, `evidenceType.confidenceScore` 3–5 | `predictedComplex: true`, `confidenceScore` 1–2 |

```python
predicted = complextab(9606, predicted=True, sums=sums)
ML = {"ECO:0008004", "ECO:0007653"}
eco = lambda r: r["Evidence Code"].split("(")[0]

print(f"human: {len(curated)} curated, {len(predicted)} predicted")
print("curated rows with a machine-learning evidence code  :",
      sum(1 for r in curated if eco(r) in ML))
print("predicted rows without one                          :",
      sum(1 for r in predicted if eco(r) not in ML))
print("accessions in both files                            :",
      len({r['#Complex ac'] for r in curated} & {r['#Complex ac'] for r in predicted}))
print("predicted rows with no recommended name             :",
      sum(1 for r in predicted if r["Recommended name"] == "-"))
print("predicted rows with no description                  :",
      sum(1 for r in predicted if r["Description"] == "-"))
```

That printed 2,533 and 15,282, zero cross-contamination either way, zero shared accessions,
and 15,215 predicted rows with no name and 15,282 with no description. The ComplexTab README
says columns 2 and 10 "should never be empty ('-')" — the curated files honour that on every
row, and the predicted files honour column 10 on none and column 2 on 67. That 67 is the number
to hold on to, because it makes the failure worse rather than better: **a pipeline that requires
a recommended name does not drop the predicted set, it keeps 67 of 15,282 rows — and all 67 are
MuSIC, none are hu.MAP.** A name-only filter therefore returns a 0.44% sample drawn entirely
from one of the two prediction sources, which reads as a small predicted set rather than as a
broken filter. Filter on the evidence code or the file, never on the presence of a name. The
source database in column 18 is
`psi-mi:"MI:2424"(HuMap)` for 14,965 predicted human rows and `psi-mi:"MI:2430"(MuSIC)` for
317; the 2,533 curated human rows are IntAct (1,605), UniProt (760), ceitec (154), bhf-ucl (8),
NTNU (2), PDBe (2) and matrixdb (2). Across all 28 curated species files the evidence codes are
`ECO:0005547` (2,233), `ECO:0000353` (2,116), `ECO:0005544` (466), `ECO:0005546` (418),
`ECO:0005610` (105) and `ECO:0005543` (29) — so "curated" itself spans direct physical evidence
and inference from background knowledge, and `evidenceType.confidenceScore` is the quick way to
rank them.

**Predictions are retracted between releases.** The 2026-11-20 release excluded 668 standalone
complexes from the yeast prediction set that the 2026-10-17 baseline had carried: 467 discarded
as incorrect and 201 held back as subsets of existing curated complexes, recorded in
`release-metadata.json` and `CORRECTION_NOTICE.txt` alongside the data. Pin a release
identifier for anything that has to be reproducible, and re-resolve a `CPX-` accession before
reusing it rather than assuming it still exists.

## Paging the search endpoint

`search` is a Solr query, so reach for it when the question is a name, a GO term or a facet
rather than an accession. Three behaviours will cost you rows.

```python
def search(query, first=0, number=500, **params):
    """One page. `number` above 500 makes the service repeat elements, so refuse it."""
    if number > 500:
        raise ValueError("keep number at 500 or less")
    qs = urllib.parse.urlencode({"first": first, "number": number, **params})
    doc = get_json(f"{WS}/search/{urllib.parse.quote(query)}?{qs}")
    for key in ("size", "totalNumberOfResults", "elements"):
        if key not in doc:
            raise RuntimeError(f"search/{query}: response has no {key!r}")
    return doc

def search_all(query, **params):
    """Every page, deduplicated. The total is only trustworthy from the first page."""
    head = search(query, first=0, number=500, **params)
    total = head["totalNumberOfResults"]
    by_ac = {e["complexAC"]: e for e in head["elements"]}
    first = 500
    while len(by_ac) < total:
        page = search(query, first=first, number=500, **params)
        if not page["elements"]:
            raise RuntimeError(f"search/{query}: ran out of rows at {len(by_ac)} of {total}")
        by_ac.update({e["complexAC"]: e for e in page["elements"]})
        first += 500
    if len(by_ac) != total:
        raise RuntimeError(f"search/{query}: {len(by_ac)} distinct against a total of {total}")
    return list(by_ac.values())

for n in (500, 501):
    d = search("ndc80", number=n) if n <= 500 else get_json(f"{WS}/search/ndc80?first=0&number={n}")
    acs = [e["complexAC"] for e in d["elements"]]
    print(f"number={n:<4} totalNumberOfResults={d['totalNumberOfResults']:<4}"
          f" size={d['size']:<4} distinct={len(set(acs))}")

past = search("ndc80", first=10_000, number=10)
print("a page past the end reports totalNumberOfResults =", past["totalNumberOfResults"],
      "with", len(past["elements"]), "elements")
print("paged and deduplicated:", len(search_all("ndc80")))
```

- **`number` above 500 makes the service repeat elements.** The threshold is sharp: `ndc80` at
  `number=500` returned `size: 23`, and at `number=501` it returned `size: 46` for the same 23
  distinct complexes, each one twice. At `number=3000` the 2,534 curated human complexes came
  back as 3,034 elements, 500 of them duplicated. `totalNumberOfResults` stayed correct
  throughout, so `size` and `len(elements)` are the counts to distrust. Page at 500 or less and
  key on `complexAc` regardless — a count taken off `elements` is not a count of complexes.
- **A page past the end reports `totalNumberOfResults: 0`.** `first=100&number=10` on a
  23-result query answers `{"size":0,"totalNumberOfResults":0,"elements":[]}` — so a pager that
  re-reads the total from the page it just fetched will conclude the result set is empty. Take
  the total from `first=0` and hold it, as `search_all` does.
- **`page` and `size` are not the parameter names and are silently ignored.** `search/ndc80`
  with `page=0&size=5` returned all 23 rows; the parameters are `first` (offset) and `number`
  (count). A request with no paging parameters at all returns the whole result set, which for
  the wildcard query `search/*` is all 21,162 complexes in one body — large enough that the
  transfer was cut mid-JSON during this verification.
- **An unmatched query is a 200 with zero rows.** `search/zzzzzznotaproteinname` answers
  `totalNumberOfResults: 0`, exactly as a real protein with no complexes would. A zero is only
  informative next to a positive control in the same run.
- **Large pages come back chunked, with no `Content-Length`, and they do get cut.** Page 1 of
  the curated human query returned 500 elements of a total of 2,534 — so a one-page read is a
  20% answer — and page 2 stopped at 359,785 bytes. A reader without the retry and the strict
  JSON parse gets `http.client.IncompleteRead` at best and a short answer at worst. This is the
  slowest and least reliable thing in the service; see *What this page could not verify* for how
  far it was pushed.

**Choosing between the two routes, with both limits in one place.** Neither is complete, and the
gaps are different in kind, so pick on which gap you can live with:

| | `search` paged to completion | the ComplexTab tables |
|---|---|---|
| covers | all 21,162 complexes the index holds | 21,161 — `CPX-26556` is absent |
| reliability | chunked pages get cut; a full pull is slow and sometimes does not finish | one digest-checked download per species |
| addressable by | free-text query and facets | NCBI taxid, and curated/predicted by file |
| verifiable | reconcile the paged total against `first=0` | SHA-256 against the published manifest |

**Neither route alone is complete, so do not ask either to be.** Use the tables when the work
has to be *reproducible* — they are byte-identical on every download and digest-checkable — and
reconcile their accession count against `release-metadata.json` so the omission stays a known
one. When the work has to be *complete*, the tables are not enough on their own: add the
`ABSENT_FROM_TABLES` accessions from `complex/{CPX}`, which is a one-request top-up for the
single complex involved on this release, and re-derive that set from the reconciliation rather
than trusting this page's copy of it. Use `search` when the question is a name or a facet, or
when you want the index's own count to check a table against.

Five facets, passed as `facets=` and filtered with `filters=`, all exercised on release
2026-11-20: `species_f` (28 species, 17,816 human), `predicted_complex_f` (15,794 true, 5,368
false), `confidence_score_f` (1 to 5), `ptype_f` — participant type, where every one of the
21,162 complexes has a protein, 892 have a small molecule, 132 contain a stable complex and 45
a small nuclear RNA — and `pbiorole_f`, biological role, which is `unspecified role` on 20,822
of them. **Percent-encode the whole filter value, not just the space in it.**
`filters=species_f:("Homo sapiens")` written into the URL with the space as `%20` is a 400, and
so is `+`; the parentheses and quotes have to be encoded too. `urllib.parse.urlencode({"filters":
'species_f:("Homo sapiens")'})` and `urllib.parse.quote` both produce an accepted form, and
both returned 17,816 human complexes. `filters=predicted_complex_f:("false"),species_f:("Homo
sapiens")` narrowed that to 2,534, which is how the ComplexTab gap below was found.

## Prove the error paths fire

Everything above rests on the claim that a failure cannot come back looking like an empty
result. That claim is testable, and an assertion that has never been seen to fail is not
evidence. This block serves each fault from a local socket and checks both directions: all
fourteen faults must raise — **and each must raise for its own reason**, so that one over-broad
guard cannot be doing all the work — and all five benign changes must not.

```python
import http.client, http.server, json, threading, urllib.error, urllib.parse, urllib.request

def origin_of(url):
    """(scheme, host, port), case-folded, with the default port made explicit."""
    u = urllib.parse.urlsplit(url)
    scheme = u.scheme.lower()
    default = {"http": 80, "https": 443}.get(scheme)
    # `u.port or default` is the bug this replaced: port 0 is falsy, so an explicit
    # `:0` read as the default port and a redirect to it passed as same-origin.
    return scheme, (u.hostname or "").lower(), u.port if u.port is not None else default

class SameOriginRedirects(urllib.request.HTTPRedirectHandler):
    """Refuse a redirect off the requested origin, at the hop, before any body is read."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        want = getattr(req, "pinned_origin", None) or origin_of(req.full_url)
        if origin_of(newurl) != want:
            raise urllib.error.HTTPError(
                req.full_url, code, f"redirect to another origin: {newurl}", headers, fp)
        nxt = super().redirect_request(req, fp, code, msg, headers, newurl)
        if nxt is not None:
            nxt.pinned_origin = want          # every later hop is judged against the first
        return nxt

OPENER = urllib.request.build_opener(SameOriginRedirects)

def fetch(url, want, timeout=20, attempts=1):
    for i in range(attempts):
        try:
            with OPENER.open(url, timeout=timeout) as r:
                served, ctype = r.geturl(), r.headers.get("Content-Type", "")
                declared, body = r.headers.get("Content-Length"), r.read()
            if origin_of(served) != origin_of(url):
                raise RuntimeError(f"{url}: served by {served} — refusing another origin")
            if declared is not None and len(body) != int(declared):
                raise http.client.IncompleteRead(body, int(declared) - len(body))
            break
        except urllib.error.HTTPError:
            raise
        except (urllib.error.URLError, http.client.HTTPException, ConnectionError, TimeoutError) as e:
            if i == attempts - 1:
                raise RuntimeError(f"{url}: {type(e).__name__} after {attempts} attempts") from e
    if want not in ctype.lower():
        raise RuntimeError(f"{url}: expected {want}, got {ctype!r} ({len(body)} bytes)")
    if not body.strip():
        raise RuntimeError(f"{url}: empty body")
    return body

def get_json(url):
    body = fetch(url, "json")
    try:
        doc = json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as e:
        raise RuntimeError(f"{url}: {len(body)} bytes that are not JSON — {e}") from e
    if doc is None:
        raise RuntimeError(f"{url}: body decoded to null")
    return doc

def complex_record(cpx, base):
    doc = get_json(f"{base}/complex/{urllib.parse.quote(cpx)}")
    if not isinstance(doc, dict):
        raise RuntimeError(f"{cpx}: server returned a {type(doc).__name__}, not a record")
    if doc.get("complexAc") != cpx:
        raise RuntimeError(f"{cpx}: server returned {doc.get('complexAc')!r}")
    if not doc.get("participants"):
        raise RuntimeError(f"{cpx}: no participants — the catalogue holds no such complex")
    return doc

def stoichiometry(p):
    if "stochiometry" not in p:
        raise KeyError("participant carries no 'stochiometry' key")
    raw = p["stochiometry"]
    return None if raw is None else (int(raw.split("minValue:")[1].split(",")[0]),
                                     int(raw.split("maxValue:")[1]))

GOOD = {"complexAc": "CPX-2158", "name": "Hemoglobin HbA complex",
        "participants": [{"identifier": "P69905", "stochiometry": "minValue: 2, maxValue: 2"}]}
J = "application/json;charset=UTF-8"
enc = lambda d: json.dumps(d).encode()

#                          status  content type              body                       overstate  must raise
CASES = {
    "404 not found":        (404, "text/html;charset=UTF-8", b"<html><title>404 Error</title></html>", 0, True),
    "429 rate limited":     (429, "text/plain", b"Too Many Requests", 0, True),
    "500 server error":     (500, "text/html", b"<html><title>Error: 500</title></html>", 0, True),
    "503 unavailable":      (503, "text/html", b"<html><title>503 Service Unavailable</title></html>", 0, True),
    "HTML served as 200":   (200, "text/html;charset=UTF-8", b"<html><title>Complex Portal</title></html>", 0, True),
    "empty body":           (200, J, b"", 0, True),
    "truncated JSON":       (200, J, enc(GOOD)[:40], 0, True),
    "short read":           (200, J, enc(GOOD), 500, True),
    "null body":            (200, J, b"null", 0, True),
    "empty list":           (200, J, b"[]", 0, True),
    "empty object":         (200, J, b"{}", 0, True),
    "a different complex":  (200, J, enc({**GOOD, "complexAc": "CPX-9999"}), 0, True),
    "stoichiometry respelt": (200, J, enc({**GOOD, "participants": [{"identifier": "P69905", "stoichiometry": "minValue: 2, maxValue: 2"}]}), 0, True),
    "no participants":      (200, J, enc({**GOOD, "participants": []}), 0, True),
    "unchanged":            (200, J, enc(GOOD), 0, False),
    "charset dropped":      (200, "application/json", enc(GOOD), 0, False),
    "a new field added":    (200, J, enc({**GOOD, "newFieldUpstreamAdded": 7}), 0, False),
    "stoichiometry null":   (200, J, enc({**GOOD, "participants": [{"identifier": "P69905", "stochiometry": None}]}), 0, False),
    "keys reordered":       (200, J, json.dumps(GOOD, sort_keys=True).encode(), 0, False),
}

state = {}

class Handler(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.0"
    def do_GET(self):
        code, ctype, body, overstate, _ = CASES[state["case"]]
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body) + overstate))
        self.end_headers()
        self.wfile.write(body)
    def log_message(self, *a):
        pass

srv = http.server.HTTPServer(("127.0.0.1", 0), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{srv.server_address[1]}"

why = {}
for case, (*_, must_raise) in CASES.items():
    state["case"] = case
    try:
        doc = complex_record("CPX-2158", base)
        stoichiometry(doc["participants"][0])
        raised = None
    except Exception as e:
        raised = f"{type(e).__name__}: {e}"
    why[case] = raised
    if not (bool(raised) == must_raise):
        raise AssertionError(f"{case}: expected {'a refusal' if must_raise else 'no refusal'}, got {raised or 'a value'}")
    print(f"  {case:<23} {'must raise' if must_raise else 'must pass ':<11}"
          f" {'raised  ' if raised else 'returned'}  ok  {(raised or '')[:56]}")
srv.shutdown()

# Refused is not enough: each fault must be refused for its own reason, or a single
# over-broad guard could be doing all the work and none of these would be tested.
# Each HTTP fault must be refused *as its own status*. Checking only for "HTTPError" let an
# unrelated 403 stand in for the 404, the 500 and the empty object and the harness still passed.
for case, code in [("404 not found", "404"), ("429 rate limited", "429"),
                   ("500 server error", "500"), ("503 unavailable", "503")]:
    if not (why[case].startswith("HTTPError") and code in why[case]):
        raise AssertionError(f"{case}: refused with {why[case]!r}, which does not name HTTP {code}")
if not ("expected json" in why["HTML served as 200"]):
    raise AssertionError("an HTML 200 must be refused on content type")
if not ("empty body" in why["empty body"]): raise AssertionError("an empty body must be named as such")
if not ("not JSON" in why["truncated JSON"]):
    raise AssertionError("a truncated body must be refused by the parser")
if not ("IncompleteRead" in why["short read"]):
    raise AssertionError("an overstated Content-Length is caught by http.client inside r.read(), before the explicit check")
if not ("decoded to null" in why["null body"]): raise AssertionError("a null body is not an empty answer")
if not ("not a record" in why["empty list"]):
    raise AssertionError("a list where a record belongs is a shape error")
if not ("returned None" in why["empty object"]):
    raise AssertionError("an empty object is caught as the wrong record — it carries no accession at all")
if not ("no participants" in why["no participants"]):
    raise AssertionError("an empty participant list must be named")
if not ("CPX-9999" in why["a different complex"]):
    raise AssertionError("the wrong record must be named in the refusal")
if not ("stochiometry" in why["stoichiometry respelt"]):
    raise AssertionError("the respelt key must be named in the refusal")
print("OK: 14 faults raise, each for its own reason; 5 benign changes do not raise")
```

The benign half matters as much as the fault half. A guard tight enough to reject a new field,
a dropped `charset`, a reordered body or a genuinely uncurated stoichiometry would be turned
off within a month of upstream's next release, and then none of the faults would be caught
either.

### The reply that is well formed and still short

Every case above is malformed somewhere a check can see. The harder shape is a reply that is
valid JSON, complete at every record boundary, carries the accession you asked for — and is
simply missing part of the answer. **No structural check can catch that**, and saying otherwise
is how a page gives false confidence. Two of the three such shapes here are caught by comparing
against a second source, and one is caught on a single response because the catalogue has no
instance of it: every one of the 21,161 complexes has at least one participant, so an empty
participant list is a fault rather than a fact. This block separates the three and shows which
check does the work, with no network involved:

```python
RELEASED_COMPLEXES = 21162               # release 2026-11-20, from its own metadata
ABSENT_FROM_TABLES = {"CPX-26556"}       # the one released complex no table holds

def stoichiometry(p):
    if "stochiometry" not in p:
        raise KeyError("participant carries no 'stochiometry' key")
    raw = p["stochiometry"]
    return None if raw is None else (int(raw.split("minValue:")[1].split(",")[0]),
                                     int(raw.split("maxValue:")[1]))

def accepts_structurally(doc):
    """Everything a single response can be asked about CPX-2158."""
    if not isinstance(doc, dict):
        raise RuntimeError("not a record")
    if doc.get("complexAc") != "CPX-2158":
        raise RuntimeError(f"wrong record: {doc.get('complexAc')!r}")
    if not doc.get("participants"):
        raise RuntimeError("a complex with no participants — the catalogue holds none")
    for p in doc["participants"]:
        stoichiometry(p)
    return doc

def agrees_with_table(doc, table):
    """The cross-source check. This is what a short-but-valid record runs into."""
    got = {p["identifier"]: (stoichiometry(p) or (0, 0))[1] for p in doc["participants"]}
    if got != table:
        raise RuntimeError(f"web service {got} against ComplexTab {table}")
    return got

def page_is_whole(page):
    """`size` is the length of `elements`; `totalNumberOfResults` is the answer's size."""
    seen = {e["complexAC"] for e in page["elements"]}
    if len(seen) != page["totalNumberOfResults"]:
        raise RuntimeError(f"paged {len(seen)} of {page['totalNumberOfResults']}")
    return seen

def table_covers_the_release(accessions, released=RELEASED_COMPLEXES):
    """Reconcile against the PINNED release, never against a live index that moves on its own."""
    if ABSENT_FROM_TABLES & accessions:
        raise RuntimeError(f"{sorted(ABSENT_FROM_TABLES & accessions)} is in the tables after all")
    gap = released - len(accessions)
    if gap != len(ABSENT_FROM_TABLES):
        raise RuntimeError(f"{len(accessions)} accessions against {released} released — a gap of "
                           f"{gap}, not the {len(ABSENT_FROM_TABLES)} known omission")
    return len(accessions)

def part(ident, copies):
    return {"identifier": ident, "stochiometry": f"minValue: {copies}, maxValue: {copies}"}

TABLE = {"CHEBI:30413": 4, "P68871": 2, "P69905": 2}          # CPX-2158 in 9606.tsv
WHOLE = {"complexAc": "CPX-2158",
         "participants": [part("CHEBI:30413", 4), part("P68871", 2), part("P69905", 2)]}
SHORT = {"complexAc": "CPX-2158", "participants": [part("P69905", 2)]}   # HBB and haem gone
EMPTY = {"complexAc": "CPX-2158", "participants": []}

def outcome(fn, *args):
    """Return None when fn accepted its input, or the refusal it raised."""
    try:
        fn(*args)
        return None
    except Exception as e:
        return f"{type(e).__name__}: {e}"

WHOLE_SET = {f"CPX-{i}" for i in range(RELEASED_COMPLEXES - len(ABSENT_FROM_TABLES))}
DROPPED = {f"CPX-{i}" for i in range(400)}          # a species table's worth of rows
SHORT_PAGE = {"size": 3, "totalNumberOfResults": 23,
              "elements": [{"complexAC": f"CPX-{i}"} for i in (806, 807, 808)]}
WHOLE_PAGE = {"size": 2, "totalNumberOfResults": 2,
              "elements": [{"complexAC": "CPX-806"}, {"complexAC": "CPX-807"}]}

seen = {
    "short record, structural check":      outcome(accepts_structurally, SHORT),
    "short record, cross-source check":    outcome(agrees_with_table, SHORT, TABLE),
    "whole record, structural check":      outcome(accepts_structurally, WHOLE),
    "whole record, cross-source check":    outcome(agrees_with_table, WHOLE, TABLE),
    "no participants, structural check":   outcome(accepts_structurally, EMPTY),
    "short page of whole elements":        outcome(page_is_whole, SHORT_PAGE),
    "a page that is the whole answer":     outcome(page_is_whole, WHOLE_PAGE),
    "table truncated on a row boundary":   outcome(table_covers_the_release, WHOLE_SET - DROPPED),
    "the pinned release, one omission":    outcome(table_covers_the_release, WHOLE_SET),
}
for label, refusal in seen.items():
    print(f"  {label:<36} {'refused ' if refusal else 'accepted'}  {(refusal or '')[:58]}")

# The point of the block: the structural check cannot see a short record, and the
# cross-source check can. Both halves have to hold or the lesson is wrong.
if not (seen["short record, structural check"] is None):
    raise AssertionError("a record missing two of three participants is not malformed — nothing on it is wrong")
if not ("against ComplexTab" in seen["short record, cross-source check"]):
    raise AssertionError("the cross-source check is what catches a short record")
if not (seen["whole record, structural check"] is None): raise AssertionError("the whole record must pass")
if not (seen["whole record, cross-source check"] is None):
    raise AssertionError("the whole record must agree with the table")
if not ("no participants" in seen["no participants, structural check"]):
    raise AssertionError("an empty participant list IS catchable on one response: no complex in the catalogue has none")
if not ("paged 3 of 23" in seen["short page of whole elements"]):
    raise AssertionError("a short page of complete elements is caught by reconciling against totalNumberOfResults")
if not (seen["a page that is the whole answer"] is None):
    raise AssertionError("a complete page must not be refused")
if not ("a gap of 401" in seen["table truncated on a row boundary"]):
    raise AssertionError("a table truncated on a row boundary is caught by reconciling against the pinned release")
if not (seen["the pinned release, one omission"] is None):
    raise AssertionError("the one known ComplexTab omission must not read as a short read")
print("OK: a short-but-valid reply is invisible to structural checks and caught by the "
      "cross-source ones; 4 short-answer faults refused, 5 honest replies accepted")
```

The lesson the middle two lines carry: `accepts_structurally` **returns** a record that is
missing two of three participants, because nothing about that record is wrong on its face. The
`Try it` below therefore asserts the web service's composition of `CPX-2158` against the
ComplexTab row's, participant for participant, and asserts the `find` result for `P17787`
against the chain-aware table match as a **set of accessions** rather than a count. Those are the
assertions that would fire, and a count would not: three complexes instead of eight is caught by
a count, but the wrong three are not.

## Get the files

The whole catalogue is on the FTP tree over HTTPS, one directory per release plus a `current`
pointer. **Use the dated directory, not `current`:**

```
https://ftp.ebi.ac.uk/pub/databases/intact/complex/2026-11-20/      # pinned
https://ftp.ebi.ac.uk/pub/databases/intact/complex/current/         # moves
```

| path | release 2026-11-20 | contents |
|---|---|---|
| `complextab/` | 30 files, 15.5 MB | one tab-separated table per NCBI taxid, 19 columns |
| `complextab/README.html` | 69,784 bytes | the authoritative column definitions |
| `psi25/`, `psi30/` | one XML per complex, per species | PSI-MI XML 2.5 and 3.0, named by complex name not by accession |
| `released_complexes.txt` | 21,162 lines, 267 KB | every released complex's internal `EBI-` accession |
| `release-metadata.json` | 1,409 bytes | release identifier, counts, manifest hashes |
| `CORRECTION_NOTICE.txt` | 2.4 KB | what this release withdrew and why |
| `SHA256SUMS` | 42,303 lines, 4.6 MB | a checksum for every file in the tree |

Dated directories are kept — 77 of them, back to `2014-03-28/` — and `2026-11-20/` holds the
identical layout, the same 42,303-entry `SHA256SUMS` and the same table digests as `current/`
did on 2026-12-19, so pinning costs nothing. Its baseline `2026-10-17/` is still there with the
records this release withdrew. `current/` is for finding out what the newest release *is*, by
reading its `release-metadata.json`; the moment you download data, name the release.

**Pin the release and verify every download against `SHA256SUMS`.** Three things have to hold
before a local copy can be called a copy of a release, and a verifier that skips any of them
will certify a subset. Reading from `current/` is the first mistake: it moves, so the manifest
you fetch and the files you fetch can come from different releases. The dated directory cannot
drift, and its `release-metadata.json` names itself, so you can check that the release you got
is the release you asked for.

```python
import hashlib, pathlib, re

OUT = pathlib.Path(f"complexportal/{RELEASE}")
OUT.mkdir(parents=True, exist_ok=True)
META = ["release-metadata.json", "CORRECTION_NOTICE.txt", "released_complexes.txt"]

# 1. The manifest first, because it checks its own completeness before anything leans on it.
sums = digests()
in_manifest = sums.paths("complextab/", ".tsv")
if len(in_manifest) != MANIFEST_TABLES:
    raise RuntimeError(f"{len(in_manifest)} ComplexTab tables against the pinned "
                       f"{MANIFEST_TABLES} — a missing table is a missing species")
absent = [m for m in META if not sums.covers(m)]
if absent:
    raise RuntimeError(f"manifest does not cover {absent}")

# 2. The inventory must come from somewhere other than the manifest you are about to trust.
listing = fetch(f"{FTP}/complextab/", "html").decode("utf-8", "replace")
on_disk = {f"complextab/{n}" for n in re.findall(r'href="([^"/]+\.tsv)"', listing)}
if on_disk != in_manifest:
    raise RuntimeError(f"manifest and directory disagree: only in manifest "
                       f"{sorted(in_manifest - on_disk)}, only on disk {sorted(on_disk - in_manifest)}")

# 3. Read the metadata ONCE, from digest-checked bytes, and use that one copy throughout.
#    Reading it twice let a second response name a later release while the first named this one.
meta_bytes = fetch(f"{FTP}/release-metadata.json", "json")
if hashlib.sha256(meta_bytes).hexdigest() != sums.digest_for("release-metadata.json"):
    raise RuntimeError("release-metadata.json: sha256 mismatch against the manifest")
meta = json.loads(meta_bytes.decode("utf-8"))
if meta["release_identifier"] != RELEASE:
    raise RuntimeError(f"{FTP} calls itself {meta['release_identifier']!r}, not {RELEASE!r}")
if meta["counts"]["released_complexes"] != RELEASED_COMPLEXES:
    raise RuntimeError(f"{RELEASE} now reports {meta['counts']['released_complexes']} released "
                       f"complexes, not the pinned {RELEASED_COMPLEXES}")
print(f"release {RELEASE}: {sums.size()} published digests, {len(in_manifest)} ComplexTab tables, "
      f"manifest agrees with the directory")

# 4. Every table through the digest check, keeping the accessions for the reconciliation.
seen, per_file = set(), {}
for path in sorted(in_manifest):
    tsv = path.split("/")[1]
    taxid, is_pred = tsv[:-4].replace("_predicted", ""), tsv.endswith("_predicted.tsv")
    name, body = complextab_bytes(taxid, predicted=is_pred, sums=sums)
    rows = parse_complextab(body, name)          # the bytes are fetched and checked once
    per_file[name] = len(rows)
    seen |= {r["#Complex ac"] for r in rows}
    dest = OUT / path
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(body)
(OUT / "release-metadata.json").write_bytes(meta_bytes)      # the copy already checked
for m in [q for q in META if q != "release-metadata.json"]:
    body = fetch(f"{FTP}/{m}", "")
    if hashlib.sha256(body).hexdigest() != sums.digest_for(m):
        raise RuntimeError(f"{m}: sha256 mismatch against the manifest")
    (OUT / m).write_bytes(body)

# 5. Reconcile against the release, naming the omission rather than tolerating a gap of one.
released = meta["counts"]["released_complexes"]
if ABSENT_FROM_TABLES & seen:
    raise RuntimeError(f"{sorted(ABSENT_FROM_TABLES & seen)} is in the tables after all — "
                       f"re-measure the omission instead of allowing for it")
gap = released - len(seen)
if gap != len(ABSENT_FROM_TABLES):
    raise RuntimeError(f"parsed {len(seen)} distinct accessions against {released} released — "
                       f"a gap of {gap}, not the {len(ABSENT_FROM_TABLES)} known omission "
                       f"{sorted(ABSENT_FROM_TABLES)}")
curated_rows = sum(n for f, n in per_file.items() if "_predicted" not in f)
print(f"wrote {len(in_manifest)} tables and {len(META)} metadata files to {OUT}")
print(f"distinct accessions: {len(seen)} of {released} released (gap {gap}); "
      f"{curated_rows} curated, {sum(per_file.values()) - curated_rows} predicted")
```

Each step was tested against the shape it exists to refuse: metadata naming a later release, a
manifest listing one table fewer or one more than the pinned 30, a listing/manifest mismatch in
either direction, a manifest missing a metadata file, a parse holding 17,000 of 21,162
accessions, a parse holding *more* accessions than the release reports, and a parse in which the
known-absent accession turns up after all. The pinned release, the complete manifest, the one
known omission and a complete parse were all accepted.

Two of those steps look redundant and are not.

- **Pinning the table count catches what the reconciliation cannot.** A tolerance of "a gap of
  one" was enough to certify a tree in which both the listing and the manifest omitted the same
  one-row species table — the gap was still one, so it passed. The allowance now names
  `ABSENT_FROM_TABLES` rather than a size, so omitting any other table makes the gap two and
  fails, and the pinned `MANIFEST_TABLES` fails before that even gets a chance.
- **Read the metadata once.** On one run the first read named `2026-11-20` and a second read of
  the same URL named `2026-12-12`; the recipe checked the first and would have stored the second
  under the earlier date. Anything read twice can differ between reads, so the bytes that are
  checked must be the bytes that are parsed and the bytes that are written.

Without the reconciliation a manifest covering a subset of the tables produces "every checksum
verified" over a fraction of the catalogue, which is worse than no verification, because it is
the line a reader believes.

`fetch` is called with an empty `want` for the metadata files because `SHA256SUMS` and
`CORRECTION_NOTICE.txt` are not reliably served with a content type; the digest is the guard
that matters there, and it is checked.

On release 2026-11-20 that printed, live:

```
release 2026-11-20: 42303 published digests, 30 ComplexTab tables, manifest agrees with the directory
wrote 30 tables and 3 metadata files to complexportal/2026-11-20
distinct accessions: 21161 of 21162 released (gap 1); 5367 curated, 15794 predicted
```

**The ComplexTab tree is one complex short of the release.** 21,161 rows against the 21,162 that
`release-metadata.json`, `released_complexes.txt` and the Solr index all report. The gap is
human and curated: the index holds 2,534 curated human complexes and `9606.tsv` holds 2,533.
The missing record is `CPX-26556`, *Growth hormone receptor-ligand complex* — curated, UniProt-
sourced, released 2025-08-08, with full stoichiometry (`P01241` ×1, `P10912` ×2) — and it is
served normally by `complex/CPX-26556` while appearing in none of the 30 tables. Treat the
tables as near-complete rather than complete, and reconcile their row count against
`release-metadata.json` whenever completeness matters.

**The XML files on the FTP tree are not addressable by accession, and the two trees disagree on
both naming and count.** Their filenames are slugs of the complex name —
`20s_proteasome_human.xml`, and one is literally `./foxo3:14-3-3_zeta_human.xml` — so there is no
`complextab`-style `CPX-26556.xml` to fetch from the tree. The species directories are spelt
differently between them: `psi25/Homo_sapiens/` and `psi25/Homo_sapiens_predicted/` against
`psi30/human/` and `psi30/human_predicted/`, the latter using UniProt mnemonics, so a path built
for one tree 404s on the other. For curated human, `psi25/` holds 2,440 files and `psi30/` holds
2,534, against 2,533 ComplexTab rows and the 2,534 the index reports. The predicted human
directories hold 15,282 files in both, matching the table exactly. Because the filenames are name
slugs these sets could not be matched to the tables record by record, and the 94-file shortfall
in `psi25/` is not explained here — two complexes sharing a name slug would collide, and one file
is suffixed `-1` as if something de-duplicates.

**The web service does serve XML by accession**, which is the route to reach for when you want
one complex rather than a tree. `GET export/{CPX}` returns MI-JSON by default and PSI-MI XML on
`format=xml25` or `format=xml30`: `export/CPX-2158?format=xml30` returned 244,944 bytes of XML,
and `export/CPX-26556?format=xml30` returned 45,714 bytes — so **the one complex missing from
ComplexTab is reachable here**. One caveat makes this route dangerous for membership questions:
**`export/` answers an absent accession with HTTP 200 and `{"data":[]}`**, not the 404 that
`complex/` gives, so on this route an empty success and a typo look the same. Check the
accession against `complex/{CPX}` first, which does 404, and use ComplexTab when the unit of work
is a set of accessions rather than one.

## Try it

**Data.** Complex Portal release **2026-11-20**, pinned by date rather than read from
`current/`, with the release manifest checked against its own pinned digest before any table is
read — the haemoglobin HbA record `CPX-2158`, the nicotinic receptor subunit `P17787` and
the four shelterin subunits over `complex-ws`, plus the release manifest and the human curated
and predicted ComplexTab tables (about 15 MB together: 4.6 MB of `SHA256SUMS` and 10.6 MB of
tables). Open, CC0, no account; all six declared URLs confirmed reachable with a JSON or TSV
content type and a real body on 2026-12-19. The manifest is not optional here — the tables are
refused unless their published digest matches, because a table that ends on a complete row is
otherwise a shorter catalogue rather than an error.

**Run.** Nothing else need be set up; the block writes nothing to disk.

```python
import csv, hashlib, http.client, io, json, re, time, urllib.error, urllib.parse, urllib.request

RELEASE = "2026-11-20"                   # pin it; `current` moves under you
# Constants of the pinned release, measured 2026-12-19. A pinned release cannot move, so
# these are fixed facts about it, and each one closes a way of certifying a subset.
MANIFEST_SHA256 = "867b3253eb2236d8d22d23bbb0cf20a7103e6f47464ac859aa7347151cd6bbbe"
MANIFEST_ENTRIES = 42303
MANIFEST_TABLES = 30
RELEASED_COMPLEXES = 21162
ABSENT_FROM_TABLES = {"CPX-26556"}       # the one released complex no table holds
WS = "https://www.ebi.ac.uk/intact/complex-ws"
FTP = f"https://ftp.ebi.ac.uk/pub/databases/intact/complex/{RELEASE}"
COLUMNS = ["#Complex ac", "Recommended name", "Aliases for complex", "Taxonomy identifier",
           "Identifiers (and stoichiometry) of molecules in complex", "Evidence Code",
           "Experimental evidence", "Go Annotations", "Cross references", "Description",
           "Complex properties", "Complex assembly", "Ligand", "Disease", "Agonist",
           "Antagonist", "Comment", "Source", "Expanded participant list"]

def origin_of(url):
    """(scheme, host, port), case-folded, with the default port made explicit."""
    u = urllib.parse.urlsplit(url)
    scheme = u.scheme.lower()
    default = {"http": 80, "https": 443}.get(scheme)
    # `u.port or default` is the bug this replaced: port 0 is falsy, so an explicit
    # `:0` read as the default port and a redirect to it passed as same-origin.
    return scheme, (u.hostname or "").lower(), u.port if u.port is not None else default

class SameOriginRedirects(urllib.request.HTTPRedirectHandler):
    """Refuse a redirect off the requested origin, at the hop, before any body is read."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        want = getattr(req, "pinned_origin", None) or origin_of(req.full_url)
        if origin_of(newurl) != want:
            raise urllib.error.HTTPError(
                req.full_url, code, f"redirect to another origin: {newurl}", headers, fp)
        nxt = super().redirect_request(req, fp, code, msg, headers, newurl)
        if nxt is not None:
            nxt.pinned_origin = want          # every later hop is judged against the first
        return nxt

OPENER = urllib.request.build_opener(SameOriginRedirects)

def fetch(url, want, timeout=300, attempts=5):
    for i in range(attempts):
        try:
            with OPENER.open(url, timeout=timeout) as r:
                served, ctype = r.geturl(), r.headers.get("Content-Type", "")
                declared, body = r.headers.get("Content-Length"), r.read()
            if origin_of(served) != origin_of(url):
                raise RuntimeError(f"{url}: served by {served} — refusing another origin")
            if declared is not None and len(body) != int(declared):
                raise http.client.IncompleteRead(body, int(declared) - len(body))
            break
        except urllib.error.HTTPError:
            raise
        except (urllib.error.URLError, http.client.HTTPException,
                ConnectionError, TimeoutError) as e:
            if i == attempts - 1:
                raise RuntimeError(f"{url}: {type(e).__name__} after {attempts} attempts") from e
            time.sleep(2 * (i + 1))
    if want not in ctype.lower():
        raise RuntimeError(f"{url}: expected {want}, got {ctype!r} ({len(body)} bytes)")
    if not body.strip():
        raise RuntimeError(f"{url}: empty body")
    return body

def get_json(url):
    body = fetch(url, "json")
    try:
        doc = json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as e:
        raise RuntimeError(f"{url}: {len(body)} bytes that are not JSON — {e}") from e
    if doc is None:
        raise RuntimeError(f"{url}: body decoded to null")
    return doc

def complex_record(cpx):
    doc = get_json(f"{WS}/complex/{urllib.parse.quote(cpx)}")
    if not isinstance(doc, dict):
        raise RuntimeError(f"{cpx}: server returned a {type(doc).__name__}, not a record")
    if doc.get("complexAc") != cpx:
        raise RuntimeError(f"{cpx}: server returned {doc.get('complexAc')!r}")
    if not doc.get("participants"):
        raise RuntimeError(f"{cpx}: no participants — the catalogue holds no such complex")
    return doc

def stoichiometry(p):
    if "stochiometry" not in p:
        raise KeyError("participant carries no 'stochiometry' key")
    raw = p["stochiometry"]
    return None if raw is None else (int(raw.split("minValue:")[1].split(",")[0]),
                                     int(raw.split("maxValue:")[1]))

def search(query, first=0, number=500, **params):
    if number > 500:
        raise ValueError("keep number at 500 or less")
    qs = urllib.parse.urlencode({"first": first, "number": number, **params})
    doc = get_json(f"{WS}/search/{urllib.parse.quote(query)}?{qs}")
    for key in ("size", "totalNumberOfResults", "elements"):
        if key not in doc:
            raise RuntimeError(f"search/{query}: response has no {key!r}")
    return doc

def search_all(query, **params):
    head = search(query, first=0, number=500, **params)
    total = head["totalNumberOfResults"]
    by_ac = {e["complexAC"]: e for e in head["elements"]}
    first = 500
    while len(by_ac) < total:
        page = search(query, first=first, number=500, **params)
        if not page["elements"]:
            raise RuntimeError(f"search/{query}: ran out of rows at {len(by_ac)} of {total}")
        by_ac.update({e["complexAC"]: e for e in page["elements"]})
        first += 500
    if len(by_ac) != total:
        raise RuntimeError(f"search/{query}: {len(by_ac)} distinct against a total of {total}")
    return list(by_ac.values())

def find(*accessions):
    qs = urllib.parse.urlencode({"proteinAcs": ",".join(accessions)})
    doc = get_json(f"{WS}/find?{qs}")
    for key in ("proteins", "exactMatches", "partialMatches"):
        if key not in doc:
            raise RuntimeError(f"find: response has no {key!r}")
    if doc["proteins"] != list(accessions):
        raise RuntimeError(f"find: asked for {accessions}, server echoed {doc['proteins']}")
    whole = []
    for m in doc["exactMatches"] + doc["partialMatches"]:
        missing, matching = m.get("proteinMissingInComplex"), m.get("matchingProteins")
        # `not None` is True, so a null match list would pass for "nothing missing".
        ac = m.get("complexAc")
        if not isinstance(missing, list) or not isinstance(matching, list):
            raise RuntimeError(f"{ac}: match lists are "
                               f"{type(missing).__name__}/{type(matching).__name__}, not lists")
        if not all(isinstance(a, str) and a.strip() for a in missing + matching):
            raise RuntimeError(f"{ac}: a match list holds a blank or non-string entry — "
                               f"matching={matching}, missing={missing}")
        both = {a.strip() for a in matching} & {a.strip() for a in missing}
        if both:
            raise RuntimeError(f"{ac}: {sorted(both)} listed as both matching and missing")
        if missing:
            continue
        if {a.strip() for a in matching} != set(accessions):
            raise RuntimeError(f"{ac}: nothing missing, yet it matches "
                               f"{matching} rather than {list(accessions)}")
        whole.append(m)
    return doc, whole

class Manifest:
    """SHA256SUMS as the bytes it verifies itself from; lookups re-derive from those bytes."""
    __slots__ = ("_body",)

    def __init__(self, body):
        self._body = body
        self._verified_entries()

    def _verified_entries(self):
        got = hashlib.sha256(self._body).hexdigest()
        if got != MANIFEST_SHA256:
            raise RuntimeError(f"SHA256SUMS: sha256 {got} against the pinned {MANIFEST_SHA256}")
        if not self._body.endswith(b"\n"):
            raise RuntimeError("SHA256SUMS: no trailing newline, so the last entry may be cut")
        entries = []
        for line in self._body.decode("utf-8").splitlines():
            digest, _, path = line.partition("  ")
            if len(digest) != 64 or not path.strip():
                raise RuntimeError(f"SHA256SUMS: cannot parse {line[:60]!r}")
            entries.append((path.strip(), digest))
        if len(entries) != MANIFEST_ENTRIES:
            raise RuntimeError(f"SHA256SUMS: {len(entries)} entries, not {MANIFEST_ENTRIES}")
        return entries

    def digest_for(self, path):
        for p, digest in self._verified_entries():
            if p == path:
                return digest
        raise RuntimeError(f"{path}: not in the release manifest")

def digests():
    return Manifest(fetch(f"{FTP}/SHA256SUMS", ""))

def complextab(taxid, predicted=False, sums=None):
    name = f"{taxid}_predicted.tsv" if predicted else f"{taxid}.tsv"
    if not isinstance(sums, Manifest):
        raise RuntimeError(f"{name}: pass the manifest from digests(), not a mapping of digests")
    want = sums.digest_for(f"complextab/{name}")
    body = fetch(f"{FTP}/complextab/{name}", "tab-separated")
    got = hashlib.sha256(body).hexdigest()
    if got != want:
        raise RuntimeError(f"{name}: sha256 {got} against the manifest's {want}")
    rows = list(csv.reader(io.StringIO(body.decode("utf-8")), delimiter="\t"))
    if rows[0] != COLUMNS:
        raise RuntimeError(f"{name}: header is {rows[0]}")
    bad = [r[0] for r in rows[1:] if len(r) != len(COLUMNS)]
    if bad:
        raise RuntimeError(f"{name}: {len(bad)} rows of the wrong width, first {bad[0]}")
    out = [dict(zip(COLUMNS, r)) for r in rows[1:]]
    if not out:
        raise RuntimeError(f"{name}: header only, no complexes")
    if len({r["#Complex ac"] for r in out}) != len(out):
        raise RuntimeError(f"{name}: a duplicate row has displaced a complex")
    return out

PART = re.compile(r"([^|()]+)\((\d+)\)")

def parts(row, column=COLUMNS[4]):
    field = row[column]
    if not field.strip() or field.strip() == "-":
        raise RuntimeError(f"{row['#Complex ac']}: {column} is {field!r}, which the format forbids")
    out = []
    for member in field.split("|"):
        m = PART.fullmatch(member.strip())
        if not m:
            raise RuntimeError(f"{row['#Complex ac']}: cannot account for member {member!r}")
        ident = m.group(1).strip()
        if not ident:
            raise RuntimeError(f"{row['#Complex ac']}: blank identifier in {member!r}")
        out.append((ident, int(m.group(2))))
    return out

def holds(row, accession):
    return any(i == accession or i.startswith(accession + "-") for i, _ in parts(row))

ACC, CPX = "P17787", "CPX-2158"          # CHRNB2 (nicotinic receptor beta-2); haemoglobin HbA

meta = get_json(f"{FTP}/release-metadata.json")
print(f"release {meta['release_identifier']} (baseline {meta['baseline_release_identifier']}), "
      f"{meta['counts']['released_complexes']} released complexes")

hba = complex_record(CPX)
api_stoich = {p["identifier"]: stoichiometry(p) for p in hba["participants"]}
print(f"{CPX} {hba['name']} / {hba['systematicName']} — "
      + ", ".join(f"{i} x{n[1]}" if n else f"{i} (uncurated)" for i, n in sorted(api_stoich.items())))

errors = {}
for bad in ("cpx-2158", "CPX-99999999"):
    try:
        complex_record(bad)
        errors[bad] = None
    except urllib.error.HTTPError as e:
        errors[bad] = e.code

real = search("ndc80")
nonsense = search("zzzzzznotaproteinname")
paged = search_all("ndc80")
past_end = search("ndc80", first=10_000, number=10)
index_human = search("*", first=0, number=1,
                     filters='species_f:("Homo sapiens")')["totalNumberOfResults"]
# Reported, not asserted on: the live index moves independently of the pinned release, so
# comparing pinned tables against it manufactures a "short read" the moment curation lands.

sums = digests()
curated = complextab(9606, sums=sums)
predicted = complextab(9606, predicted=True, sums=sums)

doc, whole = find(ACC)
SHEL = ("Q15554", "P54274", "Q96AP0", "Q9BSI4")        # shelterin subunits
shel, shel_whole = find(*SHEL)
dup = get_json(f"{WS}/search/ndc80?first=0&number=501")  # deliberately over the 500 cap
cur_hits = [r for r in curated if holds(r, ACC)]
pred_hits = [r for r in predicted if holds(r, ACC)]
exact_only = [r for r in curated if any(i == ACC for i, _ in parts(r))]
chain_ids = sorted({i for r in cur_hits for i, _ in parts(r) if i.startswith(ACC + "-")})
by_chain, _ = find(*chain_ids)

print(f"{ACC}: find -> {len(whole)} curated | ComplexTab -> {len(cur_hits)} curated, "
      f"{len(pred_hits)} predicted | bare-accession exact match -> {len(exact_only)}")
for r in cur_hits:
    print("   ", r["#Complex ac"], "|", r["Recommended name"], "|",
          ", ".join(f"{i} x{n}" if n else f"{i} (uncurated)" for i, n in parts(r)))

row = next(r for r in curated if r["#Complex ac"] == CPX)
tsv_stoich = dict(parts(row))
expanded = dict(parts(row, COLUMNS[18]))

ML = {"ECO:0008004", "ECO:0007653"}
eco = lambda r: r["Evidence Code"].split("(")[0]
print(f"human ComplexTab: {len(curated)} curated, {len(predicted)} predicted against "
      f"{index_human} in the index; "
      f"{sum(1 for r in curated if all(n == 0 for _, n in parts(r)))} carry no stoichiometry")

if not (errors["cpx-2158"] == 404):
    raise AssertionError(f"a lower-case accession must be an error, got {errors['cpx-2158']}")
if not (errors["CPX-99999999"] == 404):
    raise AssertionError("an absent accession must be an error, not an empty record")

if not (real["totalNumberOfResults"] > 0): raise AssertionError("the positive control returned nothing")
if not (nonsense["totalNumberOfResults"] == 0 and nonsense["elements"] == []):
    raise AssertionError("a nonsense query should return zero rows, not rows")

if not (len(paged) == real["totalNumberOfResults"]):
    raise AssertionError(f"paged {len(paged)} distinct against a first-page total of {real['totalNumberOfResults']}")
if not (past_end["totalNumberOfResults"] == 0 and past_end["elements"] == []):
    raise AssertionError("a page past the end no longer reports an empty window — re-read the paging section")
if not (past_end["totalNumberOfResults"] != real["totalNumberOfResults"]):
    raise AssertionError("take the total from first=0: a later page does not carry the whole-result total")

if not (doc["exactMatches"] == []):
    raise AssertionError("exactMatches is empty here; reading it alone reports no complexes")
if not (len(whole) > 0): raise AssertionError("find returned no complex containing CHRNB2")
if not (all(not m["proteinMissingInComplex"] for m in whole)):
    raise AssertionError("a whole match cannot be missing a protein")
if not ({m["complexAc"] for m in whole} == {r["#Complex ac"] for r in cur_hits}):
    raise AssertionError("find and ComplexTab must name the same complexes, not merely the same number of them")

if not (shel["exactMatches"] == []):
    raise AssertionError("shelterin is a subset of its complex, so exactMatches is empty")
if not (len(shel_whole) >= 1):
    raise AssertionError("shelterin's four subunits sit in a curated complex together; zero whole hits is a failure")
if not (len(shel["partialMatches"]) > len(shel_whole)):
    raise AssertionError("at least one shelterin partial match must be missing part of the query")
if not (any(m["proteinMissingInComplex"] for m in shel["partialMatches"])):
    raise AssertionError("a PARTIAL_MATCH_OTHER carries a non-empty proteinMissingInComplex — that is the whole trap")
if not (all({a.strip() for a in m["matchingProteins"]} == set(SHEL) for m in shel_whole)):
    raise AssertionError("a whole match must match every protein asked for")

if not (dup["size"] >= dup["totalNumberOfResults"]):
    raise AssertionError("size is the length of elements and can only exceed the answer, never fall short of it")
if not (len(dup["elements"]) > len({e["complexAC"] for e in dup["elements"]})):
    raise AssertionError("number=501 must actually repeat elements — if it no longer does, upstream has fixed the "
     "duplication and the paging section above needs rewriting rather than relaxing")
if not ({e["complexAC"] for e in dup["elements"]} == {e["complexAC"] for e in real["elements"]}):
    raise AssertionError("the repeated list must still be the SAME complexes; a different set of the same size is "
     "not the same answer")

if not (chain_ids): raise AssertionError("ComplexTab no longer names a mature chain for CHRNB2")
if not (by_chain["exactMatches"] == [] and by_chain["partialMatches"] == []):
    raise AssertionError("find now resolves chain ids; the two routes used to need opposite spellings")
if not (len(exact_only) == 0 and len(cur_hits) > 0):
    raise AssertionError("a bare-accession exact match over ComplexTab must miss what the chain-aware match finds")

if not (api_stoich["P69905"] and api_stoich["P68871"]):
    raise AssertionError("haemoglobin stoichiometry is curated")
if not (all(v[0] == v[1] for v in api_stoich.values() if v)):
    raise AssertionError(f"{CPX}'s curated copy numbers are exact; a range here means reading max alone loses the floor")
if not ({i: n[1] for i, n in api_stoich.items() if n} == tsv_stoich):
    raise AssertionError(f"web service {api_stoich} disagrees with ComplexTab {tsv_stoich}")
if not (all(p.get("stoichiometry") is None for p in hba["participants"])):
    raise AssertionError("the correctly spelt key now exists — this page reads 'stochiometry'")
# These two hold for any row, which the earlier pair did not: keyed on the SHARED ids, an
# expansion that adds a protein no longer raises KeyError, and a row with identical columns
# no longer fails a strict-subset test with nothing to drop.
if not (all(expanded[i] >= tsv_stoich[i] for i in set(expanded) & set(tsv_stoich))):
    raise AssertionError("expanding a sub-complex can only add copies of a shared subunit, never remove them")
if not (all(i.startswith(("CHEBI:", "URS")) for i in set(tsv_stoich) - set(expanded))):
    raise AssertionError("only non-UniProt ids may be dropped from the expanded list")
# And these two are about CPX-2158 in particular, which is why they name it.
if not (not any(i.startswith("CPX-") for i in tsv_stoich)):
    raise AssertionError(f"{CPX} gained a sub-complex participant, so it is no longer the no-expansion example")
if not (set(tsv_stoich) - set(expanded) == {"CHEBI:30413"}):
    raise AssertionError(f"{CPX}'s expanded list should drop the haem and nothing else")

if not ({r["#Complex ac"] for r in curated}.isdisjoint({r["#Complex ac"] for r in predicted})):
    raise AssertionError("a complex may not be both curated and predicted")
if not (all(eco(r) in ML for r in predicted)):
    raise AssertionError("a predicted row must carry a machine-learning evidence code")
if not (not any(eco(r) in ML for r in curated)): raise AssertionError("a curated row must not")
if not (all(all(n == 0 for _, n in parts(r)) for r in predicted)):
    raise AssertionError("predicted complexes carry no stoichiometry")
if not (meta["release_identifier"] == RELEASE):
    raise AssertionError(f"the pinned directory calls itself {meta['release_identifier']!r}, not {RELEASE!r}")
if not (meta["counts"]["released_complexes"] == RELEASED_COMPLEXES):
    raise AssertionError(f"{RELEASE} now reports {meta['counts']['released_complexes']} released, not {RELEASED_COMPLEXES}")
if not (len(curated) + len(predicted) <= RELEASED_COMPLEXES):
    raise AssertionError("the per-species files cannot hold more than the release")
if not (len({r["#Complex ac"] for r in curated + predicted}) == len(curated) + len(predicted)):
    raise AssertionError("a duplicate accession across the two human tables")
if not (ABSENT_FROM_TABLES.isdisjoint({r["#Complex ac"] for r in curated})):
    raise AssertionError(f"{sorted(ABSENT_FROM_TABLES)} is in ComplexTab after all — re-measure the omission")

print("OK: errors raise, zero is controlled, pages reconcile, the two routes disagree as documented")
```

**Expect.**

*Invariants* — a failure here means this page is wrong, not that upstream moved:

- A lower-case accession and an absent accession both raise `HTTPError` with status 404. Neither
  comes back as a record or an empty result.
- A nonsense query returns zero rows while the positive control returns some, so a zero in this
  run is about the query and not about the service.
- Paging `ndc80` to completion and deduplicating on `complexAc` yields exactly the
  `totalNumberOfResults` the **first** page reported, and a page past the end reports a total of
  zero that differs from it.
- `find` for a single protein returns an empty `exactMatches` and a non-empty set of whole
  matches, every one of which has an empty `proteinMissingInComplex`, and `find`'s whole-match
  set for `P17787` is **the same set of accessions** the chain-aware ComplexTab match returns —
  not merely the same number of them.
- The shelterin query returns more partial matches than whole ones, and at least one of them
  carries a non-empty `proteinMissingInComplex`; every whole match matches all four accessions.
- A request with `number=501` reports a `size` no smaller than `totalNumberOfResults`, and its
  distinct `complexAc` set is still the whole answer — so the duplication inflates `elements`
  without changing what the answer is.
- Every curated copy number on `CPX-2158` has `minValue` equal to `maxValue`, so reading the
  maximum alone loses nothing *for this record*.
- `CPX-2158` has no sub-complex participant, which is the precondition for the strict-subset
  relation below; the expanded column's copy numbers are never lower than the composition's.
- The ComplexTab table names at least one mature chain of `P17787`; a bare-accession exact match
  finds none of its complexes while the chain-aware match finds some; and `find` given the chain
  accession returns nothing at all.
- Haemoglobin's per-participant stoichiometry from the web service equals the `(n)` values in its
  ComplexTab row, participant for participant.
- `participant["stoichiometry"]` — the correct spelling — is `None` on every participant, and
  `stochiometry` is the key that carries the value.
- The expanded participant list is a strict subset of the composition column, and everything it
  drops is a ChEBI or RNAcentral identifier.
- No accession appears in both the human curated and the human predicted table; every row of the
  predicted table carries `ECO:0008004` or `ECO:0007653` and no row of the curated table does;
  and every row of the predicted table has `(0)` for every participant.
- The curated and predicted human tables together hold no more complexes than the release
  reports.
- The final line prints `OK: …`.

*Observed on 2026-12-19, release 2026-11-20* — a change here is drift to look at, not a failure:

```
release 2026-11-20 (baseline 2026-10-17), 21162 released complexes
CPX-2158 Hemoglobin HbA complex / 2xHBA1:2xHBB — CHEBI:30413 x4, P68871 x2, P69905 x2
P17787: find -> 8 curated | ComplexTab -> 8 curated, 8 predicted | bare-accession exact match -> 0
    CPX-168 | Neuronal nicotinic acetylcholine receptor complex, 3xalpha4-2xbeta2 | P17787-PRO_0000000379 x2, P43681-PRO_0000000351 x3
    CPX-187 | Neuronal nicotinic acetylcholine receptor complex, alpha3-alpha5-beta2 | P17787-PRO_0000000379 (uncurated), P30532-PRO_0000000356 (uncurated), P32297-PRO_0000000346 (uncurated)
    CPX-218 | Neuronal nicotinic acetylcholine receptor complex, alpha4-alpha5-beta2 | P17787-PRO_0000000379 (uncurated), P30532-PRO_0000000356 (uncurated), P43681-PRO_0000000351 (uncurated)
    CPX-240 | Neuronal nicotinic acetylcholine receptor complex, alpha7-beta2 | P17787-PRO_0000000379 (uncurated), P36544-PRO_0000000366 (uncurated)
    CPX-2170 | Neuronal nicotinic acetylcholine receptor complex, alpha2-beta2 | P17787-PRO_0000000379 (uncurated), Q15822-PRO_0000000340 (uncurated)
    CPX-2180 | Neuronal nicotinic acetylcholine receptor complex, 2xalpha4-3xbeta2 | P17787-PRO_0000000379 x3, P43681-PRO_0000000351 x2
    CPX-2192 | Neuronal nicotinic acetylcholine receptor complex, alpha3-alpha6-beta2-beta3 | P17787-PRO_0000000379 (uncurated), P32297-PRO_0000000346 (uncurated), Q05901-PRO_0000000383 (uncurated), Q15825-PRO_0000000360 (uncurated)
    CPX-2193 | Neuronal nicotinic acetylcholine receptor complex, alpha3-beta2 | P17787-PRO_0000000379 (uncurated), P32297-PRO_0000000346 (uncurated)
human ComplexTab: 2533 curated, 15282 predicted against 17816 in the index; 593 carry no stoichiometry
OK: errors raise, zero is controlled, pages reconcile, the two routes disagree as documented
```

Curation continues, so every count above rises; the predicted set also falls when a prediction
pass is corrected, as it did between 2026-10-17 and 2026-11-20.

**One example is not a test.** The method here was run across more than one record before being
written down, and several of the warnings above exist because a second record contradicted the
first: `CPX-2158` (small, stoichiometry curated), `CPX-900` (21 participants, no stoichiometry
anywhere, systematic name with no multipliers), `CPX-915` (TFIID, 14 participants all curated),
`CPX-37` (three ChEBI ions dropped from the expanded list — **and the 0-to-1 range that showed
the table keeps only the maximum**), `CPX-17` and `CPX-20` (an RNAcentral participant dropped the
same way), `CPX-1265` and 93 other rows whose composition names another complex, `CPX-26429` and
`CPX-26506` (**the two rows whose expanded column holds a higher copy number than its
composition**, which is why equality is not the relation to assert), `CPX-168` and `CPX-2180` (the
same two subunits in opposite ratios), `CPX-26830` (the yeast prediction the correction notice
protects), and `CPX-26556` (absent from every table, served by `complex/` and by
`export/?format=xml30`). The ComplexTab reader was run over all 30 species files, 21,161 rows,
every digest verified against the published manifest.

## What this page could not verify

- **The rendered licence page.** `https://www.ebi.ac.uk/complexportal/about#license_privacy`
  cannot be read by any text extractor — it is a client-rendered single-page app. The quotation
  above is the Markdown the app fetches at runtime, which is the same text a browser renders,
  and that file's own history shows the data side has said CC0 since at least 2021-05-17 (only
  the *software* side moved, from CC BY 4.0 to Apache-2.0 in October 2021). What was not done is
  reading the pixels in a browser.
- **An independent licence for the predicted subset.** hu.MAP's own site states no licence. The
  Complex Portal grant is unqualified and names the ComplexTab files, so the records are covered
  as served; whether their upstream intends anything narrower is not something this page could
  establish.
- **Why `CPX-26556` is missing from the ComplexTab tree.** Measured and reproduced, not
  explained. It may be a release-pipeline gap rather than a policy, and it may be fixed without
  notice.
- **Whether the FTP XML trees hold the same complexes as the tables.** `psi30/human/` has 2,534
  files, the number the index reports, and `psi25/Homo_sapiens/` has 2,440. A count match is not
  an identity match, and because those files are named by complex-name slug rather than accession
  the sets could not be compared record by record. The 94-file shortfall in `psi25/` was counted,
  not explained. This is about the FTP trees only — the `export/{CPX}` route *is* accession-keyed
  and was confirmed to serve both `CPX-2158` and `CPX-26556` as XML 3.0.
- **Whether the `number > 500` duplication affects the faceted counts.** `totalNumberOfResults`
  and the facet counts agreed with the tables on every species checked **except human, where the
  index reports 2,534 curated and ComplexTab holds 2,533** — the `CPX-26556` omission below, not
  a counting defect. The duplication is a server defect and its blast radius was not mapped
  beyond `elements`.
- **A complete multi-page `search_all` run.** Page 1 of the curated human query (500 of 2,534)
  was read repeatedly, and an unhardened reader was seen to fail on page 2 with
  `http.client.IncompleteRead` at 359,785 bytes — which is the behaviour the retry exists for.
  But a full six-page pull never completed: on the last attempt the hardened reader was still
  retrying the first page after seven minutes. So `search_all` is verified to refuse a short
  read and is **not** verified to finish a large one. Prefer the ComplexTab tables for anything
  that needs the whole set, and treat a wildcard `search` pull as best-effort.
- **No endpoint was load-tested.** The documented 429 behaviour is modelled in the fault block,
  not observed from the live service; no rate limit was published or hit.

## What does not work

- **There is no `complexportal-ws`.** The service is at `www.ebi.ac.uk/intact/complex-ws`,
  under the IntAct path.
- `complex/{EBI-…}` is a 404 — the internal `ac` is not a lookup key. Use `complexAc`
  (`CPX-…`), upper case, hyphen included. `details/{EBI-…}` is the endpoint that takes the
  internal accession.
- `find` matches bare UniProt accessions only, and answers 200 with both match lists empty for
  anything else: `P17787-PRO_0000000379`, the isoform `O60583-2`, the RNAcentral id
  `URS00004A7003_9606`, and `CHEBI:30413` — which is a participant of `CPX-2158`, so `find`
  returns nothing for a molecule it has in a complex. Non-protein participants are reachable
  only through the tables or a complex record.
- `search` with `page` and `size` is accepted and ignored; the parameters are `first` and
  `number`. `number=0` and `number=-5` both return zero rows with a total of zero, and
  `first=-1` is a 404.
- The service root and every `/search/`, `/complex/`, `/find/`, `/export/`, `/details/`,
  `/orthologs/`, `/complex-simplified/` and `/protein-covariation/` path with no argument
  answer 200 with an HTML help page listing that method's example calls. Useful to read, and
  the reason the content-type check above is not optional.
- **`export/{CPX}` answers an absent accession with 200 and `{"data":[]}`**, where `complex/{CPX}`
  answers 404. Two routes to the same record disagree about what "no such complex" looks like, and
  on one of them it looks like success.
- **A whitespace value is not an empty value.** `field == "-"` passes `" - "` and `"   "` straight
  through, and an identifier with a trailing space fails an equality match against the bare
  accession — `holds` missed `P17787` when the table said `P17787 ` until `parts` began stripping.
  Use `field.strip()` in every emptiness test in your own code, and strip identifiers before
  comparing them. Nothing in the live tables carries such a value today; the cost of assuming so
  is a silent zero.
- Europe PMC's `fullTextXML` route, the usual way to read the resource's own paper, returned
  500 and then 503 throughout this verification. The paper was read from NCBI's
  `efetch.fcgi?db=pmc` instead; both serve the same CC BY article.
