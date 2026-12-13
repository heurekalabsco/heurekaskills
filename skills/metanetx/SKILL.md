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
datasets: ['https://rdf.metanetx.org/sparql?query=SELECT%20%3Fm%20WHERE%20%7B%3Fm%20%3Chttps%3A%2F%2Frdf.metanetx.org%2Fschema%2FchemXref%3E%20%3Chttps%3A%2F%2Fidentifiers.org%2FCHEBI%3A456216%3E%7D&format=json', 'https://rdf.metanetx.org/sparql?query=SELECT%20%3Fr%20WHERE%20%7B%3Fr%20%3Chttps%3A%2F%2Frdf.metanetx.org%2Fschema%2FreacXref%3E%20%3Chttps%3A%2F%2Fidentifiers.org%2Frhea%3A23444%3E%7D&format=json', 'https://rdf.metanetx.org/sparql?query=SELECT%20%3Fn%20WHERE%20%7B%3Chttps%3A%2F%2Frdf.metanetx.org%2Fchem%2FMNXM104928%3E%20%3Chttps%3A%2F%2Frdf.metanetx.org%2Fschema%2FchemReplacedBy%3E%20%3Fn%7D&format=json', https://www.metanetx.org/ftp/4.5/comp_xref.tsv, https://www.metanetx.org/ftp/4.5/comp_xref.tsv.md5]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-13
  against: MetaNetX/MNXref 4.5 (file headers dated 2025/08/13) via the SPARQL endpoint and the ftp/4.5 release directory / Python 3.14 standard library only / every block run in page order in one fresh directory, Try it run again alone in a fresh mktemp directory, and Try it re-run against sixteen deliberately broken copies of the helper, each of which it fails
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
MNXref's own data are **CC BY 4.0**, and content derived from an external resource may also be
subject to that resource's terms (see below).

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
- **Compartments are generic.** Every participant sits in `MNXD1`, `MNXD2` or `BOUNDARY` (external
  exchange); a transport
  reaction is the same compound on both sides in different generic compartments. Model
  compartments (BiGG `c`, `m`, …) map to `MNXC…` separately.
- **Since MNXref 4.0 the cross-references carry no evidence tag.** An external id maps to an
  MNXref id, full stop. The only qualifier left is in the TSV description column:
  `secondary/obsolete/fantasy identifier` marks model-style forms such as `keggC:M_C00008`.

## Licence and access

Open, no account, no key. The MNXref page (https://www.metanetx.org/mnxdoc/mnxref.html, read
2026-12-13) and every TSV header state:

> Except where otherwise noted, the data available from this site are licensed under a Creative
> Commons Attribution 4.0 International License. MNXref uses information on cellular
> compartments, reactions, and metabolites that is sourced from a number of external resources.
> The licensing agreements of those resources are specified in each of the downloadable files
> listed below. […] Compounds and reactions in the MNXref namespace may be identical to, or
> differ from, those in the external resource. In either case the data from MNXref may be
> considered to be subject to the original licensing restrictions of the external resource.

So a mapping that includes ids or descriptions from an external resource — KEGG and BiGG
among them, whose headers reproduce restrictive terms, but not only those — may carry that
resource's terms as well as CC BY 4.0. Read the header of the file you use, which lists each
source's licence, before redistributing a mapping.

Two routes, both public:

| Route | Use it for | Notes |
|---|---|---|
| SPARQL, `https://rdf.metanetx.org/sparql` | lookups: one id to its MNXref id and back, a reaction's participants, deprecations, a whole namespace by paging | answers in seconds; sorted queries return at most 10,000 rows, so page by key (below) |
| Files, `https://www.metanetx.org/ftp/4.5/` | the release as a whole, pinned | one directory per release (`ftp/4.5/`; `ftp/latest/` moves), every file with a `.md5` beside it; `chem_xref.tsv` is 647 MB and `chem_prop.tsv` 772 MB, and the server delivered 10–75 KB/s on 2026-12-13, so a full download can take hours |

## The helper

Every Python block below imports this file. Standard library only. `## Try it` writes its own
copy of the same code, so it runs alone; change both together.

```bash
cat > mnx.py <<'EOF'
"""MetaNetX / MNXref helpers: SPARQL lookups and verified, release-pinned files. Standard library only."""
import hashlib, http.client, json, os, tempfile, time, urllib.error, urllib.parse, urllib.request

RELEASE = "4.5"                                   # pin; the SPARQL endpoint serves the current release only
SPARQL = "https://rdf.metanetx.org/sparql"
FTP = f"https://www.metanetx.org/ftp/{RELEASE}/"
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


class Deprecated(MNXError):
    """The id is retired; .current holds every current replacement, .missing any lost branch."""
    def __init__(self, mnx_id, current, missing=()):
        if len(current) == 1 and not missing:
            msg = f"{mnx_id} is deprecated; use {current[0]}"
        else:
            msg = (f"{mnx_id} is deprecated and was split; current: {', '.join(current) or 'none'}"
                   + (f"; missing: {', '.join(missing)}" if missing else "")
                   + " (choosing among them needs the structure or name)")
        super().__init__(msg)
        self.current, self.missing = list(current), list(missing)


class ChecksumMismatch(MNXError):
    """A downloaded file's MD5 differs from the published one."""


def _open(url, data=None, accept="application/sparql-results+json", tries=4, timeout=300):
    for attempt in range(tries):
        req = urllib.request.Request(url, data=data, headers={**UA, "Accept": accept})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                if r.status != 200:
                    raise MNXError(f"HTTP {r.status} from {url}")
                state = r.headers.get("X-SQL-State")
                if state:                                  # Virtuoso anytime query: rows are partial
                    raise MNXError(f"partial result: query timed out ({state}) at {url}")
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


def sparql(query, want, optional=()):
    """Run a SELECT whose variables are `want` (name -> 'uri', 'literal' or None for either).
    Every binding must carry each non-optional variable with that type. Raises MNXError otherwise."""
    raw = _open(SPARQL, data=urllib.parse.urlencode({"query": query}).encode())
    try:
        doc = json.loads(raw)
        names, rows = doc["head"]["vars"], doc["results"]["bindings"]
    except (ValueError, KeyError, TypeError):
        raise MNXError(f"not a SPARQL JSON result: {raw[:200]!r}") from None
    if names != list(want) or not isinstance(rows, list):
        raise MNXError(f"SPARQL result has vars {names!r}, expected {list(want)}")
    out = []
    for b in rows:
        if not isinstance(b, dict) or not set(b) <= set(want):
            raise MNXError(f"malformed binding: {b!r}")
        row = {}
        for name, kind in want.items():
            v = b.get(name)
            if v is None:
                if name in optional:
                    row[name] = None
                    continue
                raise MNXError(f"binding without ?{name}: {b!r}")
            t = v.get("type") if isinstance(v, dict) else None
            if "value" not in v or t not in ("uri", "literal", "typed-literal", "bnode") or \
                    (kind == "uri" and t != "uri") or (kind == "literal" and t not in ("literal", "typed-literal")):
                raise MNXError(f"?{name} is not a {kind or 'term'}: {v!r}")
            row[name] = v["value"]
        out.append(row)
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


def _local(uri, kind=None):
    base = f"https://rdf.metanetx.org/{kind}/" if kind else "https://rdf.metanetx.org/"
    if not uri.startswith(base):
        raise MNXError(f"not a MetaNetX {kind or ''} URI: {uri!r}")
    return uri.rsplit("/", 1)[-1]


def entity(mnx_id):
    """Name, reference and deprecation of one MNXref id. Deprecated ids carry their direct replacements."""
    rows = sparql(f"SELECT ?p ?o WHERE {{ {_uri(mnx_id)} ?p ?o }}", {"p": "uri", "o": None})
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
            "replaced_by": sorted(_local(u, kind) for u in p.get(S + repl, []))}


def current(mnx_id):
    """Follow replacements to the current id(s): (current, missing). A merge gives one current id,
    a split several; `missing` lists replacement ids MetaNetX does not hold. Cycles raise MNXError."""
    found, missing, done = set(), set(), set()

    def walk(i, path):
        if i in path:
            raise MNXError(f"replacement cycle: {' -> '.join(path + [i])}")
        if i in done:
            return
        done.add(i)
        try:
            e = entity(i)
        except NotFound:
            if not path:
                raise
            missing.add(i)
            return
        if not e["deprecated"]:
            found.add(i)
        elif not e["replaced_by"]:
            raise MNXError(f"{i} is deprecated with no replacement recorded")
        for r in e["replaced_by"] if e["deprecated"] else ():
            walk(r, path + [i])

    walk(mnx_id, [])
    if not found:
        raise MNXError(f"{mnx_id}: no current replacement (missing: {sorted(missing)})")
    return sorted(found), sorted(missing)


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
    rows = sparql(f"SELECT DISTINCT ?m WHERE {{ ?m <{S}{prop}> <{curie_uri(curie)}> }}", {"m": "uri"})
    return sorted(_local(r["m"], kind) for r in rows)


def xrefs(mnx_id):
    """External ids of a current MNXref id, as prefix:id from MetaNetX's identifiers.org links."""
    e = entity(mnx_id)
    if e["deprecated"]:
        raise Deprecated(mnx_id, *current(mnx_id))
    _, prop, _ = _props(e["kind"])
    rows = sparql(f"SELECT DISTINCT ?x WHERE {{ {_uri(mnx_id)} <{S}{prop}> ?x "
                  f'FILTER(STRSTARTS(STR(?x), "https://identifiers.org/")) }}', {"x": "uri"})
    return sorted(r["x"][len("https://identifiers.org/"):] for r in rows)


def equation(mnxr):
    """Participants of a reaction: (side, coefficient, MNXM, compartment). Undirected; compartments
    are MNXD1, MNXD2 or BOUNDARY. A participant missing any field raises instead of being dropped."""
    rows = sparql(f"SELECT ?side ?part ?coef ?chem ?comp WHERE {{ VALUES ?side {{ <{S}left> <{S}right> }} "
                  f"{_uri(mnxr)} ?side ?part . OPTIONAL {{ ?part <{S}coef> ?coef }} "
                  f"OPTIONAL {{ ?part <{S}chem> ?chem }} OPTIONAL {{ ?part <{S}comp> ?comp }} }}",
                  {"side": "uri", "part": None, "coef": "literal", "chem": "uri", "comp": "uri"},
                  optional=("coef", "chem", "comp"))
    if not rows:
        entity(mnxr)                     # raises NotFound for an unknown id
        if mnxr != "EMPTY":
            raise MNXError(f"{mnxr} exists but has no participants recorded")
    out = []
    for r in rows:
        if None in (r["coef"], r["chem"], r["comp"]):
            raise MNXError(f"{mnxr}: participant {r['part']} lacks coef, chem or comp")
        out.append((r["side"][len(S):], r["coef"], _local(r["chem"], "chem"), _local(r["comp"], "comp")))
    if len(set(out)) != len(rows):
        raise MNXError(f"{mnxr}: a participant is recorded twice")
    return sorted(out)


def crosswalk(prefix, kind="chem", folder="."):
    """Every external id with this identifiers.org prefix (e.g. 'rhea', 'CHEBI', 'bigg.metabolite')
    mapped to its MNXref id(s), written to <prefix>2mnx_<kind>.tsv. Pages by key: the endpoint
    sorts at most 10,000 rows per query, so OFFSET paging fails after the first page."""
    _, prop, _ = _props(kind)
    base = f"https://identifiers.org/{prefix}:"
    where = f'?m <{S}{prop}> ?x FILTER(STRSTARTS(STR(?x), "{base}"))'
    want = {"m": "uri", "x": "uri", "k": "literal"}
    total = int(sparql(f"SELECT (COUNT(*) AS ?n) WHERE {{ {where} }}", {"n": "literal"})[0]["n"])
    rows, last = [], ""
    while True:
        batch = sparql(f'SELECT ?m ?x ?k WHERE {{ {where} BIND(CONCAT(STR(?x), " ", STR(?m)) AS ?k) '
                       f'FILTER(?k > "{last}") }} ORDER BY ?k LIMIT 10000', want)
        if not batch:
            break
        rows += [(r["x"][len(base):], _local(r["m"], kind)) for r in batch]
        last = batch[-1]["k"]
    pairs = sorted(set(rows))                      # string order: ids like glc__D are not numbers
    if len(rows) != total or len(pairs) != total:
        raise MNXError(f"expected {total} pairs, got {len(rows)} rows / {len(pairs)} distinct; endpoint changed mid-run?")
    out = os.path.join(folder, f"{prefix.replace('.', '_')}2mnx_{kind}.tsv")
    fd, tmp = tempfile.mkstemp(dir=folder, suffix=".part")
    try:
        with os.fdopen(fd, "w") as f:
            f.write(f"{prefix}\tmnx_{kind}\n")
            f.writelines(f"{a}\t{b}\n" for a, b in pairs)
        os.replace(tmp, out)
    except BaseException:
        os.path.exists(tmp) and os.remove(tmp)
        raise
    return out, pairs


def fetch_verified(name, folder="."):
    """Download a file of the pinned release beside its published MD5: a unique temp file, checked,
    then renamed into place. A cached copy is re-checked and fetched again if it no longer matches."""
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
    fd, tmp = tempfile.mkstemp(dir=folder, prefix=name + ".", suffix=".part")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(_open(FTP + name, accept="text/plain", timeout=3600))
        if md5(tmp) != want:
            raise ChecksumMismatch(f"{name}: downloaded MD5 differs from the published {want}")
        os.replace(tmp, path)
    except BaseException:
        os.path.exists(tmp) and os.remove(tmp)
        raise
    return path


def read_tsv(path, header, release=RELEASE):
    """Rows of an MNXref TSV. Requires the MetaNetX/MNXref #VERSION: line to equal `release`,
    and checks the column header and every row's width."""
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
    if version != release:
        raise MNXError(f"{path}: MNXref release {version!r}, expected {release!r}")
    if last != "#" + "\t".join(header):
        raise MNXError(f"{path}: no data rows after header {last!r}")
    return version, rows
EOF
```

`MNXError` means the request failed or the answer was not the documented shape (its subclasses
`Deprecated` and `ChecksumMismatch` name two specific cases); `NotFound` means MetaNetX has no
entity with that id. An empty list from `to_mnx` is the only "nothing
there" answer, and it is returned only for a well-formed SPARQL result with no rows.

## Releases — read the number, record it

Files are pinned: the helper downloads from the release directory `ftp/4.5/` (`RELEASE` at
the top of `mnx.py`), and `read_tsv` refuses a file whose `#VERSION:` header is missing or
different, so files from two releases cannot be mixed. The SPARQL endpoint serves the current
release only and its answers carry no release number; it was MNXref 4.5 on 2026-12-13 (file
headers dated 2025/08/13). Record the release with any mapping you keep, and when MetaNetX
publishes a newer one, re-run lookups before mixing them with pinned files.

```python
from mnx import fetch_verified, read_tsv

version, comps = read_tsv(fetch_verified("comp_xref.tsv"), ["source", "ID", "description"])
print("MNXref", version, "|", len(comps), "compartment cross-references")
```

```text
MNXref 4.5 | 215 compartment cross-references
```

`fetch_verified` downloads the published `.md5` first, writes the file to a unique temporary
name in the same directory, checks the digest (raising `ChecksumMismatch` and removing the
temporary file if it differs) and only then renames it into place. A cached file is re-checked against the current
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
never look alike. A reply whose variables, or whose value types, are not the ones the
query asked for also raises `MNXError`, and so does a Virtuoso partial result: when a query
runs past the endpoint's time limit it can return HTTP 200 with valid JSON holding only some
rows, flagged by an `X-SQL-State` header (`S1TAT`), and the helper refuses those.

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

`equation()` asks for each participant's coefficient, compound and compartment separately and
raises if any participant lacks one, so an equation is never silently short. The `entity()`
name of a reaction is its MNXref equation; `classification` (EC numbers) and
`isBalanced` are in the same record if you query them.

## Deprecated ids — merged and split, never missing

MNXref ids that were retired are still in the store with `owl:deprecated` and their
replacement(s). A merge maps several old ids to one; a split maps one old id to several.

```python
from mnx import current, entity, xrefs, Deprecated

print(entity("MNXM104928"))
print(current("MNXM104928"), "| MNXM0 ->", current("MNXM0"))
try:
    xrefs("MNXM104928")
except Deprecated as e:
    print("refused:", e, "| current:", e.current)
```

```text
{'id': 'MNXM104928', 'kind': 'chem', 'name': None, 'reference': None, 'deprecated': True, 'replaced_by': ['MNXM155776']}
(['MNXM155776'], []) | MNXM0 -> (['MNXM1104959', 'MNXM1104960', 'MNXM1104961', 'MNXM1104962', 'MNXM1104963', 'MNXM1104964'], [])
refused: MNXM104928 is deprecated; use MNXM155776 | current: ['MNXM155776']
```

A model built against an older MNXref release carries ids like these. `current()` follows the
chain and returns `(current, missing)`: when `current` holds more than one id, the old id was
split and choosing among them needs the compound's structure or name — do not take the first;
`missing` lists any replacement ids MetaNetX no longer holds, reported without discarding the
valid branches. A replacement cycle raises. `xrefs()` on a deprecated id raises `Deprecated`
with every current id and every missing branch, never a single suggested replacement for a
split. The files `chem_depr.tsv`,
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

For a complete crosswalk (every Rhea id to its `MNXR`, every ChEBI id to its `MNXM`) use
`crosswalk(prefix, kind)`. The endpoint refuses to sort more than 10,000 rows per query, so
`OFFSET` paging fails after the first page (HTTP 500, `SR353`); `crosswalk` pages on the last
key seen, checks the row count against a `COUNT`, orders ids as strings (BiGG ids such as
`glc__D` are not numbers) and names its output after the prefix.

```python
from mnx import crosswalk

path, pairs = crosswalk("rhea", "reac")
by_rhea = {}
for rh, mx in pairs:
    by_rhea.setdefault(rh, set()).add(mx)
print(path, "|", len(pairs), "pairs |", len(by_rhea), "Rhea ids |", len({m for _, m in pairs}), "MNXR ids |",
      "Rhea ids on more than one MNXR:", sum(len(v) > 1 for v in by_rhea.values()))
```

```text
./rhea2mnx_reac.tsv | 69008 pairs | 69008 Rhea ids | 17199 MNXR ids | Rhea ids on more than one MNXR: 0
```

The prefix is the identifiers.org one MetaNetX stores (`CHEBI`, `kegg.compound`,
`bigg.metabolite`, `rhea`, `kegg.reaction`, …). The same crosswalk is in `reac_xref.tsv` /
`chem_xref.tsv` with the `secondary` description column, at the download speeds noted above.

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
- **Mixing releases.** `ftp/latest/` moves; pin `ftp/<release>/` and check `#VERSION:`.
- **Treating every mapping as plain CC BY 4.0** — see Licence.

## Try it

**Data.** MetaNetX/MNXref 4.5, live: the public SPARQL endpoint `https://rdf.metanetx.org/sparql`
and `comp_xref.tsv` with its published MD5 from the release directory
`https://www.metanetx.org/ftp/4.5/`. No account. MNXref's own data are CC BY 4.0; mappings
derived from external resources (the ChEBI, KEGG, HMDB, BiGG, Rhea and compartment ids used
here) may also carry those resources' terms, listed in each file's header
(https://www.metanetx.org/mnxdoc/mnxref.html). Records: ADP by ChEBI, KEGG, HMDB and BiGG id,
the five LDH participants by ChEBI id, L-lactate dehydrogenase by its four Rhea ids, the
deprecated ids `MNXM104928` (merged) and `MNXM0` (split), and BiGG's compartments. Last
confirmed reachable 2026-12-13.

**Run.** Standard library only; paste into a terminal.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > mnx.py <<'EOF'
"""MetaNetX / MNXref helpers: SPARQL lookups and verified, release-pinned files. Standard library only."""
import hashlib, http.client, json, os, tempfile, time, urllib.error, urllib.parse, urllib.request

RELEASE = "4.5"                                   # pin; the SPARQL endpoint serves the current release only
SPARQL = "https://rdf.metanetx.org/sparql"
FTP = f"https://www.metanetx.org/ftp/{RELEASE}/"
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


class Deprecated(MNXError):
    """The id is retired; .current holds every current replacement, .missing any lost branch."""
    def __init__(self, mnx_id, current, missing=()):
        if len(current) == 1 and not missing:
            msg = f"{mnx_id} is deprecated; use {current[0]}"
        else:
            msg = (f"{mnx_id} is deprecated and was split; current: {', '.join(current) or 'none'}"
                   + (f"; missing: {', '.join(missing)}" if missing else "")
                   + " (choosing among them needs the structure or name)")
        super().__init__(msg)
        self.current, self.missing = list(current), list(missing)


class ChecksumMismatch(MNXError):
    """A downloaded file's MD5 differs from the published one."""


def _open(url, data=None, accept="application/sparql-results+json", tries=4, timeout=300):
    for attempt in range(tries):
        req = urllib.request.Request(url, data=data, headers={**UA, "Accept": accept})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                if r.status != 200:
                    raise MNXError(f"HTTP {r.status} from {url}")
                state = r.headers.get("X-SQL-State")
                if state:                                  # Virtuoso anytime query: rows are partial
                    raise MNXError(f"partial result: query timed out ({state}) at {url}")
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


def sparql(query, want, optional=()):
    """Run a SELECT whose variables are `want` (name -> 'uri', 'literal' or None for either).
    Every binding must carry each non-optional variable with that type. Raises MNXError otherwise."""
    raw = _open(SPARQL, data=urllib.parse.urlencode({"query": query}).encode())
    try:
        doc = json.loads(raw)
        names, rows = doc["head"]["vars"], doc["results"]["bindings"]
    except (ValueError, KeyError, TypeError):
        raise MNXError(f"not a SPARQL JSON result: {raw[:200]!r}") from None
    if names != list(want) or not isinstance(rows, list):
        raise MNXError(f"SPARQL result has vars {names!r}, expected {list(want)}")
    out = []
    for b in rows:
        if not isinstance(b, dict) or not set(b) <= set(want):
            raise MNXError(f"malformed binding: {b!r}")
        row = {}
        for name, kind in want.items():
            v = b.get(name)
            if v is None:
                if name in optional:
                    row[name] = None
                    continue
                raise MNXError(f"binding without ?{name}: {b!r}")
            t = v.get("type") if isinstance(v, dict) else None
            if "value" not in v or t not in ("uri", "literal", "typed-literal", "bnode") or \
                    (kind == "uri" and t != "uri") or (kind == "literal" and t not in ("literal", "typed-literal")):
                raise MNXError(f"?{name} is not a {kind or 'term'}: {v!r}")
            row[name] = v["value"]
        out.append(row)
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


def _local(uri, kind=None):
    base = f"https://rdf.metanetx.org/{kind}/" if kind else "https://rdf.metanetx.org/"
    if not uri.startswith(base):
        raise MNXError(f"not a MetaNetX {kind or ''} URI: {uri!r}")
    return uri.rsplit("/", 1)[-1]


def entity(mnx_id):
    """Name, reference and deprecation of one MNXref id. Deprecated ids carry their direct replacements."""
    rows = sparql(f"SELECT ?p ?o WHERE {{ {_uri(mnx_id)} ?p ?o }}", {"p": "uri", "o": None})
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
            "replaced_by": sorted(_local(u, kind) for u in p.get(S + repl, []))}


def current(mnx_id):
    """Follow replacements to the current id(s): (current, missing). A merge gives one current id,
    a split several; `missing` lists replacement ids MetaNetX does not hold. Cycles raise MNXError."""
    found, missing, done = set(), set(), set()

    def walk(i, path):
        if i in path:
            raise MNXError(f"replacement cycle: {' -> '.join(path + [i])}")
        if i in done:
            return
        done.add(i)
        try:
            e = entity(i)
        except NotFound:
            if not path:
                raise
            missing.add(i)
            return
        if not e["deprecated"]:
            found.add(i)
        elif not e["replaced_by"]:
            raise MNXError(f"{i} is deprecated with no replacement recorded")
        for r in e["replaced_by"] if e["deprecated"] else ():
            walk(r, path + [i])

    walk(mnx_id, [])
    if not found:
        raise MNXError(f"{mnx_id}: no current replacement (missing: {sorted(missing)})")
    return sorted(found), sorted(missing)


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
    rows = sparql(f"SELECT DISTINCT ?m WHERE {{ ?m <{S}{prop}> <{curie_uri(curie)}> }}", {"m": "uri"})
    return sorted(_local(r["m"], kind) for r in rows)


def xrefs(mnx_id):
    """External ids of a current MNXref id, as prefix:id from MetaNetX's identifiers.org links."""
    e = entity(mnx_id)
    if e["deprecated"]:
        raise Deprecated(mnx_id, *current(mnx_id))
    _, prop, _ = _props(e["kind"])
    rows = sparql(f"SELECT DISTINCT ?x WHERE {{ {_uri(mnx_id)} <{S}{prop}> ?x "
                  f'FILTER(STRSTARTS(STR(?x), "https://identifiers.org/")) }}', {"x": "uri"})
    return sorted(r["x"][len("https://identifiers.org/"):] for r in rows)


def equation(mnxr):
    """Participants of a reaction: (side, coefficient, MNXM, compartment). Undirected; compartments
    are MNXD1, MNXD2 or BOUNDARY. A participant missing any field raises instead of being dropped."""
    rows = sparql(f"SELECT ?side ?part ?coef ?chem ?comp WHERE {{ VALUES ?side {{ <{S}left> <{S}right> }} "
                  f"{_uri(mnxr)} ?side ?part . OPTIONAL {{ ?part <{S}coef> ?coef }} "
                  f"OPTIONAL {{ ?part <{S}chem> ?chem }} OPTIONAL {{ ?part <{S}comp> ?comp }} }}",
                  {"side": "uri", "part": None, "coef": "literal", "chem": "uri", "comp": "uri"},
                  optional=("coef", "chem", "comp"))
    if not rows:
        entity(mnxr)                     # raises NotFound for an unknown id
        if mnxr != "EMPTY":
            raise MNXError(f"{mnxr} exists but has no participants recorded")
    out = []
    for r in rows:
        if None in (r["coef"], r["chem"], r["comp"]):
            raise MNXError(f"{mnxr}: participant {r['part']} lacks coef, chem or comp")
        out.append((r["side"][len(S):], r["coef"], _local(r["chem"], "chem"), _local(r["comp"], "comp")))
    if len(set(out)) != len(rows):
        raise MNXError(f"{mnxr}: a participant is recorded twice")
    return sorted(out)


def crosswalk(prefix, kind="chem", folder="."):
    """Every external id with this identifiers.org prefix (e.g. 'rhea', 'CHEBI', 'bigg.metabolite')
    mapped to its MNXref id(s), written to <prefix>2mnx_<kind>.tsv. Pages by key: the endpoint
    sorts at most 10,000 rows per query, so OFFSET paging fails after the first page."""
    _, prop, _ = _props(kind)
    base = f"https://identifiers.org/{prefix}:"
    where = f'?m <{S}{prop}> ?x FILTER(STRSTARTS(STR(?x), "{base}"))'
    want = {"m": "uri", "x": "uri", "k": "literal"}
    total = int(sparql(f"SELECT (COUNT(*) AS ?n) WHERE {{ {where} }}", {"n": "literal"})[0]["n"])
    rows, last = [], ""
    while True:
        batch = sparql(f'SELECT ?m ?x ?k WHERE {{ {where} BIND(CONCAT(STR(?x), " ", STR(?m)) AS ?k) '
                       f'FILTER(?k > "{last}") }} ORDER BY ?k LIMIT 10000', want)
        if not batch:
            break
        rows += [(r["x"][len(base):], _local(r["m"], kind)) for r in batch]
        last = batch[-1]["k"]
    pairs = sorted(set(rows))                      # string order: ids like glc__D are not numbers
    if len(rows) != total or len(pairs) != total:
        raise MNXError(f"expected {total} pairs, got {len(rows)} rows / {len(pairs)} distinct; endpoint changed mid-run?")
    out = os.path.join(folder, f"{prefix.replace('.', '_')}2mnx_{kind}.tsv")
    fd, tmp = tempfile.mkstemp(dir=folder, suffix=".part")
    try:
        with os.fdopen(fd, "w") as f:
            f.write(f"{prefix}\tmnx_{kind}\n")
            f.writelines(f"{a}\t{b}\n" for a, b in pairs)
        os.replace(tmp, out)
    except BaseException:
        os.path.exists(tmp) and os.remove(tmp)
        raise
    return out, pairs


def fetch_verified(name, folder="."):
    """Download a file of the pinned release beside its published MD5: a unique temp file, checked,
    then renamed into place. A cached copy is re-checked and fetched again if it no longer matches."""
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
    fd, tmp = tempfile.mkstemp(dir=folder, prefix=name + ".", suffix=".part")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(_open(FTP + name, accept="text/plain", timeout=3600))
        if md5(tmp) != want:
            raise ChecksumMismatch(f"{name}: downloaded MD5 differs from the published {want}")
        os.replace(tmp, path)
    except BaseException:
        os.path.exists(tmp) and os.remove(tmp)
        raise
    return path


def read_tsv(path, header, release=RELEASE):
    """Rows of an MNXref TSV. Requires the MetaNetX/MNXref #VERSION: line to equal `release`,
    and checks the column header and every row's width."""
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
    if version != release:
        raise MNXError(f"{path}: MNXref release {version!r}, expected {release!r}")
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

def raises(exc, fn, *args):
    try:
        fn(*args)
    except exc as e:
        return e
    except Exception as e:
        raise SystemExit(f"FAIL: {fn.__name__}{args} raised {type(e).__name__}: {e}, expected {exc.__name__}")
    raise SystemExit(f"FAIL: {fn.__name__}{args} returned instead of raising {exc.__name__}")

# 1. Each external id maps to exactly the expected set of MNXref ids.
expect = {"chebi:456216": ["MNXM40333"], "kegg.compound:C00008": ["MNXM40333"],
          "hmdb:HMDB0001341": ["MNXM40333"], "bigg.metabolite:adp": ["MNXM40333"],
          "chebi:16651": ["MNXM1371363"], "chebi:57540": ["MNXM8"], "chebi:15361": ["MNXM23"],
          "chebi:57945": ["MNXM10"], "chebi:15378": ["MNXM1"], "chebi:999999999": []}
for curie, ids in expect.items():
    got = mnx.to_mnx(curie)
    check(got == ids, f"{curie} -> {got}")
adp = mnx.entity("MNXM40333")
check(adp["name"] == "ADP" and not adp["deprecated"], "MNXM40333 is ADP and current")
refs = mnx.xrefs("MNXM40333")
check({"CHEBI:456216", "kegg.compound:C00008", "bigg.metabolite:adp"} <= set(refs) and len(refs) == len(set(refs)),
      "its xrefs include the ids it was found by, without duplicates")

# 2. A Rhea reaction: four directional ids, one undirected MNXref reaction, exact participants.
for rhea in (23444, 23445, 23446, 23447):
    got = mnx.to_mnx(f"rhea:{rhea}", "reac")
    check(got == ["MNXR101040"], f"RHEA:{rhea} -> {got}")
parts = mnx.equation("MNXR101040")
check(parts == [("left", "1", "MNXM1", "MNXD1"), ("left", "1", "MNXM10", "MNXD1"), ("left", "1", "MNXM23", "MNXD1"),
                ("right", "1", "MNXM1371363", "MNXD1"), ("right", "1", "MNXM8", "MNXD1")],
      "MNXR101040 = H(+) + NADH + pyruvate | (S)-lactate + NAD(+), coefficients 1, all in MNXD1")

# 3. Deprecated ids resolve; they are never 'missing'.
old = mnx.entity("MNXM104928")
check(old["deprecated"] and old["replaced_by"] == ["MNXM155776"], "MNXM104928 is deprecated -> MNXM155776")
check(mnx.current("MNXM104928") == (["MNXM155776"], []), "current() follows the merge")
split, gone = mnx.current("MNXM0")
check(len(split) > 1 and gone == [], f"MNXM0 was split into {len(split)} current ids")
e = raises(mnx.Deprecated, mnx.xrefs, "MNXM104928")
check(e.current == ["MNXM155776"] and e.missing == [], "xrefs of a deprecated id raises Deprecated naming its replacement")
e = raises(mnx.Deprecated, mnx.xrefs, "MNXM0")
check(e.current == split and all(i in str(e) for i in split) and "split" in str(e),
      "xrefs of a split id raises Deprecated naming every current id, not one")
raises(mnx.NotFound, mnx.entity, "MNXM999999999")
check(True, "an unknown MNX id raises NotFound")

# 4. A release-pinned, verified file.
version, rows = mnx.read_tsv(mnx.fetch_verified("comp_xref.tsv"), ["source", "ID", "description"])
comp = {}
for r in rows:
    comp.setdefault(r["source"], set()).add(r["ID"])
check(version == mnx.RELEASE, f"comp_xref.tsv is MNXref {version}")
check(comp.get("bigg.compartment:c") == {"MNXC3"} and comp.get("bigg.compartment:m") == {"MNXC4"},
      "BiGG c -> MNXC3 (cytoplasm), m -> MNXC4 (mitochondrion), each uniquely")
check(not any(n.endswith(".part") for n in os.listdir(".")), "no partial download left behind")
for name, text in (("bad_header.tsv", "#VERSION:   4.5\n#src\tID\tdesc\na\tb\tc\n"),
                   ("bad_width.tsv", "#VERSION:   4.5\n#source\tID\tdescription\na\tb\n"),
                   ("no_version.tsv", "#source\tID\tdescription\na\tb\tc\n")):
    with open(name, "w") as f:
        f.write(text)
    e = raises(mnx.MNXError, mnx.read_tsv, name, ["source", "ID", "description"])
    check(("header" in str(e)) if name == "bad_header.tsv" else ("columns" in str(e)) if name == "bad_width.tsv"
          else ("release" in str(e)), f"read_tsv refuses {name}: {e}")

# 5. Failures are errors, never empty answers (stubbed transport).
real_open = mnx._open
try:
    for bad, why in ((b"<html>busy</html>", "not a SPARQL JSON"),
                     (b'{"head":{"vars":["unexpected"]},"results":{"bindings":[]}}', "has vars"),
                     (b'{"head":{"vars":["m"]},"results":{"bindings":[{"m":{"type":"literal","value":"https://rdf.metanetx.org/chem/MNXM1"}}]}}', "is not a uri"),
                     (b'{"head":{"vars":["m"]},"results":{"bindings":[{}]}}', "without ?m")):
        mnx._open = lambda *a, _b=bad, **k: _b
        e = raises(mnx.MNXError, mnx.to_mnx, "chebi:456216")
        check(why in str(e), f"malformed reply -> MNXError ({why})")
    dup = ('{"head":{"vars":["side","part","coef","chem","comp"]},"results":{"bindings":['
           + ",".join('{"side":{"type":"uri","value":"%sleft"},"part":{"type":"bnode","value":"b%d"},'
                      '"coef":{"type":"literal","value":"1"},"chem":{"type":"uri","value":"https://rdf.metanetx.org/chem/MNXM1"},'
                      '"comp":{"type":"uri","value":"https://rdf.metanetx.org/comp/MNXD1"}}' % (mnx.S, n) for n in (1, 2))
           + ']}}').encode()
    mnx._open = lambda *a, **k: dup
    e = raises(mnx.MNXError, mnx.equation, "MNXR101040")
    check("recorded twice" in str(e), "a participant recorded twice raises MNXError")
    mnx._open = real_open

    class Partial:
        status, headers = 206, {}
        def __enter__(self): return self
        def __exit__(self, *a): return False
        def read(self): return b'{"head":{"vars":["m"]},"results":{"bindings":[]}}'
    real_urlopen = mnx.urllib.request.urlopen
    mnx.urllib.request.urlopen = lambda *a, **k: Partial()
    try:
        e = raises(mnx.MNXError, mnx.to_mnx, "chebi:456216")
        check("HTTP 206" in str(e), "an HTTP 206 reply raises MNXError instead of reading as 'not mapped'")

        class TimedOut(Partial):
            status, headers = 200, {"X-SQL-State": "S1TAT"}
        mnx.urllib.request.urlopen = lambda *a, **k: TimedOut()
        e = raises(mnx.MNXError, mnx.to_mnx, "chebi:456216")
        check("partial result" in str(e), "a Virtuoso partial result (X-SQL-State) raises instead of returning rows")
    finally:
        mnx.urllib.request.urlopen = real_urlopen

    mnx._open = lambda url, *a, **k: (b"0" * 32 + b"  comp_prop.tsv\n") if url.endswith(".md5") else b"tampered"
    raises(mnx.ChecksumMismatch, mnx.fetch_verified, "comp_prop.tsv")
    check(not os.path.exists("comp_prop.tsv") and not any(n.endswith(".part") for n in os.listdir(".")),
          "a digest mismatch raises ChecksumMismatch and leaves no file")
finally:
    mnx._open = real_open

print(f"observed: MNXref {version} (comp_xref.tsv header); ADP has {len(refs)} identifiers.org xrefs; "
      f"MNXM0 split into {len(split)} ids")
print("all checks passed")
EOF
python3 -I -B tryit.py
```

**Expect.** Invariants — a failure means the skill is wrong:

- Each of ten external ids maps to exactly its expected set of MNXref ids: four ADP ids to
  `MNXM40333` alone, the five LDH participants each to one id, and an unused ChEBI id to `[]`.
- All four Rhea ids for L-lactate dehydrogenase map to `MNXR101040` alone, and its equation is
  exactly H(+) + NADH + pyruvate on the left and (S)-lactate + NAD(+) on the right,
  coefficient 1 each, all in `MNXD1`, with no participant twice.
- `MNXM104928` resolves to `MNXM155776`; `MNXM0` resolves to several current ids with none
  missing; cross-references of a deprecated id raise `Deprecated` naming the replacement, and of
  a split id naming every current id; an unknown MNX id raises `NotFound`.
- `comp_xref.tsv` from `ftp/4.5/` passes its MD5 and carries `#VERSION: 4.5`; BiGG `c` maps
  to `MNXC3` alone and `m` to `MNXC4` alone.
- A wrong column header, a short row and a missing `#VERSION:` each raise with that reason;
  four malformed SPARQL replies (not JSON, wrong variables, a literal where a URI belongs, a
  missing variable) each raise `MNXError` with that reason, as do a duplicated participant, an
  HTTP 206 reply and a Virtuoso partial result (`X-SQL-State` header); a tampered download raises
  `ChecksumMismatch` and leaves no file. A test that hits any other error fails.

Observed on 2026-12-13, MNXref 4.5 — drift to investigate, not failure: 25 identifiers.org
cross-references for ADP; `MNXM0` split into 6 ids.

```text
...
ok   a digest mismatch raises ChecksumMismatch and leaves no file
observed: MNXref 4.5 (comp_xref.tsv header); ADP has 25 identifiers.org xrefs; MNXM0 split into 6 ids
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
