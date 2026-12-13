---
name: metanetx
description: Map metabolites, reactions and compartments between ChEBI, KEGG, HMDB, BiGG, MetaCyc, SEED, VMH and Rhea through MetaNetX/MNXref ids — SPARQL lookups, deprecated-id resolution, undirected reactions, MD5-checked files; CC BY 4.0.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, metabolites, metabolic-modeling, cheminformatics]
covers: [metanetx, mnxref, identifier mapping, cross-references, namespace reconciliation, metabolite, biochemical reaction, compartment, chebi, kegg, hmdb, bigg, metacyc, the seed, modelseed, vmh, rhea, reactome, lipidmaps, swisslipids, sabio-rk, genome-scale metabolic model, gem, deprecated identifiers, generic compartment, transport reaction, sparql, rdf, ec number, sib]
papers: [PMID:33156326, PMID:23172809]
access: [open]
datasets: ['https://rdf.metanetx.org/sparql?query=SELECT%20%3Fm%20WHERE%20%7B%3Fm%20%3Chttps%3A%2F%2Frdf.metanetx.org%2Fschema%2FchemXref%3E%20%3Chttps%3A%2F%2Fidentifiers.org%2FCHEBI%3A456216%3E%7D&format=json', https://www.metanetx.org/ftp/latest/comp_xref.tsv, https://www.metanetx.org/ftp/latest/comp_xref.tsv.md5]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-13
  against: MetaNetX/MNXref 4.5 (file headers dated 2025/08/13) via the SPARQL endpoint and ftp/latest / Python 3.14 standard library only / every block run in page order in one fresh directory, Try it run again alone in a fresh mktemp directory, and Try it re-run against nine deliberately broken copies of the helper, each of which it fails
  executed: 8
  unverified: 0
---
# MetaNetX — one identifier space for metabolites, reactions and compartments

**MetaNetX/MNXref** (SIB Swiss Institute of Bioinformatics) reconciles the identifiers that
metabolic databases and genome-scale models use for the same thing. ChEBI, KEGG, HMDB, BiGG,
MetaCyc, The SEED, VMH, Reactome, LipidMaps, SwissLipids, SABIO-RK and Rhea each get mapped
onto one MNXref id: `MNXM…` for a metabolite, `MNXR…` for a reaction, `MNXC…` for a cellular
compartment. Use it when two models or databases have to be joined by identifier — a BiGG
model against a Rhea-annotated enzyme list, an HMDB metabolite table against a KEGG pathway.
MNXref data are **CC BY 4.0**; parts derived from sources with stricter terms (KEGG, BiGG) may
carry those terms too (see below).

What it adds over the neighbouring skills: `chebi-rhea` resolves structures to ChEBI and
reactions to Rhea; `vmh` and `human-gem` are single models with their own ids; `uniprot` says
which Rhea reaction an enzyme catalyses and in which direction. MetaNetX is the crosswalk
between all of them — one id per compound or reaction across namespaces, a record of which
old MNXref ids were merged or split, and compartments reduced to generic ones so reactions
from different models compare.

Three facts decide how to read every answer below:

- **MNXref reactions are undirected.** Rhea's four ids for one reaction (master, left-to-right,
  right-to-left, bidirectional) all map to the same `MNXR`, and the left/right sides of the
  MNXref equation are not Rhea's. For direction, go back to Rhea or to UniProt's
  `PhysiologicalDirection` (`uniprot` skill).
- **Compartments are generic.** Every participant sits in `MNXD1` or `MNXD2`; a transport
  reaction is the same compound on both sides in different generic compartments. Model
  compartments (BiGG `c`, `m`, …) map to `MNXC…` separately.
- **Since MNXref 4.0 the cross-references carry no evidence tag.** An external id maps to an
  MNXref id, full stop. The only qualifier left is in the TSV description column:
  `secondary/obsolete/fantasy identifier` marks model-style forms such as `keggC:M_C00008`.

## Licence and access

Open, no account, no key. The site states: "Except where otherwise noted, the data available
from this site are licensed under a Creative Commons Attribution 4.0 International License"
(https://www.metanetx.org/mnxdoc/mnxref.html, 2026-12-13). The same page and every TSV header
add that MNXref content derived from an external resource "may be considered to be subject to
the original licensing restrictions of the external resource" — the headers reproduce, for
example, BiGG's educational/research/non-profit permission and KEGG's terms. Before
redistributing a mapping that includes KEGG or BiGG ids, check those sources' terms; MetaNetX's
own ids and the ChEBI, Rhea, MetaCyc and SEED mappings carry no such caveat on this page.

Two routes, both public:

| Route | Use it for | Notes |
|---|---|---|
| SPARQL, `https://rdf.metanetx.org/sparql` | lookups: one id to its MNXref id and back, a reaction's participants, deprecations, a whole namespace by paging | answers in seconds; sorted queries return at most 10,000 rows, so page by key (below) |
| Files, `https://www.metanetx.org/ftp/latest/` | the release as a whole, pinned | every file has a `.md5` beside it; `chem_xref.tsv` is 647 MB and `chem_prop.tsv` 772 MB, and the server delivered 10–75 KB/s on 2026-12-13, so a full download can take hours |

## The helper

Every Python block below imports this file. Standard library only. `## Try it` writes its own
copy of the same code, so it runs alone; change both together.

```bash
cat > mnx.py <<'EOF'
"""MetaNetX / MNXref helpers: SPARQL lookups and verified TSV downloads. Standard library only."""
import hashlib, http.client, json, os, time, urllib.error, urllib.parse, urllib.request

SPARQL = "https://rdf.metanetx.org/sparql"
FTP = "https://www.metanetx.org/ftp/latest/"
S = "https://rdf.metanetx.org/schema/"
RDFS = "http://www.w3.org/2000/01/rdf-schema#"
OWL_DEPRECATED = "http://www.w3.org/2002/07/owl#deprecated"
UA = {"User-Agent": "metanetx-skill/1.0 (python urllib)"}
# MNX id prefix -> (RDF path, xref property, replacement property)
KINDS = {"MNXM": ("chem", "chemXref", "chemReplacedBy"),
         "MNXR": ("reac", "reacXref", "reacReplacedBy"),
         "MNXC": ("comp", "compXref", "compReplacedBy"),
         "MNXD": ("comp", "compXref", "compReplacedBy")}
SPECIAL = {"BIOMASS": "chem", "WATER": "chem", "EMPTY": "reac", "BOUNDARY": "comp", "IN": "comp"}


class MNXError(Exception):
    """The request failed or the answer was not the documented shape. Never means 'none found'."""


class NotFound(Exception):
    """MetaNetX has no entity with this id."""


def _open(url, data=None, accept="application/sparql-results+json", tries=4, timeout=300):
    for attempt in range(tries):
        req = urllib.request.Request(url, data=data, headers={**UA, "Accept": accept})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            body = e.read()[:300].decode(errors="replace")
            if e.code < 500 and e.code != 429:
                raise MNXError(f"HTTP {e.code} from {url}: {body}") from None
            err = f"HTTP {e.code}: {body}"
        except (http.client.HTTPException, OSError) as e:      # resets, timeouts, truncated reads
            err = repr(e)
        time.sleep(5 * (attempt + 1))
    raise MNXError(f"{url} failed after {tries} tries: {err}")


def sparql(query):
    """Run a SELECT; return rows as dicts of strings. Raises MNXError on any unexpected shape."""
    raw = _open(SPARQL, data=urllib.parse.urlencode({"query": query}).encode())
    try:
        doc = json.loads(raw)
        names, rows = doc["head"]["vars"], doc["results"]["bindings"]
    except (ValueError, KeyError, TypeError):
        raise MNXError(f"not a SPARQL JSON result: {raw[:200]!r}") from None
    if not isinstance(names, list) or not isinstance(rows, list):
        raise MNXError("SPARQL result without a vars list and a bindings list")
    out = []
    for b in rows:
        if not isinstance(b, dict) or not set(b) <= set(names):
            raise MNXError(f"malformed binding: {b!r}")
        try:
            out.append({k: v["value"] for k, v in b.items()})
        except (KeyError, TypeError):
            raise MNXError(f"malformed binding: {b!r}") from None
    return out


def _kind(mnx_id):
    kind = SPECIAL.get(mnx_id) or next((v[0] for k, v in KINDS.items() if mnx_id.startswith(k)), None)
    if kind is None or not mnx_id.replace("_", "").isalnum():
        raise ValueError(f"not an MNXref id: {mnx_id!r}")
    return kind


def _props(kind):
    return next(v for v in KINDS.values() if v[0] == kind)


def _uri(mnx_id):
    return f"<https://rdf.metanetx.org/{_kind(mnx_id)}/{mnx_id}>"


def _local(uri):
    return uri.rsplit("/", 1)[-1]


def entity(mnx_id):
    """Name, reference and deprecation of one MNXref id. A deprecated id returns its replacement(s)."""
    rows = sparql(f"SELECT ?p ?o WHERE {{ {_uri(mnx_id)} ?p ?o }}")
    if not rows:
        raise NotFound(mnx_id)
    kind = _kind(mnx_id)
    _, _, repl = _props(kind)
    p = {}
    for r in rows:
        p.setdefault(r["p"], []).append(r["o"])
    return {"id": mnx_id, "kind": kind,
            "name": (p.get(RDFS + "comment") or [None])[0],
            "reference": (p.get(S + kind + "Refer") or [None])[0],
            "deprecated": p.get(OWL_DEPRECATED, ["0"])[0] in ("1", "true"),
            "replaced_by": sorted(_local(u) for u in p.get(S + repl, []))}


def current(mnx_id):
    """Follow replacements to the current id(s). Merges give one id; splits give several."""
    e = entity(mnx_id)
    if not e["deprecated"]:
        return [mnx_id]
    if not e["replaced_by"]:
        raise MNXError(f"{mnx_id} is deprecated with no replacement recorded")
    return sorted({c for r in e["replaced_by"] for c in current(r)})


def curie_uri(curie):
    """'chebi:456216' -> identifiers.org URI as MetaNetX stores it (ChEBI uses 'CHEBI:')."""
    prefix, sep, local = curie.partition(":")
    if not sep or not local:
        raise ValueError(f"not prefix:id: {curie!r}")
    if prefix.lower() == "chebi":
        prefix = "CHEBI"
    return f"https://identifiers.org/{prefix}:{local}"


def to_mnx(curie, kind="chem"):
    """MNXref ids cross-referencing an external id. [] means MetaNetX holds no such cross-reference."""
    _, prop, _ = _props(kind)
    rows = sparql(f"SELECT DISTINCT ?m WHERE {{ ?m <{S}{prop}> <{curie_uri(curie)}> }}")
    return sorted(_local(r["m"]) for r in rows)


def xrefs(mnx_id):
    """External ids of a current MNXref id, as prefix:id from MetaNetX's identifiers.org links."""
    e = entity(mnx_id)
    if e["deprecated"]:
        raise MNXError(f"{mnx_id} is deprecated; use {', '.join(current(mnx_id))}")
    _, prop, _ = _props(e["kind"])
    rows = sparql(f"SELECT DISTINCT ?x WHERE {{ {_uri(mnx_id)} <{S}{prop}> ?x "
                  f'FILTER(STRSTARTS(STR(?x), "https://identifiers.org/")) }}')
    return sorted(r["x"][len("https://identifiers.org/"):] for r in rows)


def equation(mnxr):
    """Participants of a reaction: (side, coefficient, MNXM, generic compartment). Undirected."""
    rows = sparql(f"SELECT ?side ?coef ?chem ?comp WHERE {{ VALUES ?side {{ <{S}left> <{S}right> }} "
                  f"{_uri(mnxr)} ?side ?part . ?part <{S}coef> ?coef ; <{S}chem> ?chem ; <{S}comp> ?comp }}")
    if not rows:
        entity(mnxr)                     # raises NotFound for an unknown id
        if mnxr != "EMPTY":
            raise MNXError(f"{mnxr} exists but has no participants recorded")
    return sorted((_local(r["side"]), r["coef"], _local(r["chem"]), _local(r["comp"])) for r in rows)


def fetch_verified(name, folder="."):
    """Download an MNXref file next to its published MD5, verify, then rename into place.
    A cached copy is re-checked against the current MD5 and fetched again if it no longer matches."""
    md5_line = _open(FTP + name + ".md5", accept="text/plain").decode().split()
    if len(md5_line) != 2 or md5_line[1] != name or len(md5_line[0]) != 32:
        raise MNXError(f"unexpected checksum file for {name}: {md5_line!r}")
    want, path = md5_line[0], os.path.join(folder, name)

    def md5(p):
        h = hashlib.md5()
        with open(p, "rb") as f:
            for chunk in iter(lambda: f.read(1 << 20), b""):
                h.update(chunk)
        return h.hexdigest()

    if os.path.exists(path) and md5(path) == want:
        return path
    part = path + ".part"
    with open(part, "wb") as f:
        f.write(_open(FTP + name, accept="text/plain", timeout=3600))
    if md5(part) != want:
        os.remove(part)
        raise MNXError(f"{name}: checksum mismatch after download")
    os.replace(part, path)
    return path


def read_tsv(path, header):
    """Rows of an MNXref TSV. Checks the column header and every row's width; returns (version, rows)."""
    version, last, rows = None, None, []
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.rstrip("\n")
            if line.startswith("#"):
                if version is None and line.startswith("#VERSION:"):
                    version = line.split(":", 1)[1].strip()
                last = line
                continue
            if last != "#" + "\t".join(header):
                raise MNXError(f"{path}: header {last!r}, expected {header}")
            cols = line.split("\t")
            if len(cols) != len(header):
                raise MNXError(f"{path}: {len(cols)} columns in {line[:80]!r}")
            rows.append(dict(zip(header, cols)))
    if last != "#" + "\t".join(header):
        raise MNXError(f"{path}: no data rows after header {last!r}")
    return version, rows
EOF
```

`MNXError` means the request failed or the answer was not the documented shape; `NotFound`
means MetaNetX has no entity with that id. An empty list from `to_mnx` is the only "nothing
there" answer, and it is returned only for a well-formed SPARQL result with no rows.

## Releases — read the number, record it

The files carry the release in their header (`#VERSION:` under `#RESOURCE:  MetaNetX/MNXref`).
The SPARQL answers carry no release number; the endpoint and `ftp/latest/` were both MNXref 4.5
on 2026-12-13 (file headers dated 2025/08/13). Record the release with any mapping you keep.

```python
from mnx import fetch_verified, read_tsv

version, comps = read_tsv(fetch_verified("comp_xref.tsv"), ["source", "ID", "description"])
print("MNXref", version, "|", len(comps), "compartment cross-references")
```

```text
MNXref 4.5 | 215 compartment cross-references
```

`fetch_verified` downloads the published `.md5` first, writes the file as `<name>.part`,
checks the digest and only then renames it. A cached file is re-checked against the current
digest, so a truncated earlier download or a new release is fetched again rather than reused.

## External id to MNXref id, and back

Ids go in as `prefix:id` in the identifiers.org form MetaNetX stores: `chebi:…` (sent as
`CHEBI:…`), `kegg.compound:`, `hmdb:`, `bigg.metabolite:`, `metacyc.compound:`,
`seed.compound:`, `vmhmetabolite:`, `lipidmaps:`, `reactome:`; for reactions `rhea:`,
`kegg.reaction:`, `bigg.reaction:`, `metacyc.reaction:`, `seed.reaction:`, `vmhreaction:`.

```python
from mnx import entity, to_mnx, xrefs

ids = to_mnx("chebi:456216")                    # ADP, ChEBI's pH 7.3 form
print(ids, to_mnx("kegg.compound:C00008"), to_mnx("hmdb:HMDB0001341"))
adp = entity(ids[0])
print(adp["id"], adp["name"], "| reference", adp["reference"])
refs = xrefs(adp["id"])
print(len(refs), "xrefs, e.g.", [r for r in refs if r.split(":")[0] in ("CHEBI", "kegg.compound", "bigg.metabolite", "vmhmetabolite")])
print(to_mnx("chebi:999999999"))                # no cross-reference: an empty list, not an error
```

```text
['MNXM40333'] ['MNXM40333'] ['MNXM40333']
MNXM40333 ADP | reference http://purl.obolibrary.org/obo/CHEBI_456216
25 xrefs, e.g. ['CHEBI:16761', 'CHEBI:456216', 'CHEBI:87518', 'bigg.metabolite:adp', 'kegg.compound:C00008', 'vmhmetabolite:adp']
[]
```

`to_mnx` returns a list and every caller should treat it as one: the mapping is many-to-one
by design (three ChEBI ids above land on one `MNXM`), and nothing in the schema forbids an
external id appearing under two MNXref ids. An empty list means MetaNetX holds no such
cross-reference; a failed or malformed SPARQL answer raises `MNXError` instead, so the two
never look alike.

`xrefs` keeps only the identifiers.org links. The RDF also links each id through the source's
own web pages (`genome.jp`, `vmh.life`, `purl.obolibrary.org`, …); those repeat the same ids
in other spellings, plus model-style `M_`/`R_` forms. Some model-style forms do appear among
the identifiers.org links too (`bigg.reaction:R_LDH_L` beside `bigg.reaction:LDH_L`).

## Reactions — four Rhea ids, one undirected MNXref reaction

```python
from mnx import entity, equation, to_mnx

for rhea in (23444, 23445, 23446, 23447):       # L-lactate dehydrogenase: master, LR, RL, BI
    print(f"RHEA:{rhea} ->", to_mnx(f"rhea:{rhea}", "reac"))
ldh = entity("MNXR101040")
print(ldh["name"], "| reference", ldh["reference"])
for side, coef, chem, comp in equation("MNXR101040"):
    print(f"  {side:5s} {coef} {chem:12s} {entity(chem)['name']:12s} in {comp}")
```

```text
RHEA:23444 -> ['MNXR101040']
RHEA:23445 -> ['MNXR101040']
RHEA:23446 -> ['MNXR101040']
RHEA:23447 -> ['MNXR101040']
1 MNXM10@MNXD1 + 1 MNXM1@MNXD1 + 1 MNXM23@MNXD1 = 1 MNXM1371363@MNXD1 + 1 MNXM8@MNXD1 | reference http://rdf.rhea-db.org/23444
  left  1 MNXM1        H(+)         in MNXD1
  left  1 MNXM10       NADH         in MNXD1
  left  1 MNXM23       pyruvate     in MNXD1
  right 1 MNXM1371363  (S)-lactate  in MNXD1
  right 1 MNXM8        NAD(+)       in MNXD1
```

Rhea writes this reaction `(S)-lactate + NAD(+) = pyruvate + NADH + H(+)`; MNXref writes it the
other way round. Neither side is a direction. UniProt annotates LDHA (P00338) with the
right-to-left direction `RHEA:23446`, pyruvate to lactate — that fact lives in `uniprot`, and
it does not survive the trip into MNXref. For an enzyme list joined to a model, keep the Rhea
id (and its direction) beside the `MNXR`.

The `entity()` name of a reaction is its MNXref equation; `classification` (EC numbers) and
`isBalanced` are in the same record if you query them.

## Deprecated ids — merged and split, never missing

MNXref ids that were retired are still in the store with `owl:deprecated` and their
replacement(s). A merge maps several old ids to one; a split maps one old id to several.

```python
from mnx import current, entity, xrefs, MNXError

print(entity("MNXM104928"))
print(current("MNXM104928"), "| MNXM0 ->", current("MNXM0"))
try:
    xrefs("MNXM104928")
except MNXError as e:
    print("refused:", e)
```

```text
{'id': 'MNXM104928', 'kind': 'chem', 'name': None, 'reference': None, 'deprecated': True, 'replaced_by': ['MNXM155776']}
['MNXM155776'] | MNXM0 -> ['MNXM1104959', 'MNXM1104960', 'MNXM1104961', 'MNXM1104962', 'MNXM1104963', 'MNXM1104964']
refused: MNXM104928 is deprecated; use MNXM155776
```

A model built against an older MNXref release carries ids like these. `current()` follows the
chain; when it returns more than one id, the old id was split and choosing among them needs
the compound's structure or name — do not take the first. The files `chem_depr.tsv`,
`reac_depr.tsv` and `comp_depr.tsv` hold the same mapping with the release it happened in.

## Compartments — generic in reactions, specific in models

```python
from mnx import entity, fetch_verified, read_tsv

_, comps = read_tsv(fetch_verified("comp_xref.tsv"), ["source", "ID", "description"])
for src in ("bigg.compartment:c", "bigg.compartment:m", "bigg.compartment:e", "go:0005739"):
    hit = [r["ID"] for r in comps if r["source"] == src]
    print(src, "->", hit, [entity(h)["name"] for h in hit])
print("MNXD1:", entity("MNXD1")["name"], "| MNXD2:", entity("MNXD2")["name"])
```

```text
bigg.compartment:c -> ['MNXC3'] ['cytoplasm']
bigg.compartment:m -> ['MNXC4'] ['mitochondrion']
bigg.compartment:e -> ['MNXC2'] ['extracellular region']
go:0005739 -> ['MNXC4'] ['mitochondrion']
MNXD1: generic compartment 1 | MNXD2: generic compartment 2
```

## A whole namespace — paged by key

For a complete crosswalk (every Rhea id to its `MNXR`, every ChEBI id to its `MNXM`) page the
SPARQL endpoint. It refuses to sort more than 10,000 rows per query, so `OFFSET` paging stops
working after the first page; page on the last key seen instead, and check the total.

```python
import csv, os
from mnx import S, MNXError, sparql, _local

PREFIX, PROP, OUT = "https://identifiers.org/rhea:", "reacXref", "rhea2mnxr.tsv"
WHERE = f'?r <{S}{PROP}> ?x FILTER(STRSTARTS(STR(?x), "{PREFIX}"))'
total = int(sparql(f"SELECT (COUNT(*) AS ?n) WHERE {{ {WHERE} }}")[0]["n"])
rows, last = [], ""
while True:
    batch = sparql(f'SELECT ?x ?r ?k WHERE {{ {WHERE} BIND(CONCAT(STR(?x), " ", STR(?r)) AS ?k) '
                   f'FILTER(?k > "{last}") }} ORDER BY ?k LIMIT 10000')
    if not batch:
        break
    rows += [(r["x"][len(PREFIX):], _local(r["r"])) for r in batch]
    last = batch[-1]["k"]
pairs = set(rows)
if len(rows) != total or len(pairs) != total:
    raise MNXError(f"expected {total} pairs, got {len(rows)} rows / {len(pairs)} distinct; endpoint changed mid-run?")
with open(OUT + ".part", "w", newline="") as f:
    w = csv.writer(f, delimiter="\t")
    w.writerow(["rhea", "mnxr"])
    w.writerows(sorted(pairs, key=lambda p: (int(p[0]), p[1])))
os.replace(OUT + ".part", OUT)
by_rhea = {}
for rh, mx in pairs:
    by_rhea.setdefault(rh, set()).add(mx)
print(f"{total} Rhea->MNXR pairs | {len(by_rhea)} Rhea ids | {len({m for _, m in pairs})} MNXR ids | "
      f"Rhea ids on more than one MNXR: {sum(len(v) > 1 for v in by_rhea.values())}")
```

```text
69008 Rhea->MNXR pairs | 69008 Rhea ids | 17199 MNXR ids | Rhea ids on more than one MNXR: 0
```

Change `PREFIX` and `PROP` for another namespace (`https://identifiers.org/CHEBI:` with
`chemXref`, and so on). The same crosswalk is in `reac_xref.tsv` / `chem_xref.tsv` with the
`secondary` description column, at the download speeds noted above.

## Get the files

| File | Size (4.5) | Columns |
|---|---|---|
| `chem_xref.tsv` | 647 MB | `source`, `ID`, `description` |
| `chem_prop.tsv` | 772 MB | `ID`, `name`, `reference`, `formula`, `charge`, `mass`, `InChI`, `InChIKey`, `SMILES` |
| `chem_depr.tsv` | 2.3 MB | `deprecated_ID`, `ID`, `version` |
| `chem_isom.tsv` | 1.6 MB | parent, child, relation (stereochemistry: alanine is the parent of L-alanine) |
| `reac_xref.tsv` | 77 MB | `source`, `ID`, `description` |
| `reac_prop.tsv` | 9.8 MB | `ID`, `mnx_equation`, `reference`, `classifs`, `is_balanced`, `is_transport` |
| `reac_depr.tsv` | 1.9 MB | `deprecated_ID`, `ID`, `version` |
| `comp_xref.tsv`, `comp_prop.tsv` | 28 KB, 21 KB | compartments |

All are tab-separated with `#` comment headers, the last of which names the columns. Load them
with `fetch_verified(name)` and `read_tsv(path, columns)`, which refuses a file whose column
line or row width differs from what you expect — MNXref 4.0 reordered columns, and a silent
column shift is the failure to avoid. For the two big files, download once and keep the
verified copy; `read_tsv` holds rows in memory, so filter large files with a streaming pass
of your own if memory is short. The files' column definitions are in `USERMANUAL.md`, which
also lists the special ids (`BIOMASS`, `WATER`, `MNXM1` = H(+), `MNXM01` = proton motive
force, `EMPTY`, `BOUNDARY`).

## What does not work

- **Joining on names.** "ADP" is MNXM40333, but names are not unique across sources and
  MNXref's `rdfs:comment` is one chosen label. Go through an id (ChEBI, InChIKey via
  `chebi-rhea`, KEGG).
- **Lower-case ChEBI in the URI.** MetaNetX stores `https://identifiers.org/CHEBI:456216`;
  `chebi:456216` matches nothing. `curie_uri` handles it.
- **Reading direction from an MNXref equation** — see Reactions above.
- **Treating a deprecated id as unknown.** It returns no cross-references, but it exists and
  has a replacement.
- **OFFSET paging past 10,000 sorted rows** — the endpoint answers HTTP 500 (`SR353`).
- **The KEGG and BiGG ids as freely licensed** — see Licence.

## Try it

**Data.** MetaNetX/MNXref 4.5, live: the public SPARQL endpoint `https://rdf.metanetx.org/sparql`
and `comp_xref.tsv` with its published MD5 from `https://www.metanetx.org/ftp/latest/`. No
account; CC BY 4.0 (https://www.metanetx.org/mnxdoc/mnxref.html). Records: ADP by ChEBI and
KEGG id, L-lactate dehydrogenase by its four Rhea ids, the deprecated id `MNXM104928`, and
BiGG's compartments. Last confirmed reachable 2026-12-13.

**Run.** Standard library only; paste into a terminal.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > mnx.py <<'EOF'
"""MetaNetX / MNXref helpers: SPARQL lookups and verified TSV downloads. Standard library only."""
import hashlib, http.client, json, os, time, urllib.error, urllib.parse, urllib.request

SPARQL = "https://rdf.metanetx.org/sparql"
FTP = "https://www.metanetx.org/ftp/latest/"
S = "https://rdf.metanetx.org/schema/"
RDFS = "http://www.w3.org/2000/01/rdf-schema#"
OWL_DEPRECATED = "http://www.w3.org/2002/07/owl#deprecated"
UA = {"User-Agent": "metanetx-skill/1.0 (python urllib)"}
# MNX id prefix -> (RDF path, xref property, replacement property)
KINDS = {"MNXM": ("chem", "chemXref", "chemReplacedBy"),
         "MNXR": ("reac", "reacXref", "reacReplacedBy"),
         "MNXC": ("comp", "compXref", "compReplacedBy"),
         "MNXD": ("comp", "compXref", "compReplacedBy")}
SPECIAL = {"BIOMASS": "chem", "WATER": "chem", "EMPTY": "reac", "BOUNDARY": "comp", "IN": "comp"}


class MNXError(Exception):
    """The request failed or the answer was not the documented shape. Never means 'none found'."""


class NotFound(Exception):
    """MetaNetX has no entity with this id."""


def _open(url, data=None, accept="application/sparql-results+json", tries=4, timeout=300):
    for attempt in range(tries):
        req = urllib.request.Request(url, data=data, headers={**UA, "Accept": accept})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            body = e.read()[:300].decode(errors="replace")
            if e.code < 500 and e.code != 429:
                raise MNXError(f"HTTP {e.code} from {url}: {body}") from None
            err = f"HTTP {e.code}: {body}"
        except (http.client.HTTPException, OSError) as e:      # resets, timeouts, truncated reads
            err = repr(e)
        time.sleep(5 * (attempt + 1))
    raise MNXError(f"{url} failed after {tries} tries: {err}")


def sparql(query):
    """Run a SELECT; return rows as dicts of strings. Raises MNXError on any unexpected shape."""
    raw = _open(SPARQL, data=urllib.parse.urlencode({"query": query}).encode())
    try:
        doc = json.loads(raw)
        names, rows = doc["head"]["vars"], doc["results"]["bindings"]
    except (ValueError, KeyError, TypeError):
        raise MNXError(f"not a SPARQL JSON result: {raw[:200]!r}") from None
    if not isinstance(names, list) or not isinstance(rows, list):
        raise MNXError("SPARQL result without a vars list and a bindings list")
    out = []
    for b in rows:
        if not isinstance(b, dict) or not set(b) <= set(names):
            raise MNXError(f"malformed binding: {b!r}")
        try:
            out.append({k: v["value"] for k, v in b.items()})
        except (KeyError, TypeError):
            raise MNXError(f"malformed binding: {b!r}") from None
    return out


def _kind(mnx_id):
    kind = SPECIAL.get(mnx_id) or next((v[0] for k, v in KINDS.items() if mnx_id.startswith(k)), None)
    if kind is None or not mnx_id.replace("_", "").isalnum():
        raise ValueError(f"not an MNXref id: {mnx_id!r}")
    return kind


def _props(kind):
    return next(v for v in KINDS.values() if v[0] == kind)


def _uri(mnx_id):
    return f"<https://rdf.metanetx.org/{_kind(mnx_id)}/{mnx_id}>"


def _local(uri):
    return uri.rsplit("/", 1)[-1]


def entity(mnx_id):
    """Name, reference and deprecation of one MNXref id. A deprecated id returns its replacement(s)."""
    rows = sparql(f"SELECT ?p ?o WHERE {{ {_uri(mnx_id)} ?p ?o }}")
    if not rows:
        raise NotFound(mnx_id)
    kind = _kind(mnx_id)
    _, _, repl = _props(kind)
    p = {}
    for r in rows:
        p.setdefault(r["p"], []).append(r["o"])
    return {"id": mnx_id, "kind": kind,
            "name": (p.get(RDFS + "comment") or [None])[0],
            "reference": (p.get(S + kind + "Refer") or [None])[0],
            "deprecated": p.get(OWL_DEPRECATED, ["0"])[0] in ("1", "true"),
            "replaced_by": sorted(_local(u) for u in p.get(S + repl, []))}


def current(mnx_id):
    """Follow replacements to the current id(s). Merges give one id; splits give several."""
    e = entity(mnx_id)
    if not e["deprecated"]:
        return [mnx_id]
    if not e["replaced_by"]:
        raise MNXError(f"{mnx_id} is deprecated with no replacement recorded")
    return sorted({c for r in e["replaced_by"] for c in current(r)})


def curie_uri(curie):
    """'chebi:456216' -> identifiers.org URI as MetaNetX stores it (ChEBI uses 'CHEBI:')."""
    prefix, sep, local = curie.partition(":")
    if not sep or not local:
        raise ValueError(f"not prefix:id: {curie!r}")
    if prefix.lower() == "chebi":
        prefix = "CHEBI"
    return f"https://identifiers.org/{prefix}:{local}"


def to_mnx(curie, kind="chem"):
    """MNXref ids cross-referencing an external id. [] means MetaNetX holds no such cross-reference."""
    _, prop, _ = _props(kind)
    rows = sparql(f"SELECT DISTINCT ?m WHERE {{ ?m <{S}{prop}> <{curie_uri(curie)}> }}")
    return sorted(_local(r["m"]) for r in rows)


def xrefs(mnx_id):
    """External ids of a current MNXref id, as prefix:id from MetaNetX's identifiers.org links."""
    e = entity(mnx_id)
    if e["deprecated"]:
        raise MNXError(f"{mnx_id} is deprecated; use {', '.join(current(mnx_id))}")
    _, prop, _ = _props(e["kind"])
    rows = sparql(f"SELECT DISTINCT ?x WHERE {{ {_uri(mnx_id)} <{S}{prop}> ?x "
                  f'FILTER(STRSTARTS(STR(?x), "https://identifiers.org/")) }}')
    return sorted(r["x"][len("https://identifiers.org/"):] for r in rows)


def equation(mnxr):
    """Participants of a reaction: (side, coefficient, MNXM, generic compartment). Undirected."""
    rows = sparql(f"SELECT ?side ?coef ?chem ?comp WHERE {{ VALUES ?side {{ <{S}left> <{S}right> }} "
                  f"{_uri(mnxr)} ?side ?part . ?part <{S}coef> ?coef ; <{S}chem> ?chem ; <{S}comp> ?comp }}")
    if not rows:
        entity(mnxr)                     # raises NotFound for an unknown id
        if mnxr != "EMPTY":
            raise MNXError(f"{mnxr} exists but has no participants recorded")
    return sorted((_local(r["side"]), r["coef"], _local(r["chem"]), _local(r["comp"])) for r in rows)


def fetch_verified(name, folder="."):
    """Download an MNXref file next to its published MD5, verify, then rename into place.
    A cached copy is re-checked against the current MD5 and fetched again if it no longer matches."""
    md5_line = _open(FTP + name + ".md5", accept="text/plain").decode().split()
    if len(md5_line) != 2 or md5_line[1] != name or len(md5_line[0]) != 32:
        raise MNXError(f"unexpected checksum file for {name}: {md5_line!r}")
    want, path = md5_line[0], os.path.join(folder, name)

    def md5(p):
        h = hashlib.md5()
        with open(p, "rb") as f:
            for chunk in iter(lambda: f.read(1 << 20), b""):
                h.update(chunk)
        return h.hexdigest()

    if os.path.exists(path) and md5(path) == want:
        return path
    part = path + ".part"
    with open(part, "wb") as f:
        f.write(_open(FTP + name, accept="text/plain", timeout=3600))
    if md5(part) != want:
        os.remove(part)
        raise MNXError(f"{name}: checksum mismatch after download")
    os.replace(part, path)
    return path


def read_tsv(path, header):
    """Rows of an MNXref TSV. Checks the column header and every row's width; returns (version, rows)."""
    version, last, rows = None, None, []
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.rstrip("\n")
            if line.startswith("#"):
                if version is None and line.startswith("#VERSION:"):
                    version = line.split(":", 1)[1].strip()
                last = line
                continue
            if last != "#" + "\t".join(header):
                raise MNXError(f"{path}: header {last!r}, expected {header}")
            cols = line.split("\t")
            if len(cols) != len(header):
                raise MNXError(f"{path}: {len(cols)} columns in {line[:80]!r}")
            rows.append(dict(zip(header, cols)))
    if last != "#" + "\t".join(header):
        raise MNXError(f"{path}: no data rows after header {last!r}")
    return version, rows
EOF
cat > tryit.py <<'EOF'
import os, sys
sys.path.insert(0, ".")
import mnx

def check(cond, msg):
    if not cond:
        raise SystemExit("FAIL: " + msg)
    print("ok  ", msg)

# 1. Two namespaces, one compound. Join on ids; the name is only read back to confirm.
adp_chebi, adp_kegg = mnx.to_mnx("chebi:456216"), mnx.to_mnx("kegg.compound:C00008")
check(len(adp_chebi) == 1 and adp_chebi == adp_kegg, f"ChEBI 456216 and KEGG C00008 -> one id {adp_chebi}")
adp = mnx.entity(adp_chebi[0])
check(adp["name"] == "ADP" and not adp["deprecated"], "that id is ADP and current")
refs = mnx.xrefs(adp["id"])
check({"CHEBI:456216", "kegg.compound:C00008"} <= set(refs), "its xrefs include both ids it was found by")
check(mnx.to_mnx("chebi:999999999") == [], "an unused ChEBI id gives [] (no cross-reference), not an error")

# 2. A Rhea reaction: four directional ids, one undirected MNXref reaction.
ldh = {i: mnx.to_mnx(f"rhea:{i}", "reac") for i in (23444, 23445, 23446, 23447)}
check(len({tuple(v) for v in ldh.values()}) == 1 and len(ldh[23444]) == 1,
      f"RHEA:23444-23447 all map to {ldh[23444]}")
parts = mnx.equation(ldh[23444][0])
want = {mnx.to_mnx(c)[0] for c in ("chebi:16651", "chebi:57540", "chebi:15361", "chebi:57945", "chebi:15378")}
check({p[2] for p in parts} == want, "participants = lactate, NAD+, pyruvate, NADH, H+ (joined by ChEBI)")
check({p[3] for p in parts} == {"MNXD1"}, "every participant sits in generic compartment MNXD1")
check({p[0] for p in parts} == {"left", "right"}, "both sides populated")

# 3. Deprecated ids resolve; they are never 'missing'.
old = mnx.entity("MNXM104928")
check(old["deprecated"] and old["replaced_by"] == ["MNXM155776"], "MNXM104928 is deprecated -> MNXM155776")
check(mnx.current("MNXM104928") == ["MNXM155776"], "current() follows the replacement")
try:
    mnx.xrefs("MNXM104928"); check(False, "xrefs of a deprecated id must raise")
except mnx.MNXError:
    check(True, "xrefs of a deprecated id raises instead of returning []")
try:
    mnx.entity("MNXM999999999"); check(False, "unknown id must raise NotFound")
except mnx.NotFound:
    check(True, "an unknown MNX id raises NotFound")

# 4. A verified file: compartments, checksum and header checked.
version, rows = mnx.read_tsv(mnx.fetch_verified("comp_xref.tsv"), ["source", "ID", "description"])
comp = {r["source"]: r["ID"] for r in rows}
check(comp.get("bigg.compartment:c") == "MNXC3" and comp.get("bigg.compartment:m") == "MNXC4",
      "BiGG c -> MNXC3 (cytoplasm), m -> MNXC4 (mitochondrion)")
check(not any(n.endswith(".part") for n in os.listdir(".")), "no partial download left behind")
for name, text in (("bad_header.tsv", "#src\tID\tdesc\n" + "a\tb\tc\n"), ("bad_width.tsv", "#source\tID\tdescription\na\tb\n")):
    with open(name, "w") as f:
        f.write(text)
    try:
        mnx.read_tsv(name, ["source", "ID", "description"]); check(False, f"{name} must raise")
    except mnx.MNXError:
        check(True, f"read_tsv refuses {name}")

# 5. Failures are errors, never empty answers (stubbed transport).
real_open = mnx._open
try:
    for bad in (b"<html>busy</html>", b'{"head":{"vars":["m"]},"results":{}}',
                b'{"head":{"vars":["m"]},"results":{"bindings":[{"z":{"value":"x"}}]}}'):
        mnx._open = lambda *a, _b=bad, **k: _b
        try:
            mnx.to_mnx("chebi:456216"); check(False, f"malformed reply {bad[:30]!r} must raise")
        except mnx.MNXError:
            check(True, f"malformed reply {bad[:30]!r} raises MNXError")
    mnx._open = lambda url, *a, **k: (b"0" * 32 + b"  comp_prop.tsv\n") if url.endswith(".md5") else b"tampered"
    try:
        mnx.fetch_verified("comp_prop.tsv"); check(False, "checksum mismatch must raise")
    except mnx.MNXError:
        check(not os.path.exists("comp_prop.tsv") and not os.path.exists("comp_prop.tsv.part"),
              "a checksum mismatch raises and leaves no file")
finally:
    mnx._open = real_open

print(f"observed: MNXref {version} (comp_xref.tsv header); ADP has {len(refs)} identifiers.org xrefs; "
      f"LDH is {ldh[23444][0]} with {len(parts)} participants")
print("all checks passed")
EOF
python3 -I -B tryit.py
```

**Expect.** Invariants — a failure means the skill is wrong:

- ChEBI `456216` and KEGG `C00008` reach the same single, current MNXref id, named ADP, and
  that id's cross-references include both.
- All four Rhea ids for L-lactate dehydrogenase reach one `MNXR`; its participants are exactly
  the MNXref ids of (S)-lactate, NAD(+), pyruvate, NADH and H(+), each reached independently
  from its ChEBI id, all in `MNXD1`.
- `MNXM104928` is deprecated and resolves to `MNXM155776`; asking for its cross-references
  raises; an unknown MNX id raises `NotFound`; an unused ChEBI id returns `[]`.
- BiGG `c` maps to `MNXC3` and `m` to `MNXC4` in an MD5-verified `comp_xref.tsv`.
- A wrong column header, a short row, three malformed SPARQL replies and a tampered download
  each raise; the tampered download leaves no file behind.

Observed on 2026-12-13, MNXref 4.5 — drift to investigate, not failure: 25 identifiers.org
cross-references for ADP; LDH is `MNXR101040` with 5 participants.

```text
...
ok   a checksum mismatch raises and leaves no file
observed: MNXref 4.5 (comp_xref.tsv header); ADP has 25 identifiers.org xrefs; LDH is MNXR101040 with 5 participants
all checks passed
```

## Citing it

- MetaNetX/MNXref — https://www.metanetx.org — cite the release (4.5). Moretti S, Tran VDT,
  Mehl F, Ibberson M, Pagni M (2021) MetaNetX/MNXref: unified namespace for metabolites and
  biochemical reactions in the context of metabolic models. *Nucleic Acids Res.* 49,
  D570–D574, https://doi.org/10.1093/nar/gkaa992
- Bernard T, Bridge A, Morgat A, Moretti S, Xenarios I, Pagni M (2014) Reconciliation of
  metabolites and biochemical reactions for metabolic networks. *Brief Bioinform* 15,
  123–135, https://doi.org/10.1093/bib/bbs058
