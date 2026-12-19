---
name: oma-browser
description: Ask OMA (omabrowser.org, CC BY 4.0, no key) whether a gene has an orthologue in another species and whether it is one-to-one — pairwise orthologue calls carrying OMA's own relation type, hierarchical orthologous groups (HOGs) read at a taxonomic level you name, strict one-per-species OMA groups, whole species-pair tables with pagination followed, and the release species file pinned by checksum.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, orthology, comparative, model-organisms, taxonomy]
covers: [oma, oma browser, orthologous matrix, orthology, ortholog, orthologue, paralog, paralogue, co-ortholog, hog, hierarchical orthologous group, oma group, strict orthologous group, one to one ortholog, gene family, gene tree, species tree, comparative genomics, cross-species, model organism, human mouse ortholog, zebrafish, drosophila, yeast, arabidopsis, orthoxml, taxonomic level, ancestral gene, sib, swiss institute of bioinformatics]
papers: [PMID:37962356, PMID:33174605, PMID:23342000, PMID:31235654]
access: [open]
datasets: ["https://omabrowser.org/api/version/", "https://omabrowser.org/api/protein/P04637/orthologs/", "https://omabrowser.org/api/genome/RATNO/", "https://omabrowser.org/api/group/1458663/", "https://omabrowser.org/api/hog/HOG:F0782425/members/?level=Euteleostomi", "https://omabrowser.org/api/pairs/HUMAN/YEAST/", "https://zenodo.org/api/records/23757651", "https://zenodo.org/records/23757651/files/oma-species.txt"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-19
  against: OMA Browser release All.May2026, REST API 1.11 (omabrowser.org/api) and Zenodo record 23757651 (version All.May2026.2) / Python 3.14.6 standard library only / macOS 27.2. Every live reply was fetched over IPv4 because this host's IPv6 route to Cloudflare and Zenodo was down for the whole session — see "What this page could not verify".
  executed: 8
  unverified: 0
---

# OMA — is there an orthologue in that species, and is it one-to-one?

OMA ("Orthologous MAtrix", run by the SIB Swiss Institute of Bioinformatics and the University
of Lausanne) publishes its own orthology inference over complete genomes from bacteria to
vertebrates, in three forms: a pairwise orthologue call carrying a relation type, a
hierarchical orthologous group defined at a taxonomic level, and a strict one-gene-per-species
group. The method is set out in the papers cited at the end; this page documents what the
service returns. Release **All.May2026** covers **2,983 genomes** (measured 2026-12-19 from the
release species file, below). The REST API needs no key, no account and no agreement, and OMA's
data is **CC BY 4.0**.

This page is built around one question: *my gene does X in human — is there an orthologue in the
organism I can experiment on, and is it the only one?* That question has a bad failure mode, and
designing against it is most of what this page does:

> **"This gene has no orthologue in that species" is a claim about biology.** A wrong species
> code, a request that failed, a non-main isoform, or a server error must never be reported as
> one. Every function here either answers with a verdict from a closed set or raises.

What OMA adds next to the registry's other cross-species skills. `ensembl` serves Compara's
orthologues, computed from gene trees, for the species in an Ensembl division; that skill owns
Compara's relation types and its division boundaries, and this page does not restate them.
`alliance-genome` serves the model-organism databases' consensus orthology, with each
prediction method's evidence. `uniprot` serves cross-references, and `interpro` serves domain
families, which are homology but not orthology. What OMA adds is an independent inference over
one set of genomes spanning bacteria, archaea and eukaryotes — 2,983 of them in this release —
so a comparison that crosses the boundary of any single Ensembl division, or reaches a species
no model-organism database covers, is answerable here and often not elsewhere. Where two of
these resources disagree about a gene, that disagreement is the finding; do not pick the
convenient one.

## Terms of use and access

**Licence: CC BY 4.0, for OMA's own orthology data.** Four statements agree, and three of them
were read where the data is served rather than in the paper:

- **OMA's Terms of Use page** — *"Unless otherwise noted, OMA data is licensed under Creative
  Commons Attribution License CC BY 4.0. The software tool OMA Standalone for user-side
  orthology inference is licensed under the Mozilla Public License 2.0."* Read 2026-12-19 from
  the Internet Archive snapshot of `https://omabrowser.org/oma/terms_of_use/` taken 2026-02-16,
  and from the snapshot taken 2023-07-21, where the sentence is identical. The live page
  answers an automated client with Cloudflare's JavaScript challenge (see below).
- **The homepage's own machine-readable metadata**, read live from `omabrowser.org` on
  2026-12-19: a schema.org `DataCatalog` for version `All.May2026` carrying
  `license: https://creativecommons.org/licenses/by/4.0/`, and the same licence on each of the
  three datasets it lists — the HOGs, the OMA Groups and the pairwise orthologues.
- **Zenodo**, where the release files are actually served: all **16** version records, from
  `All.May2016` to `All.May2026.2`, carry `"license": {"id": "cc-by-4.0"}` (read 2026-12-19).
- **The NAR 2024 database paper** (PMID 37962356), data-availability statement: *"OMA is
  licensed under a Creative Commons Attribution License CC-BY 4.0."*

The homepage HTML, both Terms of Use snapshots and the Zenodo record metadata were each searched
for `CC BY-NC`, `CC-BY-NC`, `NonCommercial`, `non-commercial`, `ShareAlike` and `CC BY-SA`: zero
matches in any of them. Commercial use is allowed.

**Two further conditions come from the Terms of Use page and not from the licence**, and a
reader who has only seen the paper will not know them:

- *"We do not authorize the use of our name, logos and other branding of OMA. OMA must not be
  associated with any publicity or business promotion, without our prior written approval."*
- Fair use: *"There are no restrictions on the interactive use of the OMA browser by individual
  users. For programmatic access to the OMA browser, please refer to the documentation on how
  to link and programmatically access the OMA browser."* No rate limit is published and no
  rate-limit header is sent; 25 consecutive requests on 2026-12-19 all returned 200 and no 429
  was observed, so the limit is unknown. Treat 429 as retryable, and keep programmatic use
  modest.

### The sequences are not covered by that grant, and the relation calls are

OMA states the carve-out itself, in the same words on the Terms of Use page (*"Exclusions"*) and
in the paper: *"Some underlying sequences and annotations may be subject to third-party rights.
Users of the OMA data are solely responsible for establishing the nature of and complying with
any such intellectual property restrictions."*

What that means in practice, as far as it can be established from OMA's own surfaces:

| Part of a reply | What OMA says about it |
|---|---|
| `rel_type`, `oma_group`, `oma_hog_id`, `distance`, `score`, HOG and group membership | OMA's own inference. The schema.org catalogue attaches CC BY 4.0 to exactly these products (HOGs, OMA Groups, pairwise orthologues). Redistribute with attribution. |
| `sequence`, `cdna`, and the `oma-seqs.fa.gz` / `oma-cds.fa.gz` / `oma-3di.fa.gz` release files | Came from somebody else. OMA's Exclusions clause puts the duty of establishing the terms on you. No per-sequence licence field exists anywhere in the API or the files. |
| `canonicalid`, `xref`, GO annotations | Identifiers and annotations from the same upstreams; the same clause covers "annotations". |

**Which third parties.** The release file `oma-species.txt` names, per genome, the source its
sequences came from. Measured on 2026-12-19 across all 2,983 genomes: **27 distinct sources**,
the largest being EBI (834 genomes), GenomeReviews (521), EnsemblGenomes (494), NCBI (431),
Genbank (326), Ensembl (137), RefSeq (124) and JGI (65), with a long tail including WormBase,
Phytozome, VectorBase, DictyBase, modENCODE, SilkDB, CottonGen and the Broad Institute. That
file is how you find out whose terms apply to a particular genome's sequences; it is the first
thing to fetch under *Get the files*.

**What follows for a reader.** Publishing OMA's orthology calls, with attribution, is what the
licence plainly permits. Re-publishing OMA's sequences in bulk is the case the Exclusions clause
is about, and this page cannot tell you it is safe — see *What this page could not verify*. The
helper below never requests sequence unless you ask for it: `protein()` fetches a full record
because that is the only shape the endpoint serves, but every other call reads records without
sequence.

**Cite.** Altenhoff AM, Warwick Vesztrocy A, Bernard C, et al. *Nucleic Acids Res*
2024;52:D513–D521 (PMID 37962356), and state the release — `All.May2026` here — because
orthology calls change between releases.

## Orthologue, paralogue, HOG, OMA group — what OMA means by each

These words are used loosely in conversation and precisely by OMA. Conflating them
produces answers that are confidently wrong, so this section defines what each call returns
and at what level. Every number below was measured on 2026-12-19 for one gene, human p53
(UniProt **P04637**, OMA **HUMAN31534** / `P53_HUMAN`).

**Orthologue** — two genes in two species whose last common ancestor was a *speciation*.
**Paralogue** — last common ancestor was a *duplication*. OMA's `/orthologs/` endpoint returns
orthologues only; it never returns paralogues, so an in-species duplicate will not appear and
"my gene's closest relative in that species" is a different question from "my gene's
orthologue in that species".

**The relation type is about counts on both sides, not about confidence.** `rel_type` reads
*query:target* and takes one of exactly four values. For p53 against its 157 orthologues, 130
were `1:1` and 27 were `1:n`; across the 3,124 human-to-yeast pairs all four appeared —
`m:n` 1,083, `1:1` 1,073, `m:1` 758, `1:n` 210.

| value | means |
|---|---|
| `1:1` | one gene on each side — a **one-to-one orthologue**, the only case where "the orthologue" is a well-formed phrase |
| `1:n` | one query gene, several target genes — the target lineage duplicated. The targets are **co-orthologues** of the query, and of each other they are paralogues |
| `m:1` | several query genes, one target gene — the query lineage duplicated |
| `m:n` | both lineages duplicated |

A one-to-one call is not a claim of equivalent function; it is a claim about the shape of the
gene history. And `1:1` is a property of the *pair in that release*, not of the gene: human p53
is `1:1` with mouse `MOUSE05660` and with *Rattus norvegicus* `RATNO03077`, and `1:n` with two
zebrafish genes.

**The value is directional, and the direction was checked by mirroring.** On `/pairs/{a}/{b}/`
it reads `entry_1:entry_2`, the same way it reads query-to-target on `/orthologs/`.
`HUMAN45628`/`YEAST00002` is `m:1` on the human-to-yeast table, and asking `YEAST00002` for its
own orthologues returns two human genes — `HUMAN45628` among them — both typed `1:n` (measured
2026-12-19). Reading it the other way round inverts every duplication claim you make from it,
so the `Try it` block asserts the mirror rather than trusting the convention.

**HOG (hierarchical orthologous group)** — a set of genes descended from a single ancestral
gene **at a stated taxonomic level**. HOG ids are hierarchical: `HOG:F0782425` is p53's root
HOG, and `HOG:F0782425.2c.7a` is the sub-HOG the human gene sits in. **Two things about HOGs
are the usual source of wrong answers:**

- **A HOG has no single size — asking for one without naming a level gets you a sub-HOG.** With
  no `level`, OMA answered for `HOG:F0782425.2c.7a` at **Primates**: 25 members in 23 species.
  At `Mammalia` it answered 101 members in 83 species, and at the root, `Euteleostomi`, **130
  members in 108 species**. Taking the default and calling it "p53's HOG" understates it
  fivefold.
- **Asking above the sub-HOG changes the id in the reply.** At `Mammalia` and `Euteleostomi`
  the reply's `hog_id` came back as `HOG:F0782425`, without the `.2c.7a` suffix. Read the
  `hog_id` and `level` out of the reply; never assume the request's values.

**A HOG can hold several genes from one species.** At Primates, p53's HOG held 25 members
across 23 species: *Aotus nancymaae* contributed three (`AOTNA15067`, `AOTNA17725`,
`AOTNA32936`). Those three are paralogues of one another inside one HOG, which is exactly what
makes a HOG a gene family and not a one-per-species set.

**OMA group (also "strict orthologous group")** — a clique in which every member is a pairwise
orthologue of every other, with **at most one gene per species**. p53's group, 1458663, had
**88 members in 88 distinct species** — one each, confirmed — and those 88 members sat in **14
different HOGs**. So:

> An OMA group is not a HOG, and neither is "the orthologues of this gene". They are three
> different sets with three different rules, and for p53 they had 88, 130 and 157 members.

Groups are the conservative object: one gene per species, every pair an orthologue, which is
what makes them usable as phylogenetic markers. They are also *smaller* and they drop genes —
*Drosophila melanogaster* is in OMA with 30,719 entries and is not in p53's group.

**When to reach for which.**

| Question | Call |
|---|---|
| Is there an orthologue of this gene in that species, and is it one-to-one? | `ortholog_in` |
| Which genes descend from this gene's ancestor at clade X? | `hog_members` with an explicit level |
| Give me a one-gene-per-species set for a phylogeny | `oma_group` |
| Every orthologue pair between two genomes, for a whole-dataset join | `pairs` |

## Set up

The helper is standard-library Python. Save it once; the blocks below import it.

```bash
cat > oma.py <<'PYEOF'
"""OMA Browser (omabrowser.org) client: pairwise orthologue calls with their relation type,
HOG membership at a named taxonomic level, OMA groups, whole species-pair tables and the
release species file. Standard library only. OMA's orthology data: CC BY 4.0."""
import hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request

API = "https://omabrowser.org/api"
ZENODO = "https://zenodo.org/api/records"
UA = {"User-Agent": "heurekaskills-oma/1.0 (python urllib)"}
TRIES, TIMEOUT, MAX_JSON, MAX_FILE = 4, 30, 512 * 2**20, 2 * 2**30
REL_TYPES = {"1:1", "1:n", "m:1", "m:n"}          # every value seen in All.May2026
OMAID = re.compile(r"[A-Z0-9]{5}[0-9]{5,}")       # HUMAN31534; SALSA120216 in a big genome
HOGID = re.compile(r"HOG:[A-Z]?[0-9]{7}(\.[0-9a-z]+)*")


def _within(hog, ancestor):
    """True when `hog` is `ancestor` or one of its sub-HOGs. A plain startswith would also accept
    HOG:F07824251 under HOG:F0782425, so the boundary has to be the dot."""
    return hog == ancestor or hog.startswith(ancestor + ".")


class OmaError(Exception):
    """The service failed, or answered with something this helper does not recognise.
    Never a statement about orthology."""


class NotFound(OmaError):
    """OMA's JSON 404: the identifier is not in this release. Says nothing about orthologues."""


class AmbiguousId(OmaError):
    """OMA refused the identifier because it matches more than one entry — a gene symbol."""


def _no_dupes(pairs):
    d = {}
    for k, v in pairs:
        if k in d:
            raise OmaError(f"duplicate JSON key {k!r}")
        d[k] = v
    return d


def _bad_constant(c):
    raise OmaError(f"non-JSON number {c}")


def _read(req, cap):
    """One request. Returns (body, headers), checked against Content-Length and the cap."""
    with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
        if r.status != 200:
            raise OmaError(f"HTTP {r.status}")
        n = r.headers.get("Content-Length")
        if n is not None:
            if not (n.isascii() and n.isdigit()):
                raise OmaError(f"bad Content-Length {n!r}")
            n = int(n)
            if n > cap:
                raise OmaError(f"body of {n} bytes is over the {cap}-byte cap")
        body = r.read(cap + 1)
        if len(body) > cap:
            raise OmaError(f"body over the {cap}-byte cap")
        if n is not None and len(body) != n:
            raise OmaError(f"short body: {len(body)} of {n} bytes")
        return body, r.headers


def _detail(raw, ctype):
    """OMA's error bodies are JSON objects with a 'detail' string. Anything else (Cloudflare's
    challenge page, the server's own HTML 500) is not an OMA answer at all."""
    if ctype != "application/json":
        return None
    try:
        d = json.loads(raw)
    except ValueError:
        return None
    return d.get("detail") if isinstance(d, dict) and isinstance(d.get("detail"), str) else None


def get(path, params=None, base=API):
    """GET a JSON endpoint. Returns (object, headers).

    A 404 carrying OMA's JSON 'detail' is NotFound (or AmbiguousId); every other failure —
    5xx, 403, an HTML body under any status, an empty body, a truncated body, a bare null —
    raises OmaError. Nothing here can return an empty result for a failed request."""
    # A path may already carry a query string — that is how a rel="next" URL arrives — so the
    # trailing-slash rule is checked on the path part only.
    if base == API and not path.split("?")[0].endswith("/"):
        raise ValueError(f"OMA API paths end in a slash; {path!r} would be answered with a 301")
    if params and "?" in path:
        raise ValueError(f"{path!r} already has a query string; pass params or a query, not both")
    url = base + path + ("?" + urllib.parse.urlencode(params) if params else "")
    last = None
    for i in range(TRIES):
        req = urllib.request.Request(url, headers={**UA, "Accept": "application/json"})
        try:
            raw, h = _read(req, MAX_JSON)
            ctype = (h.get("Content-Type") or "").split(";")[0].strip()
            if ctype != "application/json":
                raise OmaError(f"content type {ctype!r}, not application/json, from {url}")
            if not raw.strip() or raw.startswith(b"\xef\xbb\xbf"):
                raise OmaError(f"empty body or BOM from {url}")
            obj = json.loads(raw, object_pairs_hook=_no_dupes, parse_constant=_bad_constant)
            if not isinstance(obj, (dict, list)):
                raise OmaError(f"reply is {type(obj).__name__}, not an object or a list, from {url}")
            return obj, h
        except urllib.error.HTTPError as e:
            body = e.read(MAX_JSON)
            det = _detail(body, (e.headers.get("Content-Type") or "").split(";")[0].strip())
            if e.code == 404 and det:
                if "not unique" in det:
                    raise AmbiguousId(f"OMA refused {url}: {det}") from None
                raise NotFound(f"OMA has no record for {url}: {det}") from None
            last = OmaError(f"HTTP {e.code} from {url}" + (f": {det}" if det else
                            f" with a {len(body)}-byte {(e.headers.get('Content-Type') or '?')} body"))
            if e.code < 500 and e.code != 429:
                raise last from None
        except (OmaError, http.client.HTTPException, OSError, ValueError) as e:
            last = e if isinstance(e, OmaError) else OmaError(f"{type(e).__name__}: {e} from {url}")
        if i + 1 < TRIES:
            time.sleep(2 * (i + 1))
    raise last


def _unpaged(h, what):
    """These endpoints return a whole collection in one reply: /orthologs/, /isoforms/,
    /group/{nr}/ and /hog/.../members/ all sent no Link header on 2026-12-19, the largest case
    checked being a 6,341-member HOG at LUCA (3.2 MB). If one ever starts paginating, a client
    that does not look would keep a first page and call it the answer — so look."""
    if h.get("Link"):
        raise OmaError(f"{what} now sends a Link header ({h['Link']}) — it has started "
                       f"paginating and must be followed to the end before its rows are used")


def _str(d, key, where):
    v = d.get(key)
    if not isinstance(v, str) or not v:
        raise OmaError(f"{where}: {key} is {v!r}, not a non-empty string")
    return v


def _int(d, key, where):
    v = d.get(key)
    if type(v) is not int:
        raise OmaError(f"{where}: {key} is {v!r}, not an integer")
    return v


def release():
    """The release string and API version, from the live service. Record the release with every
    answer: orthology calls change between releases."""
    d, _ = get("/version/")
    if not isinstance(d, dict):
        raise OmaError("version reply is not an object")
    oma, api = _str(d, "oma_version", "version"), _str(d, "api_version", "version")
    if re.search(r"\s", oma):
        raise OmaError(f"release string {oma!r} contains whitespace")
    m = re.fullmatch(r"([0-9]+)\.([0-9]+)", api)
    if not m:
        raise OmaError(f"api_version {api!r} is not MAJOR.MINOR")
    if m.group(1) != "1":
        raise OmaError(f"OMA now serves API {api}; every response shape this helper checks was "
                       f"verified against API 1.x and must be re-verified")
    return {"release": oma, "api_version": api}


def genome(code):
    """One OMA genome. Call this before filtering orthologues by a species code: OMA's codes are
    mostly, but not always, UniProt's. NotFound means the code is wrong, not that a species is
    absent from a result."""
    if not isinstance(code, str) or not re.fullmatch(r"[A-Z0-9]{5}", code):
        raise ValueError(f"an OMA species code is five uppercase letters or digits, got {code!r}")
    d, _ = get(f"/genome/{code}/")
    if not isinstance(d, dict):
        raise OmaError("genome reply is not an object")
    if _str(d, "code", "genome") != code:
        raise OmaError(f"asked for genome {code}, reply is for {d.get('code')!r}")
    n = _int(d, "nr_entries", f"genome {code}")
    if n < 1:
        raise OmaError(f"genome {code} reports {n} entries")
    lineage = d.get("lineage")
    if not isinstance(lineage, list) or not lineage or not all(isinstance(x, str) for x in lineage):
        raise OmaError(f"genome {code}: lineage is {str(lineage)[:80]}")
    return {"code": code, "species": _str(d, "species", f"genome {code}"),
            "taxon_id": _int(d, "taxon_id", f"genome {code}"), "nr_entries": n, "lineage": lineage}


def _entry(e, where, full=False):
    """Check one protein record. `full` additionally recomputes the sequence fingerprint."""
    if not isinstance(e, dict):
        raise OmaError(f"{where}: entry is {type(e).__name__}, not an object")
    omaid = _str(e, "omaid", where)
    if not OMAID.fullmatch(omaid):
        raise OmaError(f"{where}: omaid {omaid!r} is not a species code and at least five digits")
    sp = e.get("species")
    if not isinstance(sp, dict):
        raise OmaError(f"{where}: species is {str(sp)[:60]}")
    code = _str(sp, "code", f"{where} species")
    if not omaid.startswith(code):
        raise OmaError(f"{where}: omaid {omaid} does not start with its species code {code}")
    out = {"entry_nr": _int(e, "entry_nr", where), "omaid": omaid,
           "canonicalid": _str(e, "canonicalid", where), "code": code,
           "species": _str(sp, "species", f"{where} species"),
           "length": _int(e, "sequence_length", where),
           "is_main_isoform": e.get("is_main_isoform"),
           "oma_group": _int(e, "oma_group", where), "oma_hog_id": e.get("oma_hog_id")}
    if out["is_main_isoform"] not in (True, False):
        raise OmaError(f"{where}: is_main_isoform is {out['is_main_isoform']!r}")
    if not isinstance(out["oma_hog_id"], str):
        raise OmaError(f"{where}: oma_hog_id is {out['oma_hog_id']!r}, not a string")
    if out["oma_hog_id"] and not HOGID.fullmatch(out["oma_hog_id"]):
        raise OmaError(f"{where}: oma_hog_id {out['oma_hog_id']!r} is not a HOG id")
    if out["length"] < 1:
        raise OmaError(f"{where}: sequence_length is {out['length']}")
    if full:
        seq = _str(e, "sequence", where)
        if len(seq) != out["length"]:
            raise OmaError(f"{where}: sequence_length {out['length']} but {len(seq)} residues")
        md5 = hashlib.md5(seq.encode()).hexdigest()
        if md5 != e.get("sequence_md5"):
            raise OmaError(f"{where}: sequence_md5 {e.get('sequence_md5')!r}, md5 of the sequence "
                           f"is {md5}")
        out["sequence"] = seq
        out["sequence_md5"] = md5
    return out


def protein(ident, full=True):
    """One OMA entry. `ident` may be a UniProt accession or entry name, an Ensembl gene or
    protein id, an OMA id (HUMAN31534) or an OMA entry number. A gene symbol raises AmbiguousId."""
    if not isinstance(ident, str) or not ident.strip() or re.search(r"[\s/?#]", ident):
        raise ValueError(f"not an identifier: {ident!r}")
    d, _ = get(f"/protein/{urllib.parse.quote(ident, safe='')}/")
    return _entry(d, f"protein {ident}", full=full)


def main_isoform(ident):
    """The entry OMA placed in a group and a HOG. A non-main isoform carries oma_group 0, an
    empty oma_hog_id, and an EMPTY ORTHOLOGUE LIST under HTTP 200 — so resolve to the main
    isoform before asking anything about orthology."""
    e = protein(ident, full=False)
    if e["is_main_isoform"]:
        if not e["oma_group"] and not e["oma_hog_id"]:
            raise OmaError(f"{e['omaid']} is the main isoform yet sits in no group and no HOG; "
                           f"OMA's orthology answers for it would be empty for an unknown reason")
        return e
    d, h = get(f"/protein/{e['entry_nr']}/isoforms/")
    _unpaged(h, f"/protein/{e['entry_nr']}/isoforms/")
    if not isinstance(d, list) or not d:
        raise OmaError(f"{e['omaid']} is not the main isoform and /isoforms/ returned "
                       f"{type(d).__name__} of {len(d) if isinstance(d, list) else '?'}")
    mains = [_entry(x, f"isoform of {e['omaid']}") for x in d]
    mains = [x for x in mains if x["is_main_isoform"]]
    if len(mains) != 1:
        raise OmaError(f"{e['omaid']}: {len(mains)} main isoforms among {len(d)} isoforms")
    if mains[0]["code"] != e["code"]:
        raise OmaError(f"{e['omaid']}: its main isoform {mains[0]['omaid']} is in another genome")
    return mains[0]


def orthologs(ident):
    """Every pairwise orthologue OMA infers for one entry, with its relation type.

    Returns (release, query_entry, rows). `rel_type` reads query:target — "1:1", "1:n", "m:1"
    or "m:n". This endpoint does NOT paginate and ignores per_page; the whole list comes back
    in one reply, so a Link header on it would mean the shape has changed."""
    rel = release()["release"]
    e = main_isoform(ident)
    d, h = get(f"/protein/{e['entry_nr']}/orthologs/")
    _unpaged(h, f"/protein/{e['entry_nr']}/orthologs/")
    if not isinstance(d, list):
        raise OmaError(f"orthologs reply is {type(d).__name__}, not a list")
    out = []
    for x in d:
        o = _entry(x, f"ortholog of {e['omaid']}")
        kind = x.get("rel_type")
        if kind not in REL_TYPES:
            raise OmaError(f"ortholog {o['omaid']}: rel_type {kind!r} is not one of "
                           f"{sorted(REL_TYPES)}")
        dist, score = x.get("distance"), x.get("score")
        for name, v in (("distance", dist), ("score", score)):
            if not isinstance(v, (int, float)) or isinstance(v, bool) or v != v or v < 0:
                raise OmaError(f"ortholog {o['omaid']}: {name} is {v!r}")
        if o["omaid"] == e["omaid"]:
            raise OmaError(f"{e['omaid']} is listed as its own ortholog")
        out.append({**o, "rel_type": kind, "distance": float(dist), "score": float(score)})
    if len({x["entry_nr"] for x in out}) != len(out):
        raise OmaError(f"the same entry appears twice among {e['omaid']}'s orthologs")
    return rel, e, out


def ortholog_in(answer, code):
    """Is there an orthologue in genome `code`, and is it one-to-one?

    `answer` is the tuple orthologs() returned, so several species cost one fetch. Returns a
    verdict from a closed set — "one-to-one", "one-to-many" or "none" — plus the matching
    entries and the release. "none" is a claim about biology, so it is returned only after the
    species code has been confirmed to be a genome in this release, and orthologs() has already
    refused to hand back an empty list for an entry that is not a main isoform in a group or a
    HOG. Every other outcome raises."""
    if not (isinstance(answer, tuple) and len(answer) == 3 and isinstance(answer[0], str)
            and isinstance(answer[1], dict) and isinstance(answer[2], list)):
        raise ValueError("pass the tuple orthologs() returned, not a bare list of orthologues")
    rel, e, orth = answer
    g = genome(code)                                   # a wrong code is NotFound, never "none"
    if e["code"] == code:
        raise ValueError(f"{e['omaid']} is itself in {code}; orthologues are between species")
    hits = sorted((x for x in orth if x["code"] == code), key=lambda x: -x["score"])
    if not hits:
        verdict = "none"
    elif len(hits) == 1 and hits[0]["rel_type"] == "1:1":
        verdict = "one-to-one"
    else:
        verdict = "one-to-many"
        if any(x["rel_type"] == "1:1" for x in hits):
            raise OmaError(f"{e['omaid']}: {len(hits)} orthologues in {code} and one of them is "
                           f"typed 1:1 — the relation type and the count disagree")
    return {"release": rel, "query": e, "target": g, "verdict": verdict, "orthologs": hits}


def oma_group(ident):
    """The OMA group containing `ident`: a clique of entries that are pairwise orthologues of
    one another, with AT MOST ONE ENTRY PER SPECIES. Not a HOG — a group's members can sit in
    many different HOGs."""
    e = main_isoform(ident)
    if not e["oma_group"]:
        raise OmaError(f"{e['omaid']} is in no OMA group (oma_group 0)")
    d, h = get(f"/group/{e['oma_group']}/")
    _unpaged(h, f"/group/{e['oma_group']}/")
    if not isinstance(d, dict):
        raise OmaError("group reply is not an object")
    nr = _int(d, "group_nr", "group")
    if nr != e["oma_group"]:
        raise OmaError(f"asked for group {e['oma_group']}, reply is group {nr}")
    members = d.get("members")
    if not isinstance(members, list) or not members:
        raise OmaError(f"group {nr}: members is {str(members)[:60]}")
    out = [_entry(x, f"group {nr} member") for x in members]
    codes = [x["code"] for x in out]
    if len(set(codes)) != len(codes):
        raise OmaError(f"group {nr} has two entries from one species — an OMA group holds at "
                       f"most one per species")
    if not any(x["entry_nr"] == e["entry_nr"] for x in out):
        raise OmaError(f"group {nr} does not list {e['omaid']}, which named it")
    if any(x["oma_group"] != nr for x in out):
        raise OmaError(f"group {nr} lists a member whose own oma_group differs")
    return {"group_nr": nr, "description": d.get("description"), "fingerprint": d.get("fingerprint"),
            "members": out, "hogs": sorted({x["oma_hog_id"] for x in out if x["oma_hog_id"]})}


def hog_members(ident, level=None):
    """Members of the HOG containing `ident`, at one taxonomic level.

    THE DEFAULT IS NOT THE ROOT. With no level OMA answers at the level where the entry's
    sub-HOG is defined, which can be a small fraction of the root HOG; and when you ask above
    the sub-HOG, the hog_id in the reply loses its suffix. So the hog_id and the level are read
    back from the reply, never assumed. A level above the HOG's root is answered with an HTML
    HTTP 500, which this helper raises rather than reporting as an empty HOG."""
    if level is not None and (not isinstance(level, str) or not level.strip()):
        raise ValueError(f"a level is a taxon name such as 'Euteleostomi' or 'Homo sapiens', "
                         f"got {level!r}; None asks for OMA's default, which is not the root")
    e = main_isoform(ident)
    if not e["oma_hog_id"]:
        raise OmaError(f"{e['omaid']} is in no HOG (oma_hog_id is empty)")
    # A multi-word level is form-encoded to level=Homo+sapiens, which OMA accepts (checked
    # against level=Homo%20sapiens: both answered "Homo sapiens" with the same member).
    p = {"level": level} if level is not None else None
    d, h = get(f"/hog/{urllib.parse.quote(e['oma_hog_id'], safe='')}/members/", p)
    _unpaged(h, f"/hog/{e['oma_hog_id']}/members/")
    if not isinstance(d, dict):
        raise OmaError("hog members reply is not an object")
    hog_id, lv = _str(d, "hog_id", "hog"), _str(d, "level", "hog")
    if not HOGID.fullmatch(hog_id):
        raise OmaError(f"hog_id {hog_id!r} in the reply is not a HOG id")
    if not _within(e["oma_hog_id"], hog_id):
        raise OmaError(f"asked about {e['oma_hog_id']}, reply is for {hog_id}, which is not one "
                       f"of its ancestors")
    if level is not None and lv != level:
        raise OmaError(f"asked for level {level!r}, reply is at {lv!r}")
    members = d.get("members")
    if not isinstance(members, list) or not members:
        raise OmaError(f"HOG {hog_id} at {lv}: members is {str(members)[:60]}")
    out = [_entry(x, f"HOG {hog_id} member") for x in members]
    if len({x["entry_nr"] for x in out}) != len(out):
        raise OmaError(f"HOG {hog_id} at {lv} lists an entry twice")
    for x in out:
        if not _within(x["oma_hog_id"], hog_id):
            raise OmaError(f"HOG {hog_id} at {lv} lists {x['omaid']}, whose own hog id is "
                           f"{x['oma_hog_id']!r}")
    if not any(x["entry_nr"] == e["entry_nr"] for x in out):
        raise OmaError(f"HOG {hog_id} at {lv} does not list {e['omaid']}, which named it")
    return {"hog_id": hog_id, "level": lv, "query": e, "members": out,
            "species": sorted({x["code"] for x in out})}


_NEXT = re.compile(r'<([^>]+)>;\s*rel="(next|last)"')


def _links(h):
    return {rel: url for url, rel in _NEXT.findall(h.get("Link") or "")}


def pairs(code1, code2, cap=100_000):
    """Every orthologous pair between two genomes, following the Link header to the end.

    This endpoint paginates at 100 rows and announces rel="next" and rel="last". An unfollowed
    first page is 100 rows of however many there are, and reads exactly like a complete answer.
    The walk stops only when a page sends no rel="next", and the number of pages walked is
    checked against the page number in rel="last"."""
    if code1 == code2:
        raise ValueError("a species pair needs two different genomes")
    g1, g2 = genome(code1), genome(code2)
    path, params, rows, pages, last_page, seen = f"/pairs/{code1}/{code2}/", None, [], 0, None, set()
    while True:
        d, h = get(path, params)
        pages += 1
        if not isinstance(d, list):
            raise OmaError(f"pairs page {pages} is {type(d).__name__}, not a list")
        if not d and pages == 1:
            raise OmaError(f"pairs/{code1}/{code2}/ returned an empty first page; OMA has no "
                           f"pair table for these genomes or the request failed")
        link = _links(h)
        if "last" in link:
            n = urllib.parse.parse_qs(urllib.parse.urlparse(link["last"]).query).get("page", [None])[0]
            if not (n or "").isdigit():
                raise OmaError(f"rel=\"last\" has no page number: {link['last']}")
            if last_page is not None and int(n) != last_page:
                raise OmaError(f"rel=\"last\" moved from page {last_page} to {n} mid-walk")
            last_page = int(n)
        for x in d:
            a, b = _entry(x.get("entry_1") or {}, "pair entry_1"), _entry(x.get("entry_2") or {}, "pair entry_2")
            kind = x.get("rel_type")
            if kind not in REL_TYPES:
                raise OmaError(f"pair {a['omaid']}/{b['omaid']}: rel_type {kind!r}")
            if (a["code"], b["code"]) != (code1, code2):
                raise OmaError(f"pair from {a['code']}/{b['code']}, asked for {code1}/{code2}")
            key = (a["entry_nr"], b["entry_nr"])
            if key in seen:
                raise OmaError(f"pair {a['omaid']}/{b['omaid']} appears twice")
            seen.add(key)
            rows.append((a, b, kind))
        if len(rows) > cap:
            raise OmaError(f"over {cap} pairs; raise cap deliberately ({code1}/{code2} is large)")
        nxt = link.get("next")
        if not nxt:
            break
        u = urllib.parse.urlparse(nxt)
        if f"{u.scheme}://{u.netloc}{u.path}" != API + path:
            raise OmaError(f"rel=\"next\" points outside {path}: {nxt}")
        params = dict(urllib.parse.parse_qsl(u.query)) or None
    if last_page is None:
        raise OmaError(f"pairs/{code1}/{code2}/ sent no rel=\"last\"; cannot tell a complete walk "
                       f"from a truncated one")
    if pages != last_page:
        raise OmaError(f"walked {pages} pages but rel=\"last\" said {last_page}")
    return {"genomes": (g1, g2), "pages": pages, "pairs": rows}


# ---- the release files -------------------------------------------------------------------
# omabrowser.org/<release>/<file> is a 302 to one Zenodo version record. The release string the
# API reports ("All.May2026") is NOT a pin: three Zenodo versions share it. Pin the record id.

SPECIES_RECORD = "23757651"            # Zenodo version All.May2026.2, DOI 10.5281/zenodo.23757651


def zenodo_file(record, name):
    """The manifest entry Zenodo publishes for one file of one version record: its size and its
    md5. Raises NotFound naming the record and the file when the record no longer carries it."""
    d, _ = get(f"/{record}", base=ZENODO)
    if not isinstance(d, dict):
        raise OmaError("Zenodo record reply is not an object")
    files = d.get("files")
    if not isinstance(files, list) or not files:
        raise OmaError(f"Zenodo record {record} lists no files")
    lic = (d.get("metadata") or {}).get("license") or {}
    hit = [f for f in files if f.get("key") == name]
    if len(hit) != 1:
        raise NotFound(f"Zenodo record {record} ({d.get('metadata', {}).get('version')}) carries "
                       f"{len(hit)} files named {name!r}, of {len(files)}: "
                       f"{sorted(f.get('key') for f in files)[:6]}…")
    f = hit[0]
    size, chk = _int(f, "size", f"{record}/{name}"), _str(f, "checksum", f"{record}/{name}")
    if not chk.startswith("md5:") or not re.fullmatch(r"[0-9a-f]{32}", chk[4:]):
        raise OmaError(f"{record}/{name}: checksum {chk!r} is not an md5")
    return {"record": record, "version": d.get("metadata", {}).get("version"),
            "license": lic.get("id"), "name": name, "size": size, "md5": chk[4:]}


def species_file(dest=".", record=SPECIES_RECORD):
    """Download oma-species.txt for the pinned release, check it against Zenodo's own manifest,
    write it with a sidecar, and return {code: row}. The Source column names the upstream the
    sequences for each genome came from — the third parties OMA's licence note points at."""
    meta = zenodo_file(record, "oma-species.txt")
    if meta["license"] != "cc-by-4.0":
        raise OmaError(f"Zenodo record {record} is licensed {meta['license']!r}, not cc-by-4.0")
    url = f"https://zenodo.org/records/{record}/files/oma-species.txt?download=1"
    last = None
    for i in range(TRIES):
        try:
            raw, h = _read(urllib.request.Request(url, headers=UA), MAX_FILE)
            if len(raw) != meta["size"]:
                raise OmaError(f"wrong size: {len(raw)} bytes, the manifest says {meta['size']}")
            got = hashlib.md5(raw).hexdigest()
            if got != meta["md5"]:
                raise OmaError(f"wrong md5: {got}, the manifest says {meta['md5']}")
            break
        except urllib.error.HTTPError as e:
            last = OmaError(f"HTTP {e.code} for {url}")
            if e.code == 404:
                raise NotFound(f"oma-species.txt is gone from Zenodo record {record}") from None
        except (OmaError, http.client.HTTPException, OSError) as e:
            last = e if isinstance(e, OmaError) else OmaError(f"{type(e).__name__}: {e}")
        time.sleep(2 * (i + 1))
    else:
        raise last
    table = _parse_species(raw)
    os.makedirs(dest, exist_ok=True)
    for target, data in ((os.path.join(dest, f"oma-species.{meta['md5']}.txt"), raw),
                         (os.path.join(dest, "oma-species.oma.json"),
                          json.dumps({**meta, "file": f"oma-species.{meta['md5']}.txt",
                                      "url": url, "genomes": len(table),
                                      "last_modified": h.get("Last-Modified")}, indent=1).encode())):
        fd, tmp = tempfile.mkstemp(dir=dest, prefix=".oma-")
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(data)
            os.replace(tmp, target)
        except BaseException:
            if os.path.exists(tmp):
                os.unlink(tmp)
            raise
    return table


SPECIES_HEADER = ["OMA_Code", "OMA_Taxon_ID", "NCBI_Taxon_ID", "GTDB_Accession",
                  "Scientific_Name", "Source", "Release"]


def _parse_species(raw):
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as e:
        raise OmaError(f"oma-species.txt is not UTF-8: {e}") from e
    lines = [l for l in text.split("\n") if l and not l.startswith("#")]
    if not lines or lines[0].split("\t") != SPECIES_HEADER:
        raise OmaError(f"oma-species.txt header is {lines[0].split(chr(9)) if lines else None}, "
                       f"expected {SPECIES_HEADER}")
    out = {}
    for n, line in enumerate(lines[1:], 2):
        f = line.split("\t")
        if len(f) != len(SPECIES_HEADER):
            raise OmaError(f"oma-species.txt line {n} has {len(f)} columns, not {len(SPECIES_HEADER)}")
        row = dict(zip(SPECIES_HEADER, f))
        if not re.fullmatch(r"[A-Z0-9]{5}", row["OMA_Code"]):
            raise OmaError(f"oma-species.txt line {n}: {row['OMA_Code']!r} is not a species code")
        if row["OMA_Code"] in out:
            raise OmaError(f"oma-species.txt lists {row['OMA_Code']} twice")
        try:
            int(row["OMA_Taxon_ID"])
        except ValueError:
            raise OmaError(f"oma-species.txt line {n}: taxon id {row['OMA_Taxon_ID']!r}") from None
        out[row["OMA_Code"]] = row
    if not out:
        raise OmaError("oma-species.txt has a header and no genomes")
    return out
PYEOF
python3 -c "import oma; print('oma helper ready')"
```

Identifiers, measured 2026-12-19. `/protein/{id}/` resolves a UniProt accession (`P04637`), a
UniProt entry name (`P53_HUMAN`), an Ensembl gene (`ENSG00000141510`), an Ensembl protein
(`ENSP00000269305`), an OMA id (`HUMAN31534`) and OMA's internal entry number (`24438216`) —
and it is **case-insensitive**, so `p53_human` resolves too. A **gene symbol does not resolve**:
`TP53` is answered with HTTP 404 and `{"detail": "requested id 'TP53' is not unique"}`, which
the helper raises as `AmbiguousId` rather than `NotFound`, because the gene exists and the
query was the problem. Resolve symbols with `hgnc` or `ncbi-gene` first.

Paths **end in a slash**. Without one OMA answers HTTP 301 with a `Location`; `urllib` follows
it, but a client that does not would see only the redirect, so the helper refuses a slashless
path before making the request.

## Is there a one-to-one orthologue in that species?

```python
import oma

answer = oma.orthologs("P04637")           # human p53, by UniProt accession
release, query, rows = answer
print(f"{query['omaid']} ({query['canonicalid']}), {query['species']}, OMA group "
      f"{query['oma_group']}, HOG {query['oma_hog_id']}")
print(f"{len(rows)} orthologues across {len({r['code'] for r in rows})} species in {release}")

for code in ("MOUSE", "RATNO", "RATRT", "DANRE", "CHICK", "DROME", "YEAST"):
    r = oma.ortholog_in(answer, code)
    hits = ", ".join(f"{x['omaid']} ({x['canonicalid']}) {x['rel_type']}" for x in r["orthologs"])
    print(f"  {r['target']['species'][:28]:<28} {r['verdict']:<12} {hits or '-'}")

try:
    oma.ortholog_in(answer, "RAT")         # UniProt's code for Rattus norvegicus
except ValueError as e:
    print("refused:", e)
try:
    oma.protein("TP53")                    # a gene symbol
except oma.AmbiguousId as e:
    print("refused:", str(e).split(": ", 1)[1])
```

Output on 2026-12-19:

```text
HUMAN31534 (P53_HUMAN), Homo sapiens, OMA group 1458663, HOG HOG:F0782425.2c.7a
157 orthologues across 143 species in All.May2026
  Mus musculus                 one-to-one   MOUSE05660 (P53_MOUSE) 1:1
  Rattus norvegicus            one-to-one   RATNO03077 (ENSRNOP00000092831.1) 1:1
  Rattus rattus                one-to-many  RATRT23580 (XP_032768227.1) 1:n, RATRT08728 (XP_032750564.1) 1:n
  Danio rerio                  one-to-many  DANRE35793 (G1K2L5) 1:n, DANRE49028 (ENSDARP00000145150.1) 1:n
  Gallus gallus                one-to-one   CHICK68530 (P53_CHICK) 1:1
  Drosophila melanogaster      none         -
  Saccharomyces cerevisiae (st none         -
refused: an OMA species code is five uppercase letters or digits, got 'RAT'
refused: requested id 'TP53' is not unique
```

Four things in that output are the point of the page:

- **`RAT` is not an OMA species code.** UniProt calls *Rattus norvegicus* `RAT`; OMA calls it
  `RATNO`, and `RATRT` is *Rattus rattus*, a different animal. Filter 157 orthologues by `RAT`
  and you get an empty list, which reads exactly like "human p53 has no orthologue in rat" — and
  that is false, because it is one-to-one with `RATNO03077`. Reach for `RATRT` instead and you
  get a different species, two co-orthologues and no one-to-one relationship at all. One wrong
  code, two different wrong answers. The helper checks the code against `/genome/{code}/` before
  it will report absence, so a bad code raises.
- **`none` for *Drosophila* and yeast is a real result.** Both genomes are in OMA (30,719 and
  6,600 entries) and OMA infers no orthologue of human TP53 in either. That is a finding, and
  it is only trustworthy because the code was checked first.
- **The release travels with the answer.** `All.May2026`. Record it.
- **A non-main isoform answers with an empty list under HTTP 200.** `ENSP00000269305` is a real
  Ensembl protein id for human p53. It resolves to `HUMAN31536`, whose `is_main_isoform` is
  `false`, whose `oma_group` is `0` and whose `oma_hog_id` is `""` — and whose `/orthologs/`
  returns `[]` with HTTP 200. It is the same length as the main isoform, 393 aa, so nothing
  about the record looks wrong. This is the quietest way to get "no orthologue" for a gene with
  157 of them. `main_isoform()` resolves it through `/protein/{entry}/isoforms/` (24 isoforms
  for this gene, exactly one of them main) and every orthology call goes through it.

**Which endpoints page, and which do not.** Only `/pairs/{a}/{b}/`, `/genome/` and `/hog/` sent a
`Link` header on 2026-12-19. `/protein/{id}/orthologs/`, `/protein/{id}/isoforms/`,
`/group/{nr}/` and `/hog/{id}/members/` sent none, and return the whole collection in one reply —
the largest case checked being the root HOG of human beta-actin (`HOG:F1075516` at `LUCA`), which
came back as **6,341 members across 847 species in a single 3.2 MB reply** with no `Link` header.
`/orthologs/` also **silently ignores `per_page`**: `?per_page=5` still returned all 157 rows.

Absence of a header today is not a promise, so the helper looks for one on **all four** of those
endpoints and raises if it appears, rather than keeping a first page and calling it the
collection. That is the same defence `pairs()` applies in reverse, and it is checked on each of
the four separately in `Try it`.

## The HOG, read at a level you name

```python
import oma

for level in (None, "Euteleostomi", "Mammalia", "Primates", "Homininae"):
    h = oma.hog_members("P04637", level)
    print(f"  level={str(level):<14} -> hog_id {h['hog_id']:<20} at {h['level']:<14} "
          f"{len(h['members']):>3} members in {len(h['species']):>3} species")

h = oma.hog_members("P04637", "Primates")
dupes = [c for c in h["species"] if sum(m["code"] == c for m in h["members"]) > 1]
print("species with more than one member:",
      {c: [m["omaid"] for m in h["members"] if m["code"] == c] for c in dupes})

try:
    oma.hog_members("P04637", "Metazoa")       # a real clade above this HOG's root
except oma.OmaError as e:
    print("refused:", str(e)[:96])
try:
    oma.hog_members("P04637", "Nonsense")
except oma.NotFound as e:
    print("refused:", str(e).split(": ", 1)[1])
```

Output on 2026-12-19:

```text
  level=None           -> hog_id HOG:F0782425.2c.7a   at Primates        25 members in  23 species
  level=Euteleostomi   -> hog_id HOG:F0782425         at Euteleostomi   130 members in 108 species
  level=Mammalia       -> hog_id HOG:F0782425         at Mammalia       101 members in  83 species
  level=Primates       -> hog_id HOG:F0782425.2c.7a   at Primates        25 members in  23 species
  level=Homininae      -> hog_id HOG:F0782425.2c.7a   at Homininae        4 members in   4 species
species with more than one member: {'AOTNA': ['AOTNA15067', 'AOTNA17725', 'AOTNA32936']}
refused: HTTP 500 from https://omabrowser.org/api/hog/HOG%3AF0782425.2c.7a/members/?level=Metazoa with a 
refused: Invalid or unknown level parameter for this HOG
```

Note the two error shapes, which are not interchangeable. `?level=Nonsense` is a clean JSON 404
with a `detail` string. **`?level=Metazoa` — a real clade, above this HOG's root — is answered
with HTTP 500 and an HTML error page.** Reproduced three times. A client that treats a 500, or
any HTML body, as "no members at that level" publishes a server crash as a statement about gene
content. Which levels are valid is in the entry's own `hog_levels` and in the HOG's
`alternative_levels` (41 for `HOG:F0782425`); read those rather than guessing a clade name.
Many of them are binomials — `Homo sapiens`, `Pan troglodytes` — and OMA accepts the
form-encoded `level=Homo+sapiens` as well as `level=Homo%20sapiens`, both answering
`"level": "Homo sapiens"` with the same single member (checked 2026-12-19), so
`urllib.parse.urlencode` needs no special handling. Passing an empty string is not the same as
passing nothing: the helper refuses it rather than letting it fall through to OMA's default
level, because the default is a sub-HOG and not the root.

## The OMA group — one per species, several HOGs

```python
import oma

g = oma.oma_group("P04637")
print(f"OMA group {g['group_nr']} ({g['description']}), fingerprint {g['fingerprint']}")
print(f"  {len(g['members'])} members, {len({m['code'] for m in g['members']})} species, "
      f"{len(g['hogs'])} distinct HOGs among them")
print("  the first four HOGs:", ", ".join(g["hogs"][:4]))
print("  human and mouse members:",
      [m["canonicalid"] for m in g["members"] if m["code"] in ("HUMAN", "MOUSE")])
print("  is Drosophila in the group?", any(m["code"] == "DROME" for m in g["members"]))
```

Output on 2026-12-19:

```text
OMA group 1458663 (Cellular tumor antigen p53), fingerprint ACCQRNQ
  88 members, 88 species, 14 distinct HOGs among them
  the first four HOGs: HOG:F0635273, HOG:F0749618, HOG:F0782425, HOG:F0782425.1a.2a
  human and mouse members: ['P53_HUMAN', 'P53_MOUSE']
  is Drosophila in the group? False
```

The helper enforces the one-per-species rule rather than assuming it: if a group ever comes back
with two entries from one genome, that is a changed definition and it raises.

## Every orthologous pair between two genomes

This endpoint **does** paginate, at 100 rows, and it announces both `rel="next"` and
`rel="last"` in the `Link` header.

```python
import collections, oma

one_page, _ = oma.get("/pairs/HUMAN/YEAST/")       # what an unpaginated client would keep
whole = oma.pairs("HUMAN", "YEAST")
print(f"first page alone: {len(one_page)} pairs")
print(f"following Link to the end: {len(whole['pairs'])} pairs over {whole['pages']} pages "
      f"({100 * len(one_page) / len(whole['pairs']):.1f}% of the table on page 1)")
print(" ", collections.Counter(kind for *_, kind in whole["pairs"]).most_common())
one_to_one = [(a["canonicalid"], b["canonicalid"]) for a, b, k in whole["pairs"] if k == "1:1"]
print(f"  {len(one_to_one)} pairs are 1:1; for example {one_to_one[0]}")
```

Output on 2026-12-19:

```text
first page alone: 100 pairs
following Link to the end: 3124 pairs over 32 pages (3.2% of the table on page 1)
  [('m:n', 1083), ('1:1', 1073), ('m:1', 758), ('1:n', 210)]
  1073 pairs are 1:1; for example ('EF1B_HUMAN', 'EF1B_YEAST')
```

An unfollowed first page is 100 rows and looks exactly like a complete table. The helper walks
to the end and then **checks the number of pages it walked against the page number in
`rel="last"`**; a walk that stops early, a reply that sends no `rel="last"` at all, or a
`rel="last"` that moves mid-walk all raise, because none of those can be told from a complete
answer by looking at the rows. `per_page` *is* honoured here, which makes it a trap in the other
direction — `?per_page=5` turns 32 pages into 625.

Species pairs get large: `HUMAN`/`MOUSE` announced `rel="last"` at page **223** on 2026-12-19,
so between 22,201 and 22,300 pairs — that walk was not run to the end, and the exact total is
not a number this page measured. The `cap` argument stops a runaway walk; raise it deliberately.

## Get the files

`https://omabrowser.org/<release>/<file>` is an HTTP **302 to a Zenodo version record** — for
`All.May2026`, record **23757651**, DOI `10.5281/zenodo.23757651`, version string
`All.May2026.2`, 26 files, each with a published md5. Zenodo's concept DOI
`10.5281/zenodo.20816667` collects all 16 versions, back to `All.May2016`, so older releases are
retained.

> **The release string is not a pin.** The API reports `oma_version: All.May2026`, and *three*
> Zenodo version records share that name: `All.May2026` (2026-05-26), `All.May2026.1`
> (2026-10-21) and `All.May2026.2` (2026-10-29). The maintainers' own release note on the last
> one reads: *"This is an updated version of All.May2026 with changes in some of the files:
> missing oma-pairs.txt.gz file; fixed oma-seqs.fa.gz — new version has OMA-IDs as fasta
> headers; fixed oma-cds.fa.gz …"*. Two files changed content and one was absent, under one
> release name. Pin the **record id**, not the release string.
>
> And the name in OMA's own page metadata can be wrong: the homepage catalogue lists
> `https://omabrowser.org/All.May2026/oma-groups.orthoXML.xml.gz`, which is HTTP 404. The file
> is `oma-groups.orthoXML.gz`. `zenodo_file()` reads the record's file manifest first and
> raises `NotFound` naming the record, the version and what the record does hold, so a vanished
> or renamed pinned object fails loudly instead of being retried into silence. `Try it` checks
> that **both ways** in one pass: the real name must resolve from record 23757651 with a size and
> an md5, and only then is the wrong name required to raise — otherwise "the wrong name is
> refused" would also be satisfied by a record the helper could not read at all.

`species_file()` is the smallest useful case and the one every licence question runs through:
it reads the manifest, downloads `oma-species.txt`, checks the bytes against the manifest's size
*and* md5, writes the payload under a name carrying its md5 plus a sidecar naming it, and
returns `{code: row}`.

```python
import collections, json, oma

sp = oma.species_file("oma_release")               # pinned Zenodo record, md5 from its manifest
meta = json.load(open("oma_release/oma-species.oma.json"))
print(f"{len(sp)} genomes in {meta['version']} (Zenodo record {meta['record']}, "
      f"licence {meta['license']}, {meta['size']} bytes, md5 {meta['md5'][:12]}…)")
print("  RATNO ->", sp["RATNO"]["Scientific_Name"], "|", sp["RATNO"]["Source"], "|",
      sp["RATNO"]["Release"])
print("  'RAT' in the file?", "RAT" in sp)
neg = sum(1 for r in sp.values() if int(r["OMA_Taxon_ID"]) < 0)
print(f"  {neg} genomes carry a negative OMA_Taxon_ID (prokaryotes, derived from GTDB), "
      f"{len(sp) - neg} carry the NCBI id")
src = collections.Counter(r["Source"] for r in sp.values())
print(f"  {len(src)} distinct upstream sequence sources:", src.most_common(6))

try:
    oma.zenodo_file(oma.SPECIES_RECORD, "oma-groups.orthoXML.xml.gz")
except oma.NotFound as e:
    print("pinned-object check:", str(e)[:150])
```

Output on 2026-12-19:

```text
2983 genomes in All.May2026.2 (Zenodo record 23757651, licence cc-by-4.0, 415680 bytes, md5 0be0e147d873…)
  RATNO -> Rattus norvegicus | Ensembl | Ensembl 106; mRatBN7.2; GCA_015227675.2
  'RAT' in the file? False
  2162 genomes carry a negative OMA_Taxon_ID (prokaryotes, derived from GTDB), 821 carry the NCBI id
  27 distinct upstream sequence sources: [('EBI', 834), ('GenomeReviews', 521), ('EnsemblGenomes', 494), ('NCBI', 431), ('Genbank', 326), ('Ensembl', 137)]
pinned-object check: Zenodo record 23757651 (All.May2026.2) carries 0 files named 'oma-groups.orthoXML.xml.gz', of 26: ['IDHistory-All.Dec2021-to-All.May2026.txt.gz', 'IDH
```

**The file and the API agree, exactly.** Walking `/api/genome/` to the end on 2026-12-19 gave
30 pages, 2,983 rows and 2,983 distinct species codes, and that set of codes is **identical** to
the set in `oma-species.txt`. Two surfaces, built differently, with the same answer — which is
why the genome count in this page is stated as a measurement rather than as a figure read off
one file. The `Try it` block does not repeat that 30-page walk; it checks the file against
Zenodo's md5 instead.

Two further things in that file matter beyond the licence question. The negative `OMA_Taxon_ID`
is not
corruption — the file's own header says NCBI taxon ids are used for eukaryotes and *"negative
values based on the GTDB Accessions"* for prokaryotes, and 2,162 of 2,983 genomes carry one, so
a client that validates taxon ids as positive integers rejects most of OMA. And the `Release`
column records which assembly and annotation build each genome came from, which is what you
need when OMA's call disagrees with another resource's.

**Sizes, from the record manifest (2026-12-19).** Most of this release is not a casual download:
`oma-pairs.txt.gz` is **41.7 GB** (and `https://omabrowser.org/All.May2026/oma-pairs.txt.gz` is
served directly, HTTP 200, with that `Content-Length` — no redirect to warn you),
`oma-cds.fa.gz` 8.7 GB, `OMA-foldseek.tgz` 9.6 GB, `oma-seqs.fa.gz` 5.8 GB,
`oma-rdf-turtle.tgz` 3.0 GB, `oma-3di.fa.gz` 4.0 GB. The small ones are `oma-species.txt`
(415,680 bytes), `speciestree.nwk` (279,359) and `speciestree.phyloxml` (1,370,347). For one
gene or one species pair, use the API; the bulk files are for whole-dataset joins. Pass
`zenodo_file(record, name)` any file name to get its size and md5 before committing to a
download.

## What this page could not verify

- **Whether any particular upstream's terms actually restrict redistributing the sequences OMA
  carries.** Establishing that means reading 27 providers' terms and checking what permission
  OMA holds from each; it is not settled here, and OMA's own Exclusions clause explicitly puts
  that work on the user. What *is* established: the carve-out exists in OMA's own words on its
  own Terms of Use page, it names "sequences and annotations" and not the orthology calls, the
  CC BY 4.0 grant is attached in machine-readable metadata to exactly the three relation
  products, and `oma-species.txt` names the upstream per genome so the question can be asked
  per genome rather than in the abstract.
- **The live Terms of Use, About and Download pages.** `https://omabrowser.org/oma/terms_of_use/`,
  `/oma/about/` and `/oma/current/` answer an automated client with HTTP 403 and Cloudflare's
  *"Just a moment…"* JavaScript challenge (reproduced 2026-12-19). The licence text quoted above
  is from Internet Archive snapshots of those pages — two of them, 2023-07-21 and 2026-02-16,
  carrying identical wording — plus the live homepage's embedded metadata, which is served
  without a challenge. Nothing here was read from the live `/oma/terms_of_use/` page itself.
- **Two API endpoints.** `/protein/{id}/hog_derived_orthologs/` and
  `/group/{nr}/close_groups/` returned HTTP 403 with the same Cloudflare challenge page on
  every attempt (three each, 2026-12-19), from an ordinary client that reaches every other
  endpoint on the same host. Whether they are deliberately gated or caught by a rule is not
  established, so neither is documented or used here.
- **A conflicting third-party licence claim.** Issue #644 noted that GlyGen's integrated-sources
  table lists OMA as CC BY-SA 2.5. GlyGen's own dataset API answered with an HTML shell rather
  than data on 2026-12-19, so that entry could not be read to confirm or refute it. It is a
  third party's summary either way; OMA's own agreeing statements govern.
- **OMA's rate limit.** None is published and no rate-limit header is sent. 25 consecutive
  requests all returned 200 and no 429 was observed, which bounds nothing. The helper retries
  429 and 5xx and never converts either into an empty result.
- **Whether the domain coordinates from `/protein/{id}/domains/` are 1-based on the mature
  sequence.** That endpoint reports `length: 394` for P53_HUMAN while the protein record reports
  `sequence_length: 393` and carries 393 residues (and 1,182 cDNA bases = 3 × 394, i.e.
  including the stop codon). The off-by-one is real and measured; which convention the `location`
  strings use was not determined, so this page does not use that endpoint.
- **Whether the `Try it` block runs cleanly on a host with working IPv6.** It was executed on a
  host whose IPv6 route to both Cloudflare and Zenodo was down for the whole session: an IPv6
  connect to `omabrowser.org:443` timed out at 8 s while IPv4 connected in 0.04 s. Because
  `getaddrinfo` returns the three AAAA addresses first and `urllib` has no Happy Eyeballs, a
  single request took **61.8 s** through `urllib` against **0.3 s** through `curl`, which does.
  The live runs recorded here were made with the resolver restricted to IPv4 at the harness
  level; the block itself is unmodified and every reply came from the live services. **If a
  request seems to hang for a minute and then succeeds, this is why, and it is your network
  rather than OMA.** Check with:

  ```bash
  curl -sS -4 -o /dev/null -w 'IPv4 %{http_code} %{time_total}s\n' --max-time 20 https://omabrowser.org/api/version/
  curl -sS -6 -o /dev/null -w 'IPv6 %{http_code} %{time_total}s\n' --max-time 20 https://omabrowser.org/api/version/
  ```

  A healthy host answers `200` on both lines in well under a second. This one answered
  `IPv4 200` in 0.33–0.38 s across runs and `IPv6 000 20.00s` every time, and the second `curl`
  exits 28 — so a non-zero exit from that block is the finding, not a failure of the block.

## Try it

**Data:** the live OMA REST API (`omabrowser.org/api`, release All.May2026, no key) and
`oma-species.txt` (415,680 bytes) from Zenodo record 23757651, version All.May2026.2 — both
CC BY 4.0, both open to anyone. **Run:** the block writes the helper and its checks into a fresh
directory and runs them; it needs network access and took **98 and 100 seconds** end to end on
two runs on 2026-12-19, most of that the 32-page `HUMAN`/`YEAST` walk. It makes about 70 requests and
downloads 406 KB. The 112 stubbed checks run first and need no network at all.

**Expect.** The stubbed part runs first and needs no network. It injects, one at a time, every
failure this API has been seen to produce — HTTP 403 with Cloudflare's challenge page, HTTP 500
with OMA's own HTML error page, 404 with a JSON `detail`, 404 with an HTML body, 429, 503, an
HTML body served with 200, an empty body, a body shorter than its `Content-Length`, a bare
`null`, a BOM, duplicate JSON keys, `NaN`, a body over the cap — and requires each to raise with
its own reason. It then requires that none of the three ways to get a false absence succeeds: a
species code OMA does not know, a non-main isoform's empty `/orthologs/`, and a pagination walk
that stops before `rel="last"`. Checks assert on **values**, not on key presence.

The live part checks invariants and dated observations separately.

- **Invariants** — true whatever the release, so a failure means this page is wrong.
  `sequence_md5` equals the md5 of the sequence OMA sent, and `sequence_length` equals its
  length. One identifier resolves to one entry from six identifier spaces. An OMA group holds at
  most one entry per species. A HOG reply's `hog_id` is the queried HOG or one of its ancestors,
  and every member sits inside it. `oma-species.txt` matches the md5 Zenodo publishes for it.
  Exactly one isoform of a gene is the main one. The relation type and the number of hits agree.
  An `m:1` pair is `1:n` from the other side, with more than one partner there. A malformed
  taxonomic level and a malformed `orthologs()` result are both refused before any request. A
  `Link` header appearing on any of the four endpoints that do not paginate raises on each of
  them. The pinned-object check is two-sided — the real file name resolves from the record and
  the wrong one raises, in the same pass.
- **Observed values on 2026-12-19, release All.May2026** — these move when OMA rebuilds, so a
  mismatch is drift to investigate, not a bug. P04637 → HUMAN31534, 393 aa, OMA group 1458663,
  HOG `HOG:F0782425.2c.7a`; 157 orthologues across 143 species, 130 typed `1:1` and 27 `1:n`;
  one-to-one in `MOUSE` (MOUSE05660), `RATNO` (RATNO03077) and `CHICK` (CHICK68530), one-to-many
  in `DANRE` and `RATRT`, none in `DROME`, `YEAST`, `CAEEL` or `ARATH`; group 1458663 with 88
  members in 88 species across 14 HOGs; the HOG at 25/23 (Primates, the default), 101/83
  (Mammalia) and 130/108 (Euteleostomi); `HUMAN`/`YEAST` 3,124 pairs over 32 pages; 2,983
  genomes from 27 upstream sources.

Checks use explicit tests rather than `assert`, so they also run under `python3 -O`. The whole
block printed `all checks passed (132)` and exited 0 on 2026-12-19 — 112 stubbed and 20 live.

**What was mutation-tested, in both directions.** On 2026-12-19 each of the 90 guards in
`oma.py` written as `if …: raise` was disabled in turn — 90 single-guard mutations — and the
stubbed suite failed on every one. The seven remaining `raise` statements (the two retry
exhaustions, the `NaN` hook, the UTF-8 and taxon-id handlers, the `NotFound` in `get()`, and the
re-raise in the atomic file write) were each removed in turn; six made the suite fail. The one
that did not is the re-raise in the atomic write, which fires only if writing the temporary file
itself throws, and nothing in the suite makes it — so 96 of the module's 97 `raise` statements
are known to be load-bearing, and the one that is not is named here rather than counted as
covered. In the other direction, rewriting every docstring in the module left the suite passing,
so the suite is not failing on incidental change.

Three real defects were found this way and fixed before shipping. The OMA id pattern was pinned
at five digits, and `SALSA120216` — from a genome with more than 99,999 entries — has six, so
the helper rejected 2 of p53's 157 orthologues; one example would never have shown it. The loop
that reads each row's `rel_type` shadowed the release string, so every answer reported its
release as `1:1`. And `hog_members(ident, "")` fell through to OMA's default level, which is a
sub-HOG, instead of being refused.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > oma.py <<'PYEOF'
"""OMA Browser (omabrowser.org) client: pairwise orthologue calls with their relation type,
HOG membership at a named taxonomic level, OMA groups, whole species-pair tables and the
release species file. Standard library only. OMA's orthology data: CC BY 4.0."""
import hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request

API = "https://omabrowser.org/api"
ZENODO = "https://zenodo.org/api/records"
UA = {"User-Agent": "heurekaskills-oma/1.0 (python urllib)"}
TRIES, TIMEOUT, MAX_JSON, MAX_FILE = 4, 30, 512 * 2**20, 2 * 2**30
REL_TYPES = {"1:1", "1:n", "m:1", "m:n"}          # every value seen in All.May2026
OMAID = re.compile(r"[A-Z0-9]{5}[0-9]{5,}")       # HUMAN31534; SALSA120216 in a big genome
HOGID = re.compile(r"HOG:[A-Z]?[0-9]{7}(\.[0-9a-z]+)*")


def _within(hog, ancestor):
    """True when `hog` is `ancestor` or one of its sub-HOGs. A plain startswith would also accept
    HOG:F07824251 under HOG:F0782425, so the boundary has to be the dot."""
    return hog == ancestor or hog.startswith(ancestor + ".")


class OmaError(Exception):
    """The service failed, or answered with something this helper does not recognise.
    Never a statement about orthology."""


class NotFound(OmaError):
    """OMA's JSON 404: the identifier is not in this release. Says nothing about orthologues."""


class AmbiguousId(OmaError):
    """OMA refused the identifier because it matches more than one entry — a gene symbol."""


def _no_dupes(pairs):
    d = {}
    for k, v in pairs:
        if k in d:
            raise OmaError(f"duplicate JSON key {k!r}")
        d[k] = v
    return d


def _bad_constant(c):
    raise OmaError(f"non-JSON number {c}")


def _read(req, cap):
    """One request. Returns (body, headers), checked against Content-Length and the cap."""
    with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
        if r.status != 200:
            raise OmaError(f"HTTP {r.status}")
        n = r.headers.get("Content-Length")
        if n is not None:
            if not (n.isascii() and n.isdigit()):
                raise OmaError(f"bad Content-Length {n!r}")
            n = int(n)
            if n > cap:
                raise OmaError(f"body of {n} bytes is over the {cap}-byte cap")
        body = r.read(cap + 1)
        if len(body) > cap:
            raise OmaError(f"body over the {cap}-byte cap")
        if n is not None and len(body) != n:
            raise OmaError(f"short body: {len(body)} of {n} bytes")
        return body, r.headers


def _detail(raw, ctype):
    """OMA's error bodies are JSON objects with a 'detail' string. Anything else (Cloudflare's
    challenge page, the server's own HTML 500) is not an OMA answer at all."""
    if ctype != "application/json":
        return None
    try:
        d = json.loads(raw)
    except ValueError:
        return None
    return d.get("detail") if isinstance(d, dict) and isinstance(d.get("detail"), str) else None


def get(path, params=None, base=API):
    """GET a JSON endpoint. Returns (object, headers).

    A 404 carrying OMA's JSON 'detail' is NotFound (or AmbiguousId); every other failure —
    5xx, 403, an HTML body under any status, an empty body, a truncated body, a bare null —
    raises OmaError. Nothing here can return an empty result for a failed request."""
    # A path may already carry a query string — that is how a rel="next" URL arrives — so the
    # trailing-slash rule is checked on the path part only.
    if base == API and not path.split("?")[0].endswith("/"):
        raise ValueError(f"OMA API paths end in a slash; {path!r} would be answered with a 301")
    if params and "?" in path:
        raise ValueError(f"{path!r} already has a query string; pass params or a query, not both")
    url = base + path + ("?" + urllib.parse.urlencode(params) if params else "")
    last = None
    for i in range(TRIES):
        req = urllib.request.Request(url, headers={**UA, "Accept": "application/json"})
        try:
            raw, h = _read(req, MAX_JSON)
            ctype = (h.get("Content-Type") or "").split(";")[0].strip()
            if ctype != "application/json":
                raise OmaError(f"content type {ctype!r}, not application/json, from {url}")
            if not raw.strip() or raw.startswith(b"\xef\xbb\xbf"):
                raise OmaError(f"empty body or BOM from {url}")
            obj = json.loads(raw, object_pairs_hook=_no_dupes, parse_constant=_bad_constant)
            if not isinstance(obj, (dict, list)):
                raise OmaError(f"reply is {type(obj).__name__}, not an object or a list, from {url}")
            return obj, h
        except urllib.error.HTTPError as e:
            body = e.read(MAX_JSON)
            det = _detail(body, (e.headers.get("Content-Type") or "").split(";")[0].strip())
            if e.code == 404 and det:
                if "not unique" in det:
                    raise AmbiguousId(f"OMA refused {url}: {det}") from None
                raise NotFound(f"OMA has no record for {url}: {det}") from None
            last = OmaError(f"HTTP {e.code} from {url}" + (f": {det}" if det else
                            f" with a {len(body)}-byte {(e.headers.get('Content-Type') or '?')} body"))
            if e.code < 500 and e.code != 429:
                raise last from None
        except (OmaError, http.client.HTTPException, OSError, ValueError) as e:
            last = e if isinstance(e, OmaError) else OmaError(f"{type(e).__name__}: {e} from {url}")
        if i + 1 < TRIES:
            time.sleep(2 * (i + 1))
    raise last


def _unpaged(h, what):
    """These endpoints return a whole collection in one reply: /orthologs/, /isoforms/,
    /group/{nr}/ and /hog/.../members/ all sent no Link header on 2026-12-19, the largest case
    checked being a 6,341-member HOG at LUCA (3.2 MB). If one ever starts paginating, a client
    that does not look would keep a first page and call it the answer — so look."""
    if h.get("Link"):
        raise OmaError(f"{what} now sends a Link header ({h['Link']}) — it has started "
                       f"paginating and must be followed to the end before its rows are used")


def _str(d, key, where):
    v = d.get(key)
    if not isinstance(v, str) or not v:
        raise OmaError(f"{where}: {key} is {v!r}, not a non-empty string")
    return v


def _int(d, key, where):
    v = d.get(key)
    if type(v) is not int:
        raise OmaError(f"{where}: {key} is {v!r}, not an integer")
    return v


def release():
    """The release string and API version, from the live service. Record the release with every
    answer: orthology calls change between releases."""
    d, _ = get("/version/")
    if not isinstance(d, dict):
        raise OmaError("version reply is not an object")
    oma, api = _str(d, "oma_version", "version"), _str(d, "api_version", "version")
    if re.search(r"\s", oma):
        raise OmaError(f"release string {oma!r} contains whitespace")
    m = re.fullmatch(r"([0-9]+)\.([0-9]+)", api)
    if not m:
        raise OmaError(f"api_version {api!r} is not MAJOR.MINOR")
    if m.group(1) != "1":
        raise OmaError(f"OMA now serves API {api}; every response shape this helper checks was "
                       f"verified against API 1.x and must be re-verified")
    return {"release": oma, "api_version": api}


def genome(code):
    """One OMA genome. Call this before filtering orthologues by a species code: OMA's codes are
    mostly, but not always, UniProt's. NotFound means the code is wrong, not that a species is
    absent from a result."""
    if not isinstance(code, str) or not re.fullmatch(r"[A-Z0-9]{5}", code):
        raise ValueError(f"an OMA species code is five uppercase letters or digits, got {code!r}")
    d, _ = get(f"/genome/{code}/")
    if not isinstance(d, dict):
        raise OmaError("genome reply is not an object")
    if _str(d, "code", "genome") != code:
        raise OmaError(f"asked for genome {code}, reply is for {d.get('code')!r}")
    n = _int(d, "nr_entries", f"genome {code}")
    if n < 1:
        raise OmaError(f"genome {code} reports {n} entries")
    lineage = d.get("lineage")
    if not isinstance(lineage, list) or not lineage or not all(isinstance(x, str) for x in lineage):
        raise OmaError(f"genome {code}: lineage is {str(lineage)[:80]}")
    return {"code": code, "species": _str(d, "species", f"genome {code}"),
            "taxon_id": _int(d, "taxon_id", f"genome {code}"), "nr_entries": n, "lineage": lineage}


def _entry(e, where, full=False):
    """Check one protein record. `full` additionally recomputes the sequence fingerprint."""
    if not isinstance(e, dict):
        raise OmaError(f"{where}: entry is {type(e).__name__}, not an object")
    omaid = _str(e, "omaid", where)
    if not OMAID.fullmatch(omaid):
        raise OmaError(f"{where}: omaid {omaid!r} is not a species code and at least five digits")
    sp = e.get("species")
    if not isinstance(sp, dict):
        raise OmaError(f"{where}: species is {str(sp)[:60]}")
    code = _str(sp, "code", f"{where} species")
    if not omaid.startswith(code):
        raise OmaError(f"{where}: omaid {omaid} does not start with its species code {code}")
    out = {"entry_nr": _int(e, "entry_nr", where), "omaid": omaid,
           "canonicalid": _str(e, "canonicalid", where), "code": code,
           "species": _str(sp, "species", f"{where} species"),
           "length": _int(e, "sequence_length", where),
           "is_main_isoform": e.get("is_main_isoform"),
           "oma_group": _int(e, "oma_group", where), "oma_hog_id": e.get("oma_hog_id")}
    if out["is_main_isoform"] not in (True, False):
        raise OmaError(f"{where}: is_main_isoform is {out['is_main_isoform']!r}")
    if not isinstance(out["oma_hog_id"], str):
        raise OmaError(f"{where}: oma_hog_id is {out['oma_hog_id']!r}, not a string")
    if out["oma_hog_id"] and not HOGID.fullmatch(out["oma_hog_id"]):
        raise OmaError(f"{where}: oma_hog_id {out['oma_hog_id']!r} is not a HOG id")
    if out["length"] < 1:
        raise OmaError(f"{where}: sequence_length is {out['length']}")
    if full:
        seq = _str(e, "sequence", where)
        if len(seq) != out["length"]:
            raise OmaError(f"{where}: sequence_length {out['length']} but {len(seq)} residues")
        md5 = hashlib.md5(seq.encode()).hexdigest()
        if md5 != e.get("sequence_md5"):
            raise OmaError(f"{where}: sequence_md5 {e.get('sequence_md5')!r}, md5 of the sequence "
                           f"is {md5}")
        out["sequence"] = seq
        out["sequence_md5"] = md5
    return out


def protein(ident, full=True):
    """One OMA entry. `ident` may be a UniProt accession or entry name, an Ensembl gene or
    protein id, an OMA id (HUMAN31534) or an OMA entry number. A gene symbol raises AmbiguousId."""
    if not isinstance(ident, str) or not ident.strip() or re.search(r"[\s/?#]", ident):
        raise ValueError(f"not an identifier: {ident!r}")
    d, _ = get(f"/protein/{urllib.parse.quote(ident, safe='')}/")
    return _entry(d, f"protein {ident}", full=full)


def main_isoform(ident):
    """The entry OMA placed in a group and a HOG. A non-main isoform carries oma_group 0, an
    empty oma_hog_id, and an EMPTY ORTHOLOGUE LIST under HTTP 200 — so resolve to the main
    isoform before asking anything about orthology."""
    e = protein(ident, full=False)
    if e["is_main_isoform"]:
        if not e["oma_group"] and not e["oma_hog_id"]:
            raise OmaError(f"{e['omaid']} is the main isoform yet sits in no group and no HOG; "
                           f"OMA's orthology answers for it would be empty for an unknown reason")
        return e
    d, h = get(f"/protein/{e['entry_nr']}/isoforms/")
    _unpaged(h, f"/protein/{e['entry_nr']}/isoforms/")
    if not isinstance(d, list) or not d:
        raise OmaError(f"{e['omaid']} is not the main isoform and /isoforms/ returned "
                       f"{type(d).__name__} of {len(d) if isinstance(d, list) else '?'}")
    mains = [_entry(x, f"isoform of {e['omaid']}") for x in d]
    mains = [x for x in mains if x["is_main_isoform"]]
    if len(mains) != 1:
        raise OmaError(f"{e['omaid']}: {len(mains)} main isoforms among {len(d)} isoforms")
    if mains[0]["code"] != e["code"]:
        raise OmaError(f"{e['omaid']}: its main isoform {mains[0]['omaid']} is in another genome")
    return mains[0]


def orthologs(ident):
    """Every pairwise orthologue OMA infers for one entry, with its relation type.

    Returns (release, query_entry, rows). `rel_type` reads query:target — "1:1", "1:n", "m:1"
    or "m:n". This endpoint does NOT paginate and ignores per_page; the whole list comes back
    in one reply, so a Link header on it would mean the shape has changed."""
    rel = release()["release"]
    e = main_isoform(ident)
    d, h = get(f"/protein/{e['entry_nr']}/orthologs/")
    _unpaged(h, f"/protein/{e['entry_nr']}/orthologs/")
    if not isinstance(d, list):
        raise OmaError(f"orthologs reply is {type(d).__name__}, not a list")
    out = []
    for x in d:
        o = _entry(x, f"ortholog of {e['omaid']}")
        kind = x.get("rel_type")
        if kind not in REL_TYPES:
            raise OmaError(f"ortholog {o['omaid']}: rel_type {kind!r} is not one of "
                           f"{sorted(REL_TYPES)}")
        dist, score = x.get("distance"), x.get("score")
        for name, v in (("distance", dist), ("score", score)):
            if not isinstance(v, (int, float)) or isinstance(v, bool) or v != v or v < 0:
                raise OmaError(f"ortholog {o['omaid']}: {name} is {v!r}")
        if o["omaid"] == e["omaid"]:
            raise OmaError(f"{e['omaid']} is listed as its own ortholog")
        out.append({**o, "rel_type": kind, "distance": float(dist), "score": float(score)})
    if len({x["entry_nr"] for x in out}) != len(out):
        raise OmaError(f"the same entry appears twice among {e['omaid']}'s orthologs")
    return rel, e, out


def ortholog_in(answer, code):
    """Is there an orthologue in genome `code`, and is it one-to-one?

    `answer` is the tuple orthologs() returned, so several species cost one fetch. Returns a
    verdict from a closed set — "one-to-one", "one-to-many" or "none" — plus the matching
    entries and the release. "none" is a claim about biology, so it is returned only after the
    species code has been confirmed to be a genome in this release, and orthologs() has already
    refused to hand back an empty list for an entry that is not a main isoform in a group or a
    HOG. Every other outcome raises."""
    if not (isinstance(answer, tuple) and len(answer) == 3 and isinstance(answer[0], str)
            and isinstance(answer[1], dict) and isinstance(answer[2], list)):
        raise ValueError("pass the tuple orthologs() returned, not a bare list of orthologues")
    rel, e, orth = answer
    g = genome(code)                                   # a wrong code is NotFound, never "none"
    if e["code"] == code:
        raise ValueError(f"{e['omaid']} is itself in {code}; orthologues are between species")
    hits = sorted((x for x in orth if x["code"] == code), key=lambda x: -x["score"])
    if not hits:
        verdict = "none"
    elif len(hits) == 1 and hits[0]["rel_type"] == "1:1":
        verdict = "one-to-one"
    else:
        verdict = "one-to-many"
        if any(x["rel_type"] == "1:1" for x in hits):
            raise OmaError(f"{e['omaid']}: {len(hits)} orthologues in {code} and one of them is "
                           f"typed 1:1 — the relation type and the count disagree")
    return {"release": rel, "query": e, "target": g, "verdict": verdict, "orthologs": hits}


def oma_group(ident):
    """The OMA group containing `ident`: a clique of entries that are pairwise orthologues of
    one another, with AT MOST ONE ENTRY PER SPECIES. Not a HOG — a group's members can sit in
    many different HOGs."""
    e = main_isoform(ident)
    if not e["oma_group"]:
        raise OmaError(f"{e['omaid']} is in no OMA group (oma_group 0)")
    d, h = get(f"/group/{e['oma_group']}/")
    _unpaged(h, f"/group/{e['oma_group']}/")
    if not isinstance(d, dict):
        raise OmaError("group reply is not an object")
    nr = _int(d, "group_nr", "group")
    if nr != e["oma_group"]:
        raise OmaError(f"asked for group {e['oma_group']}, reply is group {nr}")
    members = d.get("members")
    if not isinstance(members, list) or not members:
        raise OmaError(f"group {nr}: members is {str(members)[:60]}")
    out = [_entry(x, f"group {nr} member") for x in members]
    codes = [x["code"] for x in out]
    if len(set(codes)) != len(codes):
        raise OmaError(f"group {nr} has two entries from one species — an OMA group holds at "
                       f"most one per species")
    if not any(x["entry_nr"] == e["entry_nr"] for x in out):
        raise OmaError(f"group {nr} does not list {e['omaid']}, which named it")
    if any(x["oma_group"] != nr for x in out):
        raise OmaError(f"group {nr} lists a member whose own oma_group differs")
    return {"group_nr": nr, "description": d.get("description"), "fingerprint": d.get("fingerprint"),
            "members": out, "hogs": sorted({x["oma_hog_id"] for x in out if x["oma_hog_id"]})}


def hog_members(ident, level=None):
    """Members of the HOG containing `ident`, at one taxonomic level.

    THE DEFAULT IS NOT THE ROOT. With no level OMA answers at the level where the entry's
    sub-HOG is defined, which can be a small fraction of the root HOG; and when you ask above
    the sub-HOG, the hog_id in the reply loses its suffix. So the hog_id and the level are read
    back from the reply, never assumed. A level above the HOG's root is answered with an HTML
    HTTP 500, which this helper raises rather than reporting as an empty HOG."""
    if level is not None and (not isinstance(level, str) or not level.strip()):
        raise ValueError(f"a level is a taxon name such as 'Euteleostomi' or 'Homo sapiens', "
                         f"got {level!r}; None asks for OMA's default, which is not the root")
    e = main_isoform(ident)
    if not e["oma_hog_id"]:
        raise OmaError(f"{e['omaid']} is in no HOG (oma_hog_id is empty)")
    # A multi-word level is form-encoded to level=Homo+sapiens, which OMA accepts (checked
    # against level=Homo%20sapiens: both answered "Homo sapiens" with the same member).
    p = {"level": level} if level is not None else None
    d, h = get(f"/hog/{urllib.parse.quote(e['oma_hog_id'], safe='')}/members/", p)
    _unpaged(h, f"/hog/{e['oma_hog_id']}/members/")
    if not isinstance(d, dict):
        raise OmaError("hog members reply is not an object")
    hog_id, lv = _str(d, "hog_id", "hog"), _str(d, "level", "hog")
    if not HOGID.fullmatch(hog_id):
        raise OmaError(f"hog_id {hog_id!r} in the reply is not a HOG id")
    if not _within(e["oma_hog_id"], hog_id):
        raise OmaError(f"asked about {e['oma_hog_id']}, reply is for {hog_id}, which is not one "
                       f"of its ancestors")
    if level is not None and lv != level:
        raise OmaError(f"asked for level {level!r}, reply is at {lv!r}")
    members = d.get("members")
    if not isinstance(members, list) or not members:
        raise OmaError(f"HOG {hog_id} at {lv}: members is {str(members)[:60]}")
    out = [_entry(x, f"HOG {hog_id} member") for x in members]
    if len({x["entry_nr"] for x in out}) != len(out):
        raise OmaError(f"HOG {hog_id} at {lv} lists an entry twice")
    for x in out:
        if not _within(x["oma_hog_id"], hog_id):
            raise OmaError(f"HOG {hog_id} at {lv} lists {x['omaid']}, whose own hog id is "
                           f"{x['oma_hog_id']!r}")
    if not any(x["entry_nr"] == e["entry_nr"] for x in out):
        raise OmaError(f"HOG {hog_id} at {lv} does not list {e['omaid']}, which named it")
    return {"hog_id": hog_id, "level": lv, "query": e, "members": out,
            "species": sorted({x["code"] for x in out})}


_NEXT = re.compile(r'<([^>]+)>;\s*rel="(next|last)"')


def _links(h):
    return {rel: url for url, rel in _NEXT.findall(h.get("Link") or "")}


def pairs(code1, code2, cap=100_000):
    """Every orthologous pair between two genomes, following the Link header to the end.

    This endpoint paginates at 100 rows and announces rel="next" and rel="last". An unfollowed
    first page is 100 rows of however many there are, and reads exactly like a complete answer.
    The walk stops only when a page sends no rel="next", and the number of pages walked is
    checked against the page number in rel="last"."""
    if code1 == code2:
        raise ValueError("a species pair needs two different genomes")
    g1, g2 = genome(code1), genome(code2)
    path, params, rows, pages, last_page, seen = f"/pairs/{code1}/{code2}/", None, [], 0, None, set()
    while True:
        d, h = get(path, params)
        pages += 1
        if not isinstance(d, list):
            raise OmaError(f"pairs page {pages} is {type(d).__name__}, not a list")
        if not d and pages == 1:
            raise OmaError(f"pairs/{code1}/{code2}/ returned an empty first page; OMA has no "
                           f"pair table for these genomes or the request failed")
        link = _links(h)
        if "last" in link:
            n = urllib.parse.parse_qs(urllib.parse.urlparse(link["last"]).query).get("page", [None])[0]
            if not (n or "").isdigit():
                raise OmaError(f"rel=\"last\" has no page number: {link['last']}")
            if last_page is not None and int(n) != last_page:
                raise OmaError(f"rel=\"last\" moved from page {last_page} to {n} mid-walk")
            last_page = int(n)
        for x in d:
            a, b = _entry(x.get("entry_1") or {}, "pair entry_1"), _entry(x.get("entry_2") or {}, "pair entry_2")
            kind = x.get("rel_type")
            if kind not in REL_TYPES:
                raise OmaError(f"pair {a['omaid']}/{b['omaid']}: rel_type {kind!r}")
            if (a["code"], b["code"]) != (code1, code2):
                raise OmaError(f"pair from {a['code']}/{b['code']}, asked for {code1}/{code2}")
            key = (a["entry_nr"], b["entry_nr"])
            if key in seen:
                raise OmaError(f"pair {a['omaid']}/{b['omaid']} appears twice")
            seen.add(key)
            rows.append((a, b, kind))
        if len(rows) > cap:
            raise OmaError(f"over {cap} pairs; raise cap deliberately ({code1}/{code2} is large)")
        nxt = link.get("next")
        if not nxt:
            break
        u = urllib.parse.urlparse(nxt)
        if f"{u.scheme}://{u.netloc}{u.path}" != API + path:
            raise OmaError(f"rel=\"next\" points outside {path}: {nxt}")
        params = dict(urllib.parse.parse_qsl(u.query)) or None
    if last_page is None:
        raise OmaError(f"pairs/{code1}/{code2}/ sent no rel=\"last\"; cannot tell a complete walk "
                       f"from a truncated one")
    if pages != last_page:
        raise OmaError(f"walked {pages} pages but rel=\"last\" said {last_page}")
    return {"genomes": (g1, g2), "pages": pages, "pairs": rows}


# ---- the release files -------------------------------------------------------------------
# omabrowser.org/<release>/<file> is a 302 to one Zenodo version record. The release string the
# API reports ("All.May2026") is NOT a pin: three Zenodo versions share it. Pin the record id.

SPECIES_RECORD = "23757651"            # Zenodo version All.May2026.2, DOI 10.5281/zenodo.23757651


def zenodo_file(record, name):
    """The manifest entry Zenodo publishes for one file of one version record: its size and its
    md5. Raises NotFound naming the record and the file when the record no longer carries it."""
    d, _ = get(f"/{record}", base=ZENODO)
    if not isinstance(d, dict):
        raise OmaError("Zenodo record reply is not an object")
    files = d.get("files")
    if not isinstance(files, list) or not files:
        raise OmaError(f"Zenodo record {record} lists no files")
    lic = (d.get("metadata") or {}).get("license") or {}
    hit = [f for f in files if f.get("key") == name]
    if len(hit) != 1:
        raise NotFound(f"Zenodo record {record} ({d.get('metadata', {}).get('version')}) carries "
                       f"{len(hit)} files named {name!r}, of {len(files)}: "
                       f"{sorted(f.get('key') for f in files)[:6]}…")
    f = hit[0]
    size, chk = _int(f, "size", f"{record}/{name}"), _str(f, "checksum", f"{record}/{name}")
    if not chk.startswith("md5:") or not re.fullmatch(r"[0-9a-f]{32}", chk[4:]):
        raise OmaError(f"{record}/{name}: checksum {chk!r} is not an md5")
    return {"record": record, "version": d.get("metadata", {}).get("version"),
            "license": lic.get("id"), "name": name, "size": size, "md5": chk[4:]}


def species_file(dest=".", record=SPECIES_RECORD):
    """Download oma-species.txt for the pinned release, check it against Zenodo's own manifest,
    write it with a sidecar, and return {code: row}. The Source column names the upstream the
    sequences for each genome came from — the third parties OMA's licence note points at."""
    meta = zenodo_file(record, "oma-species.txt")
    if meta["license"] != "cc-by-4.0":
        raise OmaError(f"Zenodo record {record} is licensed {meta['license']!r}, not cc-by-4.0")
    url = f"https://zenodo.org/records/{record}/files/oma-species.txt?download=1"
    last = None
    for i in range(TRIES):
        try:
            raw, h = _read(urllib.request.Request(url, headers=UA), MAX_FILE)
            if len(raw) != meta["size"]:
                raise OmaError(f"wrong size: {len(raw)} bytes, the manifest says {meta['size']}")
            got = hashlib.md5(raw).hexdigest()
            if got != meta["md5"]:
                raise OmaError(f"wrong md5: {got}, the manifest says {meta['md5']}")
            break
        except urllib.error.HTTPError as e:
            last = OmaError(f"HTTP {e.code} for {url}")
            if e.code == 404:
                raise NotFound(f"oma-species.txt is gone from Zenodo record {record}") from None
        except (OmaError, http.client.HTTPException, OSError) as e:
            last = e if isinstance(e, OmaError) else OmaError(f"{type(e).__name__}: {e}")
        time.sleep(2 * (i + 1))
    else:
        raise last
    table = _parse_species(raw)
    os.makedirs(dest, exist_ok=True)
    for target, data in ((os.path.join(dest, f"oma-species.{meta['md5']}.txt"), raw),
                         (os.path.join(dest, "oma-species.oma.json"),
                          json.dumps({**meta, "file": f"oma-species.{meta['md5']}.txt",
                                      "url": url, "genomes": len(table),
                                      "last_modified": h.get("Last-Modified")}, indent=1).encode())):
        fd, tmp = tempfile.mkstemp(dir=dest, prefix=".oma-")
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(data)
            os.replace(tmp, target)
        except BaseException:
            if os.path.exists(tmp):
                os.unlink(tmp)
            raise
    return table


SPECIES_HEADER = ["OMA_Code", "OMA_Taxon_ID", "NCBI_Taxon_ID", "GTDB_Accession",
                  "Scientific_Name", "Source", "Release"]


def _parse_species(raw):
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as e:
        raise OmaError(f"oma-species.txt is not UTF-8: {e}") from e
    lines = [l for l in text.split("\n") if l and not l.startswith("#")]
    if not lines or lines[0].split("\t") != SPECIES_HEADER:
        raise OmaError(f"oma-species.txt header is {lines[0].split(chr(9)) if lines else None}, "
                       f"expected {SPECIES_HEADER}")
    out = {}
    for n, line in enumerate(lines[1:], 2):
        f = line.split("\t")
        if len(f) != len(SPECIES_HEADER):
            raise OmaError(f"oma-species.txt line {n} has {len(f)} columns, not {len(SPECIES_HEADER)}")
        row = dict(zip(SPECIES_HEADER, f))
        if not re.fullmatch(r"[A-Z0-9]{5}", row["OMA_Code"]):
            raise OmaError(f"oma-species.txt line {n}: {row['OMA_Code']!r} is not a species code")
        if row["OMA_Code"] in out:
            raise OmaError(f"oma-species.txt lists {row['OMA_Code']} twice")
        try:
            int(row["OMA_Taxon_ID"])
        except ValueError:
            raise OmaError(f"oma-species.txt line {n}: taxon id {row['OMA_Taxon_ID']!r}") from None
        out[row["OMA_Code"]] = row
    if not out:
        raise OmaError("oma-species.txt has a header and no genomes")
    return out
PYEOF
cat > test_oma.py <<'PYEOF'
"""Checks for oma.py: stubbed failure cases first, then live facts (measured 2026-12-19).

The stubbed part injects every way OMA has been seen to fail — HTTP 404, 429, 500, 503, an
HTML body under 200, an empty body, a truncated body, a bare null — and requires each to raise.
None of them may come back as an empty orthologue list, because "no orthologue in that species"
is a claim about biology.
"""
import email.message, hashlib, io, json, os, shutil, tempfile, urllib.error
import oma

n_ok = 0


def ok(msg):
    global n_ok
    n_ok += 1
    print("ok  ", msg)


def need(cond, msg):
    """A check that runs whatever Python's -O setting (an assert statement would be skipped)."""
    if not cond:
        raise AssertionError(msg)


def raises(exc, fn, *a, text="", **kw):
    try:
        fn(*a, **kw)
    except Exception as e:
        if type(e) is not exc:
            raise AssertionError(f"expected {exc.__name__}, got {type(e).__name__}: {e}") from e
        if text not in str(e):
            raise AssertionError(f"{exc.__name__} message {str(e)!r} lacks {text!r}") from e
        return e
    raise AssertionError(f"expected {exc.__name__}, nothing raised")


class Resp:
    def __init__(self, body, ctype="application/json", status=200, length=True, extra=None):
        self.body = body if isinstance(body, bytes) else json.dumps(body).encode()
        self.status = status
        self.headers = email.message.Message()
        if ctype:
            self.headers["Content-Type"] = ctype
        if length is True:
            self.headers["Content-Length"] = str(len(self.body))
        elif length is not None:
            self.headers["Content-Length"] = str(length)
        for k, v in (extra or {}).items():
            self.headers[k] = v

    def read(self, n=-1):
        return self._f.read(n)

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


def err(code, body=b'{"detail": "boom"}', ctype="application/json"):
    h = email.message.Message()
    h["Content-Type"] = ctype
    return urllib.error.HTTPError("u", code, "x", h, io.BytesIO(body))


class Net:
    """Serves queued replies; each item is a Resp or an exception. Records the URLs asked for."""
    def __init__(self, *items):
        self.items, self.urls = list(items), []

    def __call__(self, req, timeout=None):
        self.urls.append(req.full_url)
        if not self.items:
            raise AssertionError(f"unexpected request {req.full_url}")
        x = self.items.pop(0)
        if isinstance(x, BaseException):
            raise x
        x._f = io.BytesIO(x.body)        # a reply reused in a list is served whole each time
        return x


def use(*items):
    net = Net(*items)
    oma.urllib.request.urlopen = net
    return net


# ---- fixtures: the shapes OMA actually sends -----------------------------------------------
VER = {"oma_version": "All.Test2026", "api_version": "1.11"}
GEN = {"code": "MOUSE", "taxon_id": 10090, "species": "Mus musculus", "nr_entries": 67158,
       "lineage": ["Mus musculus", "Mus", "Muridae"]}
SEQ = "MEEPQSD"
MD5 = hashlib.md5(SEQ.encode()).hexdigest()


def entry(omaid="HUMAN31534", nr=24438216, canon="P53_HUMAN", main=True, group=1458663,
          hog="HOG:F0782425.2c.7a", code="HUMAN", species="Homo sapiens", seq=True, **extra):
    e = {"entry_nr": nr, "omaid": omaid, "canonicalid": canon, "sequence_length": len(SEQ),
         "sequence_md5": MD5, "is_main_isoform": main, "oma_group": group, "oma_hog_id": hog,
         "species": {"code": code, "taxon_id": 9606, "species": species}}
    if seq:
        e["sequence"] = SEQ
    e.update(extra)
    return e


def orth(omaid="MOUSE05660", nr=1, canon="P53_MOUSE", code="MOUSE", rel="1:1",
         hog="HOG:F0782425.2c", group=851255, **kw):
    return entry(omaid=omaid, nr=nr, canon=canon, code=code, species="Mus musculus", seq=False,
                 group=group, hog=hog, rel_type=rel, distance=23.3, score=3038.6, **kw)


def parsed(e):
    """An API-shaped record put through the helper's own checker, so a fixture that the helper
    would refuse cannot be used to set up a later check."""
    out = oma._entry(e, "fixture", full="sequence" in e)
    for k in ("rel_type", "distance", "score"):
        if k in e:
            out[k] = e[k]
    return out


def answer_for(*rows, release="All.Test2026", query=None):
    """The tuple orthologs() returns, built through the helper's own record checker."""
    return (release, parsed(query or entry()), [parsed(r) for r in rows])


def link(**rels):
    return {"Link": ", ".join(f'<{u}>; rel="{r}"' for r, u in rels.items())}


def pair_page(rows, **rels):
    return Resp(rows, extra=link(**rels) if rels else None)


def pair(a_nr, b_nr, rel="1:1"):
    return {"entry_1": entry(omaid=f"HUMAN{a_nr:05d}", nr=a_nr, canon=f"A{a_nr}", code="HUMAN",
                             seq=False),
            "entry_2": entry(omaid=f"YEAST{b_nr:05d}", nr=100000 + b_nr, canon=f"B{b_nr}",
                             code="YEAST", species="Saccharomyces cerevisiae", seq=False),
            "rel_type": rel}


ZEN_FILE = b"""# header
OMA_Code\tOMA_Taxon_ID\tNCBI_Taxon_ID\tGTDB_Accession\tScientific_Name\tSource\tRelease
HUMAN\t9606\t9606\tn/a\tHomo sapiens\tEnsembl\tEnsembl 112
ACAM1\t-644103924\t329726\tRS_GCF_000018105.1\tAcaryochloris marina\tNCBI\t18-MAR-2008
"""


def zen(name="oma-species.txt", body=ZEN_FILE, lic="cc-by-4.0", version="All.Test2026.2"):
    return {"metadata": {"license": {"id": lic}, "version": version},
            "files": [{"key": name, "size": len(body),
                       "checksum": "md5:" + hashlib.md5(body).hexdigest()}]}


# ---- stubbed checks -------------------------------------------------------------------------
def stubs():
    sleep, real = oma.time.sleep, oma.urllib.request.urlopen
    oma.time.sleep = lambda s: None
    try:
        _transport()
        _absence()
        _shapes()
        _pagination()
        _files()
    finally:
        oma.time.sleep, oma.urllib.request.urlopen = sleep, real   # live part gets real retries
    print(f"stubbed checks passed ({n_ok})")


def _transport():
    """Every failure mode the brief names, injected one at a time."""
    # an HTML body served with 200 — the failure that looks most like success
    use(*[Resp(b"<!DOCTYPE html><html>Just a moment...", "text/html")] * oma.TRIES)
    raises(oma.OmaError, oma.release, text="content type 'text/html'")
    ok("HTML served with HTTP 200 is refused, not parsed")
    # HTTP 500 with Cloudflare/Django HTML, retried then refused
    n = use(*[err(500, b"<!DOCTYPE html>OUPS !", "text/html")] * oma.TRIES)
    e = raises(oma.OmaError, oma.release, text="HTTP 500")
    need("text/html" in str(e), f"the error names the body type: {e}")
    need(len(n.urls) == oma.TRIES, f"{len(n.urls)} attempts, expected {oma.TRIES}")
    ok("HTTP 500 with an HTML body is retried, then refused with its status and body type")
    for code in (429, 503):
        n = use(*[err(code, b"", "text/html")] * oma.TRIES)
        raises(oma.OmaError, oma.release, text=f"HTTP {code}")
        need(len(n.urls) == oma.TRIES, f"HTTP {code} was not retried {oma.TRIES} times")
    ok("HTTP 429 and 503 are retried, then refused")
    n = use(err(503), Resp(VER))
    need(oma.release()["release"] == "All.Test2026", "recovered")
    need(len(n.urls) == 2, "two attempts")
    ok("a transient 503 followed by a good reply is used")
    # 403: Cloudflare's challenge on hog_derived_orthologs/ and close_groups/ — not retried, and
    # emphatically not a NotFound
    n = use(err(403, b"<!DOCTYPE html>Just a moment...", "text/html"))
    raises(oma.OmaError, oma.release, text="HTTP 403")
    need(len(n.urls) == 1, "403 must not be retried")
    ok("HTTP 403 (a bot challenge) raises OmaError, never NotFound")
    # bodies
    use(*[Resp(b"", "application/json", length=0)] * oma.TRIES)
    raises(oma.OmaError, oma.release, text="empty body")
    ok("an empty body is refused")
    use(*[Resp(json.dumps(VER).encode(), status=301)] * oma.TRIES)
    raises(oma.OmaError, oma.release, text="HTTP 301")
    ok("a non-200 status that reaches the reader is refused")
    use(*[Resp(json.dumps(VER).encode(), length=99999)] * oma.TRIES)
    raises(oma.OmaError, oma.release, text="short body")
    ok("a body shorter than Content-Length is refused (truncation)")
    use(*[Resp(json.dumps(VER).encode(), length="12x")] * oma.TRIES)
    raises(oma.OmaError, oma.release, text="bad Content-Length")
    ok("a non-numeric Content-Length is refused")
    use(*[Resp(b"null")] * oma.TRIES)
    raises(oma.OmaError, oma.release, text="reply is NoneType")
    ok("a bare null is refused, not read as an absent record")
    use(*[Resp(b"\xef\xbb\xbf" + json.dumps(VER).encode())] * oma.TRIES)
    raises(oma.OmaError, oma.release, text="BOM")
    ok("a BOM is refused")
    use(*[Resp(b'{"oma_version": "a", "oma_version": "b", "api_version": "1.1"}')] * oma.TRIES)
    raises(oma.OmaError, oma.release, text="duplicate JSON key")
    ok("duplicate JSON keys are refused")
    use(*[Resp(b'{"oma_version": NaN, "api_version": "1.1"}')] * oma.TRIES)
    raises(oma.OmaError, oma.release, text="non-JSON number")
    ok("NaN is refused")
    cap = oma.MAX_JSON
    try:
        oma.MAX_JSON = 10
        use(*[Resp(json.dumps(VER).encode(), length=None)] * oma.TRIES)
        raises(oma.OmaError, oma.release, text="body over the 10-byte cap")
        ok("a body over the cap is refused when no length is given")
        use(*[Resp(json.dumps(VER).encode())] * oma.TRIES)
        raises(oma.OmaError, oma.release, text="bytes is over the 10-byte cap")
        ok("a declared length over the cap is refused before the body is read")
    finally:
        oma.MAX_JSON = cap
    # 404s
    use(err(404, b'{"detail": "requested id \'ZZZ\' is unknown"}'))
    raises(oma.NotFound, oma.protein, "ZZZ", text="is unknown")
    ok("OMA's JSON 404 is NotFound — about the identifier, never about orthology")
    use(err(404, b'{"detail": "requested id \'TP53\' is not unique"}'))
    e = raises(oma.AmbiguousId, oma.protein, "TP53", text="not unique")
    need(not isinstance(e, oma.NotFound), "AmbiguousId must not be a NotFound subclass")
    ok("a gene symbol OMA calls 'not unique' raises AmbiguousId, distinct from NotFound")
    n = use(*[err(404, b"<!DOCTYPE html>404", "text/html")] * oma.TRIES)
    e = raises(oma.OmaError, oma.protein, "P04637", text="HTTP 404")
    need(type(e) is oma.OmaError, f"an HTML 404 must not be NotFound, got {type(e).__name__}")
    need(len(n.urls) == 1, "an HTML 404 is not retried")
    ok("a 404 with an HTML body is OmaError, not NotFound — a proxy's 404 is not OMA's")
    # paths
    raises(ValueError, oma.get, "/version", text="301")
    raises(ValueError, oma.get, "/protein/P04637", text="301")
    raises(ValueError, oma.get, "/genome?page=2", text="301")
    ok("an OMA API path without a trailing slash is refused before the request — OMA answers it "
       "with a 301, and a client that does not follow redirects would see only that")
    n = use(Resp([GEN]))
    got, _ = oma.get("/genome/?page=2")
    need(got == [GEN] and n.urls == ["https://omabrowser.org/api/genome/?page=2"],
         f"{n.urls} -> {got}")
    ok("a path that already carries a query string is accepted, which is how a rel=\"next\" URL "
       "arrives, and is sent unchanged")
    raises(ValueError, oma.get, "/genome/?page=2", {"page": "3"}, text="query string")
    ok("a path with a query string plus params is refused rather than one silently winning")
    # version
    use(Resp({**VER, "api_version": "2.0"}))
    raises(oma.OmaError, oma.release, text="API 2.0")
    ok("an API major version change is refused loudly, not read as business as usual")
    for bad in ({**VER, "api_version": "one"}, {**VER, "oma_version": "All May 2026"},
                {**VER, "oma_version": ""}, {"api_version": "1.11"}):
        use(Resp(bad))
        raises(oma.OmaError, oma.release)
    ok("a malformed release string or api_version is refused")
    use(Resp([VER]))
    raises(oma.OmaError, oma.release, text="version reply is not an object")
    use(Resp([GEN]))
    raises(oma.OmaError, oma.genome, "MOUSE", text="genome reply is not an object")
    ok("a JSON list where OMA sends an object is refused on /version/ and /genome/")


def _absence():
    """The central rule: an error, a bad code or a non-main isoform must never read as
    'this gene has no orthologue in that species'."""
    # a wrong species code is NotFound from genome(), so no verdict is ever produced
    answer = answer_for(orth())
    use(err(404, b'{"detail": "b\'ZZZZZ\' is unknown"}'))
    raises(oma.NotFound, oma.ortholog_in, answer, "ZZZZZ", text="is unknown")
    ok("a species code OMA does not know is NotFound — never the verdict 'none'")
    n = use()
    for bad in (answer[2], list(answer), None, (answer[0], answer[1]),
                (answer[0], answer[1], answer[1]), (None, answer[1], answer[2])):
        raises(ValueError, oma.ortholog_in, bad, "MOUSE", text="tuple orthologs() returned")
    need(not n.urls, f"no request was made: {n.urls}")
    ok("ortholog_in refuses anything but the tuple orthologs() returned, so a bare list of "
       "orthologues cannot be passed in with the release and the query entry dropped")
    n = use()
    for bad in ("RAT", "rat", "TOOLONG", "Mouse", ""):
        raises(ValueError, oma.ortholog_in, answer, bad, text="five uppercase")
    need(not n.urls, f"no request was made: {n.urls}")
    ok("a code that is not five uppercase characters — UniProt's three-letter RAT among them — is "
       "refused before any request, so it cannot come back as 'none'")
    # the verdicts themselves
    use(Resp(GEN))
    r = oma.ortholog_in(answer, "MOUSE")
    need(r["verdict"] == "one-to-one", f"verdict {r['verdict']}")
    need([x["omaid"] for x in r["orthologs"]] == ["MOUSE05660"], "the entry is returned")
    need(r["release"] == "All.Test2026", "the release travels with the answer")
    ok("one 1:1 orthologue gives the verdict one-to-one, with the entry and the release")
    two = answer_for(orth(omaid="DANRE35793", nr=2, code="DANRE", rel="1:n"),
                     orth(omaid="DANRE49028", nr=3, code="DANRE", rel="1:n"))
    use(Resp({**GEN, "code": "DANRE", "species": "Danio rerio"}))
    need(oma.ortholog_in(two, "DANRE")["verdict"] == "one-to-many", "two 1:n orthologues")
    ok("two orthologues typed 1:n give one-to-many, not one-to-one")
    use(Resp({**GEN, "code": "DROME", "species": "Drosophila melanogaster"}))
    r = oma.ortholog_in(answer, "DROME")
    need(r["verdict"] == "none" and r["orthologs"] == [], "genuine absence")
    ok("zero orthologues in a genome OMA does hold gives the verdict none — the one biological claim")
    bad = answer_for(orth(omaid="DANRE35793", nr=2, code="DANRE", rel="1:1"),
                     orth(omaid="DANRE49028", nr=3, code="DANRE", rel="1:n"))
    use(Resp({**GEN, "code": "DANRE"}))
    raises(oma.OmaError, oma.ortholog_in, bad, "DANRE", text="the relation type and the count disagree")
    ok("two orthologues where one is typed 1:1 is a contradiction and raises")
    use(Resp({**GEN, "code": "HUMAN", "species": "Homo sapiens"}))
    raises(ValueError, oma.ortholog_in, answer, "HUMAN", text="orthologues are between species")
    ok("asking for an orthologue in the query's own genome is refused")
    for bad_gen in ({**GEN, "code": "MOUSX"}, {**GEN, "nr_entries": 0}, {**GEN, "lineage": []},
                    {**GEN, "lineage": "Mus"}, {**GEN, "taxon_id": "10090"}):
        use(Resp(bad_gen))
        raises(oma.OmaError, oma.genome, "MOUSE")
    ok("a genome reply for another code, with no entries or a bad lineage, is refused")
    use(Resp({**GEN, "code": "UC098", "taxon_id": -390384419}))
    need(oma.genome("UC098")["taxon_id"] < 0, "negative taxon ids are normal for prokaryotes")
    ok("a negative taxon id (OMA's GTDB-derived prokaryote ids) is accepted")

    # the quiet one: a non-main isoform answers /orthologs/ with [] under HTTP 200
    iso = entry(omaid="HUMAN31536", nr=24438218, main=False, group=0, hog="")
    n = use(Resp(iso), Resp([entry(omaid="HUMAN31533", nr=24438215, main=False, group=0, hog="",
                                   seq=False), entry(seq=False)]),
            Resp([orth()]))
    rel_, q, rows = ("x", None, None)
    use(Resp(VER), Resp(iso), Resp([entry(omaid="HUMAN31533", nr=24438215, main=False, group=0,
                                          hog="", seq=False), entry(seq=False)]), Resp([orth()]))
    rel_, q, rows = oma.orthologs("ENSP00000269305")
    need(q["omaid"] == "HUMAN31534" and len(rows) == 1,
         f"resolved to {q['omaid']} with {len(rows)} orthologs")
    ok("a non-main isoform is resolved to the main isoform before orthologues are read")
    use(Resp(VER), Resp(iso), Resp([entry(omaid="HUMAN31533", nr=1, main=False, group=0, hog="",
                                          seq=False)]))
    raises(oma.OmaError, oma.orthologs, "ENSP00000269305", text="0 main isoforms")
    ok("an isoform set with no main isoform raises instead of answering empty")
    use(Resp(VER), Resp(iso), Resp([entry(seq=False), entry(nr=99, omaid="HUMAN99999", seq=False)]))
    raises(oma.OmaError, oma.orthologs, "ENSP00000269305", text="2 main isoforms")
    ok("two main isoforms raise")
    use(Resp(VER), Resp(iso), Resp([]))
    raises(oma.OmaError, oma.orthologs, "ENSP00000269305", text="/isoforms/ returned")
    ok("an empty isoform list raises")
    use(Resp(VER), Resp(iso), Resp([orth()]))
    raises(oma.OmaError, oma.orthologs, "ENSP00000269305", text="is in another genome")
    ok("an isoform set whose main entry sits in another genome raises")
    use(Resp(VER), Resp(entry(group=0, hog="")))
    raises(oma.OmaError, oma.orthologs, "P04637", text="no group and no HOG")
    ok("a main isoform in neither a group nor a HOG raises rather than answering empty")
    # the orthologs endpoint is unpaginated today; if that changes, say so rather than truncate
    L = {"extra": link(next="https://omabrowser.org/x")}
    use(Resp(VER), Resp(entry()), Resp([orth()], **L))
    raises(oma.OmaError, oma.orthologs, "P04637", text="/orthologs/ now sends a Link header")
    iso2 = entry(omaid="HUMAN31536", nr=24438218, main=False, group=0, hog="")
    use(Resp(VER), Resp(iso2), Resp([entry(seq=False)], **L))
    raises(oma.OmaError, oma.orthologs, "ENSP00000269305", text="/isoforms/ now sends a Link header")
    grp0 = {"group_nr": 1458663, "members": [entry(seq=False)]}
    use(Resp(entry()), Resp(grp0, **L))
    raises(oma.OmaError, oma.oma_group, "P04637", text="/group/1458663/ now sends a Link header")
    use(Resp(entry()), Resp({"hog_id": "HOG:F0782425.2c.7a", "level": "Primates",
                             "members": [entry(seq=False)]}, **L))
    raises(oma.OmaError, oma.hog_members, "P04637",
           text="HOG:F0782425.2c.7a/members/ now sends a Link header")
    ok("a Link header appearing on /orthologs/, /isoforms/, /group/ or /hog/.../members/ raises "
       "on each of them — none of those four paginates today, and a first page must never pass "
       "for the whole collection if one starts")


def _shapes():
    """Per-record invariants: the fingerprint, the identifier shapes, the group and HOG rules."""
    use(Resp(entry(**{"sequence_md5": "0" * 32})))
    raises(oma.OmaError, oma.protein, "P04637", text="md5 of the sequence")
    ok("sequence_md5 is recomputed from the sequence and must agree")
    use(Resp(entry(sequence="MEEP")))
    raises(oma.OmaError, oma.protein, "P04637", text="residues")
    ok("sequence_length must equal the number of residues")
    use(Resp(VER), Resp(entry()), Resp([orth(omaid="SALSA120216", code="SALSA", nr=9),
                                        orth(omaid="DANRE35793", code="DANRE", nr=8, rel="1:n")]))
    rel_, q_, rows_ = oma.orthologs("P04637")
    need(rows_[0]["omaid"] == "SALSA120216", "six digits accepted")
    need(rel_ == "All.Test2026", f"the release came back as {rel_!r} after reading row rel_types")
    need([r["rel_type"] for r in rows_] == ["1:1", "1:n"], f"{rows_}")
    ok("the release survives the loop that reads each row's rel_type, and both types come back")
    ok("an OMA id from a genome with more than 99,999 entries carries six digits (SALSA120216) "
       "and is accepted — the numeric part is not fixed at five")
    for bad in (entry(omaid="HUMAN3153"), entry(omaid="human31534"), entry(omaid="MOUSE31534"),
                entry(hog="F0782425"), entry(hog=None), entry(main="yes"),
                entry(**{"sequence_length": 0}), entry(nr="24438216")):
        use(Resp(bad))
        raises(oma.OmaError, oma.protein, "P04637")
    ok("a malformed omaid, HOG id, isoform flag, length or entry number is refused")
    for bad in ({**entry(), "species": None}, {**entry(), "species": {"code": "HUMAN"}},
                {**entry(), "species": {"code": "", "species": "x"}}):
        use(Resp(bad))
        raises(oma.OmaError, oma.protein, "P04637")
    ok("a missing, null or incomplete species block is refused")
    use(Resp(entry()))
    need(oma.protein("P04637")["code"] == "HUMAN", "good record parses")
    ok("a well-formed record parses, and omaid must start with its species code")
    for junk in ("HUMAN31534", 7, None, ["x"]):
        use(Resp(VER), Resp(entry()), Resp([junk]))
        raises(oma.OmaError, oma.orthologs, "P04637", text="not an object")
    ok("a string, a number, a null or a list where an entry belongs is refused")
    raises(ValueError, oma.protein, "P04637/orthologs", text="not an identifier")
    raises(ValueError, oma.protein, "", text="not an identifier")
    ok("an identifier containing a path separator is refused before the request")

    # OMA groups: at most one entry per species
    GN = 1458663
    grp = {"group_nr": GN, "description": "p53", "fingerprint": "ACCQRNQ",
           "members": [entry(seq=False), orth(hog="HOG:F0635273", group=GN)]}
    use(Resp(entry()), Resp(grp))
    g = oma.oma_group("P04637")
    need(g["group_nr"] == 1458663 and len(g["members"]) == 2, "group parsed")
    need(g["hogs"] == ["HOG:F0635273", "HOG:F0782425.2c.7a"],
         f"a group spans several HOGs: {g['hogs']}")
    ok("an OMA group parses and reports the distinct HOGs its members sit in")
    dup = {**grp, "members": [entry(seq=False), entry(nr=2, omaid="HUMAN00002", seq=False)]}
    use(Resp(entry()), Resp(dup))
    raises(oma.OmaError, oma.oma_group, "P04637", text="at most one per species")
    ok("two entries from one species in an OMA group is refused — that would be a HOG")
    use(Resp(entry()), Resp({**grp, "members": [orth(group=GN)]}))
    raises(oma.OmaError, oma.oma_group, "P04637", text="does not list")
    ok("a group that omits the entry that named it is refused")
    use(Resp(entry()), Resp({**grp, "members": [entry(seq=False), orth(group=99)]}))
    raises(oma.OmaError, oma.oma_group, "P04637", text="whose own oma_group differs")
    ok("a group member whose own oma_group names another group raises")
    use(Resp(entry()), Resp([grp]))
    raises(oma.OmaError, oma.oma_group, "P04637", text="group reply is not an object")
    ok("a list where /group/ sends an object is refused")
    use(Resp(entry()), Resp({**grp, "group_nr": 7}))
    raises(oma.OmaError, oma.oma_group, "P04637", text="reply is group 7")
    ok("a group reply for another group number is refused")
    use(Resp(entry()), Resp({**grp, "members": []}))
    raises(oma.OmaError, oma.oma_group, "P04637", text="members is")
    ok("an empty group is refused")
    use(Resp(entry(group=0)))
    raises(oma.OmaError, oma.oma_group, "P04637", text="no OMA group")
    ok("an entry with oma_group 0 is refused rather than answered with an empty group")

    # HOGs: the reply's own hog_id and level are authoritative
    mem = [entry(seq=False), orth(hog="HOG:F0782425.2c.7a", code="PANTR", omaid="PANTR13505")]
    use(Resp(entry()), Resp({"hog_id": "HOG:F0782425.2c.7a", "level": "Primates",
                                        "members": mem}))
    h = oma.hog_members("P04637")
    need(h["hog_id"] == "HOG:F0782425.2c.7a" and h["level"] == "Primates", "read back")
    ok("the HOG id and level are read back from the reply, not assumed from the request")
    root = [entry(hog="HOG:F0782425", seq=False), orth(hog="HOG:F0782425.1a", code="CHICK",
                                                       omaid="CHICK68530")]
    use(Resp(entry()), Resp({"hog_id": "HOG:F0782425", "level": "Euteleostomi",
                                        "members": root}))
    h = oma.hog_members("P04637", "Euteleostomi")
    need(h["hog_id"] == "HOG:F0782425", "the suffix is dropped above the sub-HOG")
    ok("asking above the sub-HOG returns the ancestor id, and the helper reports that id")
    use(Resp(entry()), Resp({"hog_id": "HOG:F0782425.2c.7a", "level": "Mammalia",
                                        "members": mem}))
    raises(oma.OmaError, oma.hog_members, "P04637", "Primates", text="reply is at 'Mammalia'")
    ok("a reply at a level other than the one asked for is refused")
    use(Resp(entry()), Resp({"hog_id": "HOG:F9999999", "level": "Primates",
                                        "members": mem}))
    raises(oma.OmaError, oma.hog_members, "P04637", text="not one")
    ok("a reply for a HOG that is not an ancestor of the query's HOG is refused")
    use(Resp(entry()), err(500, b"<!DOCTYPE html>OUPS !", "text/html"),
        *[err(500, b"<!DOCTYPE html>OUPS !", "text/html")] * (oma.TRIES - 1))
    raises(oma.OmaError, oma.hog_members, "P04637", "Metazoa", text="HTTP 500")
    ok("a level above the HOG's root answers HTTP 500 with HTML, and raises — never 'no members'")
    use(Resp(entry()), err(404, b'{"detail": "Invalid or unknown level parameter for this HOG"}'))
    raises(oma.NotFound, oma.hog_members, "P04637", "Nonsense", text="Invalid or unknown level")
    ok("an unknown level is OMA's JSON 404, distinct from the 500 above")
    use(Resp(entry()), Resp({"hog_id": "HOG:F0782425.2c.7a", "level": "Primates",
                                        "members": [orth(hog="HOG:F0999999")]}))
    raises(oma.OmaError, oma.hog_members, "P04637", text="whose own hog id is")
    ok("a HOG member whose own hog id is outside the HOG is refused")
    use(Resp(entry()), Resp({"hog_id": "HOG:F0782425.2c.7a", "level": "Primates",
                             "members": [orth(hog="HOG:F0782425.2c.7a")]}))
    raises(oma.OmaError, oma.hog_members, "P04637", text="does not list")
    use(Resp(entry(hog="HOG:F0782425.2c")),
        Resp({"hog_id": "HOG:F0782425.2c", "level": "Simiiformes",
              "members": [entry(hog="HOG:F0782425.2c", seq=False),
                          orth(hog="HOG:F0782425.2c7a")]}))
    raises(oma.OmaError, oma.hog_members, "P04637", "Simiiformes", text="whose own hog id is")
    ok("HOG:F0782425.2c7a is not inside HOG:F0782425.2c — the sub-HOG boundary is the dot, so a "
       "plain prefix test would have let it through")
    ok("a HOG that omits the entry that named it is refused")
    use(Resp(entry()), Resp([{"hog_id": "HOG:F0782425.2c.7a", "level": "Primates", "members": mem}]))
    raises(oma.OmaError, oma.hog_members, "P04637", text="hog members reply is not an object")
    ok("a list where /hog/.../members/ sends an object is refused")
    use(Resp(entry()), Resp({"hog_id": "NOTAHOG", "level": "Primates", "members": mem}))
    raises(oma.OmaError, oma.hog_members, "P04637", text="is not a HOG id")
    ok("a hog_id in the reply that is not a HOG id is refused")
    use(Resp(entry()), Resp({"hog_id": "HOG:F0782425.2c.7a", "level": "Primates",
                             "members": mem + [entry(seq=False)]}))
    raises(oma.OmaError, oma.hog_members, "P04637", text="lists an entry twice")
    ok("the same entry twice in a HOG raises")
    n = use()
    for bad in ("", "  ", 7, [], True):
        raises(ValueError, oma.hog_members, "P04637", bad, text="a level is a taxon name")
    need(not n.urls, f"no request was made for a malformed level: {n.urls}")
    ok("an empty or non-string level is refused before any request, instead of silently "
       "becoming OMA's default level")
    use(Resp(entry(hog="")))
    raises(oma.OmaError, oma.hog_members, "P04637", text="no HOG")
    ok("an entry with an empty oma_hog_id is refused rather than answered with an empty HOG")
    for bad, text in (({"hog_id": "HOG:F0782425.2c.7a", "level": "Primates", "members": []},
                       "members is []"),
                      ({"hog_id": "HOG:F0782425.2c.7a", "level": "", "members": mem}, "level is"),
                      ({"level": "Primates", "members": mem}, "hog_id is")):
        use(Resp(entry()), Resp(bad))
        raises(oma.OmaError, oma.hog_members, "P04637", text=text)
    ok("an empty HOG, a blank level or a missing hog_id is refused, each with its own reason")


def _pagination():
    """An unfollowed continuation must not read as a complete answer."""
    P = "https://omabrowser.org/api/pairs/HUMAN/YEAST/"
    g1, g2 = Resp({**GEN, "code": "HUMAN", "species": "Homo sapiens"}), \
        Resp({**GEN, "code": "YEAST", "species": "Saccharomyces cerevisiae"})
    n = use(g1, g2,
            pair_page([pair(1, 1), pair(2, 2)], next=f"{P}?page=2", last=f"{P}?page=3"),
            pair_page([pair(3, 3)], next=f"{P}?page=3", last=f"{P}?page=3"),
            pair_page([pair(4, 4, "m:n")], last=f"{P}?page=3"))
    r = oma.pairs("HUMAN", "YEAST")
    need(r["pages"] == 3 and len(r["pairs"]) == 4, f"{r['pages']} pages, {len(r['pairs'])} pairs")
    need([u for u in n.urls if "page=" in u] == [f"{P}?page=2", f"{P}?page=3"], f"walk {n.urls}")
    ok("pairs follows rel=\"next\" to the end and returns every page's rows")
    use(g1, g2, pair_page([pair(1, 1)], next=f"{P}?page=2", last=f"{P}?page=3"),
        pair_page([pair(2, 2)], last=f"{P}?page=3"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text='walked 2 pages but rel="last" said 3')
    ok("a walk that stops before rel=\"last\" raises — a truncated walk is not a complete answer")
    use(g1, g2, pair_page([pair(1, 1)]))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text='sent no rel="last"')
    ok("a reply with no rel=\"last\" raises: a complete walk cannot be told from a truncated one")
    use(g1, g2, pair_page([pair(1, 1)], next=f"{P}?page=2", last=f"{P}?page=x"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text='rel="last" has no page number')
    ok("a rel=\"last\" without a page number raises")
    use(g1, g2, pair_page([pair(1, 1)], next=f"{P}?page=2", last=f"{P}?page=2"),
        pair_page([pair(2, 2)], last=f"{P}?page=3"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="moved from page 2 to 3")
    ok("rel=\"last\" moving mid-walk raises — the table changed underneath the walk")
    use(g1, g2, pair_page([pair(1, 1)], next="https://elsewhere.example/x", last=f"{P}?page=2"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="points outside")
    ok("a rel=\"next\" pointing off the endpoint raises")
    use(g1, g2, pair_page([], last=f"{P}?page=1"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="empty first page")
    ok("an empty first page raises instead of reporting that two genomes share no orthologues")
    use(g1, g2, pair_page([pair(1, 1), pair(1, 1)], last=f"{P}?page=1"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="appears twice")
    ok("the same pair twice raises")
    use(g1, g2, pair_page([pair(1, 1)], last=f"{P}?page=1"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", cap=0, text="over 0 pairs")
    ok("the row cap stops a walk over a very large species pair")
    bad = pair(1, 1)
    bad["entry_2"]["species"] = {"code": "MOUSE", "taxon_id": 1, "species": "Mus musculus"}
    bad["entry_2"]["omaid"] = "MOUSE00001"
    use(g1, g2, pair_page([bad], last=f"{P}?page=1"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="asked for HUMAN/YEAST")
    ok("a pair from the wrong genomes raises")
    use(g1, g2, pair_page([{**pair(1, 1), "rel_type": "one-to-one"}], last=f"{P}?page=1"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="rel_type 'one-to-one'")
    ok("an unrecognised rel_type raises rather than being passed through")
    use(g1, g2, Resp({"pairs": [pair(1, 1)]}))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="pairs page 1 is dict")
    ok("an object where a pairs page sends a list is refused")
    raises(ValueError, oma.pairs, "HUMAN", "HUMAN", text="two different genomes")
    ok("a pair of one genome with itself is refused")
    for bad_rel in (None, "1:1:1", ""):
        use(Resp(VER), Resp(entry()), Resp([orth(rel=bad_rel)]))
        raises(oma.OmaError, oma.orthologs, "P04637", text="rel_type")
    ok("an unrecognised rel_type on /orthologs/ raises")
    for field in ("distance", "score"):
        use(Resp(VER), Resp(entry()), Resp([{**orth(), field: -1}]))
        raises(oma.OmaError, oma.orthologs, "P04637", text=field)
        use(Resp(VER), Resp(entry()), Resp([{**orth(), field: "3"}]))
        raises(oma.OmaError, oma.orthologs, "P04637", text=field)
    ok("a negative or non-numeric distance or score raises")
    use(Resp(VER), Resp(entry()), Resp([entry(seq=False, rel_type="1:1", distance=0.0, score=1.0)]))
    raises(oma.OmaError, oma.orthologs, "P04637", text="its own ortholog")
    ok("an entry listed as its own orthologue raises")
    use(Resp(VER), Resp(entry()), Resp([orth(**{"sequence_length": 0})]))
    raises(oma.OmaError, oma.orthologs, "P04637", text="sequence_length is 0")
    ok("a zero sequence_length is refused even where there is no sequence to check it against")
    use(Resp(VER), Resp(entry()), Resp([orth(), orth(canon="other")]))
    raises(oma.OmaError, oma.orthologs, "P04637", text="appears twice among")
    ok("the same entry twice in an orthologue list raises")
    use(Resp(VER), Resp(entry()), Resp({"orthologs": [orth()]}))
    raises(oma.OmaError, oma.orthologs, "P04637", text="orthologs reply is dict")
    ok("an object where /orthologs/ sends a list is refused")


def _files():
    """The pinned release file: the manifest is read first, and the download is checked against it."""
    REC = "23757651"
    use(Resp(zen()))
    m = oma.zenodo_file(REC, "oma-species.txt")
    need(m["md5"] == hashlib.md5(ZEN_FILE).hexdigest() and m["size"] == len(ZEN_FILE), "manifest")
    ok("the Zenodo manifest entry carries the pinned file's size and md5")
    use(Resp(zen(name="oma-groups.orthoXML.gz")))
    e = raises(oma.NotFound, oma.zenodo_file, REC, "oma-species.txt", text="carries 0 files")
    need(REC in str(e) and "oma-species.txt" in str(e), f"the error names record and file: {e}")
    ok("a file that has left the pinned record raises NotFound naming the record and the file")
    use(Resp([zen()]))
    raises(oma.OmaError, oma.zenodo_file, REC, "oma-species.txt", text="not an object")
    ok("a list where Zenodo sends a record object is refused")
    use(Resp({"metadata": {"license": {"id": "cc-by-4.0"}}, "files": []}))
    raises(oma.OmaError, oma.zenodo_file, REC, "oma-species.txt", text="lists no files")
    ok("a record with no files raises")
    use(Resp(zen()))
    f = zen()
    f["files"][0]["checksum"] = "sha256:" + "0" * 64
    use(Resp(f))
    raises(oma.OmaError, oma.zenodo_file, REC, "oma-species.txt", text="is not an md5")
    ok("a checksum that is not an md5 raises")
    d = tempfile.mkdtemp()
    try:
        GZ = "application/octet-stream"
        use(Resp(zen()), Resp(ZEN_FILE, GZ, extra={"Last-Modified": "Thu, 29 Oct 2026 22:22:02 GMT"}))
        t = oma.species_file(d, REC)
        need(set(t) == {"HUMAN", "ACAM1"}, f"parsed {sorted(t)}")
        need(t["ACAM1"]["Source"] == "NCBI", "the Source column names the upstream provider")
        side = json.load(open(os.path.join(d, "oma-species.oma.json")))
        need(side["md5"] == hashlib.md5(ZEN_FILE).hexdigest() and side["genomes"] == 2, f"sidecar {side}")
        need(os.path.exists(os.path.join(d, f"oma-species.{side['md5']}.txt")), "payload on disk")
        ok("the species file is verified against the manifest, written with a sidecar, and parsed")
        use(Resp(zen()), *[Resp(ZEN_FILE[:-10], GZ)] * oma.TRIES)
        raises(oma.OmaError, oma.species_file, d, REC, text="wrong size")
        ok("a download whose size disagrees with the manifest raises")
        other = ZEN_FILE.replace(b"Homo sapiens", b"Homo sapiexs")
        need(len(other) == len(ZEN_FILE), "same length, different bytes")
        use(Resp(zen()), *[Resp(other, GZ)] * oma.TRIES)
        raises(oma.OmaError, oma.species_file, d, REC, text="wrong md5")
        ok("a download of the right size with the wrong md5 raises")
        use(Resp(zen(lic="cc-by-nc-4.0")))
        raises(oma.OmaError, oma.species_file, d, REC, text="cc-by-nc-4.0")
        ok("a record whose Zenodo licence is no longer cc-by-4.0 stops the download")
        use(Resp(zen()), err(404))
        raises(oma.NotFound, oma.species_file, d, REC, text="gone from Zenodo record")
        ok("a 404 on the pinned file raises NotFound naming the record")
        use(Resp(zen()), *[Resp(b"<!DOCTYPE html><html>", GZ)] * oma.TRIES)
        raises(oma.OmaError, oma.species_file, d, REC, text="wrong size")
        ok("an HTML shell served in place of the file fails the size check")
        before = sorted(os.listdir(d))
        need(any(f.startswith("oma-species.") for f in before), "the good pair survived")
        need(not [f for f in before if f.startswith(".oma-")], f"no temp files: {before}")
        ok("every refused download left the verified copy and its sidecar untouched")
    finally:
        shutil.rmtree(d)
    for body, text in ((b"OMA_Code\tx\n", "header is"),
                       (ZEN_FILE + b"HUMAN\t1\t1\tn/a\tdup\tx\ty\n", "twice"),
                       (ZEN_FILE + b"TOOLONGCODE\t1\t1\tn/a\tn\tx\ty\n", "is not a species code"),
                       (ZEN_FILE + b"ABCDE\tnotanint\t1\tn/a\tn\tx\ty\n", "taxon id"),
                       (ZEN_FILE + b"ABCDE\t1\t1\tn/a\tn\n", "columns"),
                       (b"# only a comment\n", "header is"),
                       (b"OMA_Code\tOMA_Taxon_ID\tNCBI_Taxon_ID\tGTDB_Accession"
                        b"\tScientific_Name\tSource\tRelease\n", "no genomes"),
                       (b"\xff\xfe", "not UTF-8")):
        d = tempfile.mkdtemp()
        try:
            use(Resp(zen(body=body)), *[Resp(body, "application/octet-stream")] * oma.TRIES)
            raises(oma.OmaError, oma.species_file, d, REC, text=text)
            need(os.listdir(d) == [], f"nothing written: {os.listdir(d)}")
        finally:
            shutil.rmtree(d)
        ok(f"species file refused: {text}")


# ---- live checks ------------------------------------------------------------------------------
def live():
    v = oma.release()
    need(v["api_version"].startswith("1."), f"api {v['api_version']}")
    ok(f"live release {v['release']}, API {v['api_version']}")

    e = oma.protein("P04637")
    need((e["omaid"], e["canonicalid"], e["code"]) == ("HUMAN31534", "P53_HUMAN", "HUMAN"),
         f"{e['omaid']} {e['canonicalid']}")
    need(e["length"] == 393 and e["oma_group"] == 1458663, f"len {e['length']} group {e['oma_group']}")
    ok("P04637 is HUMAN31534 / P53_HUMAN, 393 aa, OMA group 1458663, md5 recomputed from the sequence")
    for other in ("P53_HUMAN", "p53_human", "HUMAN31534", "24438216", "ENSG00000141510"):
        need(oma.protein(other, full=False)["entry_nr"] == e["entry_nr"], f"{other} resolved elsewhere")
    ok("UniProt accession and entry name, OMA id, entry number and Ensembl gene id all resolve to "
       "one entry, and the lookup is case-insensitive")
    raises(oma.AmbiguousId, oma.protein, "TP53", text="not unique")
    ok("the gene symbol TP53 raises AmbiguousId — OMA refuses it as ambiguous")
    raises(oma.NotFound, oma.protein, "NOTAREALID123", text="is unknown")
    ok("an unknown identifier raises NotFound")

    # the quiet failure: a real Ensembl protein id for p53 that is not OMA's main isoform
    iso = oma.protein("ENSP00000269305", full=False)
    need(iso["omaid"] == "HUMAN31536" and iso["is_main_isoform"] is False, f"{iso}")
    need(iso["oma_group"] == 0 and iso["oma_hog_id"] == "", "no group, no HOG")
    raw, _ = oma.get(f"/protein/{iso['entry_nr']}/orthologs/")
    need(raw == [], f"OMA answers {len(raw)} orthologs for the non-main isoform, expected 0")
    need(oma.main_isoform("ENSP00000269305")["omaid"] == "HUMAN31534", "resolved to the main isoform")
    ok("ENSP00000269305 is HUMAN31536, not a main isoform, and OMA answers its /orthologs/ with an "
       "empty list under HTTP 200; the helper resolves it to HUMAN31534 instead")

    answer = oma.orthologs("P04637")
    rel, q, rows = answer
    need(q["omaid"] == "HUMAN31534", "query entry")
    need(len(rows) == 157, f"{len(rows)} orthologs, measured 157 on 2026-12-19")
    need(len({x["code"] for x in rows}) == 143, f"{len({x['code'] for x in rows})} species, measured 143")
    counts = {t: sum(x["rel_type"] == t for x in rows) for t in oma.REL_TYPES}
    need(counts["1:1"] == 130 and counts["1:n"] == 27, f"rel_type counts {counts}")
    widths = {len(x["omaid"]) - len(x["code"]) for x in rows}
    need(widths == {5, 6}, f"omaid digit widths {widths}")
    need(sorted(x["omaid"] for x in rows if len(x["omaid"]) == 11) == ["SALSA120216", "SALTR105039"],
         "the two six-digit ids")
    ok(f"P04637 has {len(rows)} orthologs across {len({x['code'] for x in rows})} species in {rel}: "
       f"130 typed 1:1 and 27 typed 1:n; 155 OMA ids carry five digits and two carry six "
       f"(SALSA120216, SALTR105039)")

    want = {"MOUSE": ("one-to-one", ["MOUSE05660"]), "RATNO": ("one-to-one", ["RATNO03077"]),
            "RATRT": ("one-to-many", ["RATRT08728", "RATRT23580"]),
            "DANRE": ("one-to-many", ["DANRE35793", "DANRE49028"]),
            "DROME": ("none", []), "YEAST": ("none", []), "CAEEL": ("none", []),
            "ARATH": ("none", []), "CHICK": ("one-to-one", ["CHICK68530"])}
    for code, (verdict, ids) in want.items():
        r = oma.ortholog_in(answer, code)
        need(r["verdict"] == verdict, f"{code}: verdict {r['verdict']}, expected {verdict}")
        need(sorted(x["omaid"] for x in r["orthologs"]) == sorted(ids),
             f"{code}: {[x['omaid'] for x in r['orthologs']]}, expected {ids}")
    ok("human p53 is one-to-one in mouse (MOUSE05660), Rattus norvegicus (RATNO03077) and chicken, "
       "one-to-many in zebrafish and Rattus rattus, and absent from fly, worm, yeast and Arabidopsis")
    raises(ValueError, oma.ortholog_in, answer, "RAT", text="five uppercase")
    raises(oma.NotFound, oma.ortholog_in, answer, "ZZZZZ", text="is unknown")
    ok("RAT — UniProt's code for Rattus norvegicus — is not five characters and is refused; a "
       "well-formed but unused code raises NotFound. OMA's code is RATNO, and RATRT is Rattus "
       "rattus, a different species")

    g = oma.oma_group("P04637")
    need(g["group_nr"] == 1458663 and len(g["members"]) == 88, f"{len(g['members'])} members")
    need(len({m['code'] for m in g['members']}) == 88, "one entry per species")
    need(len(g["hogs"]) == 14, f"{len(g['hogs'])} distinct HOGs among the members")
    ok(f"OMA group 1458663 has {len(g['members'])} members, one per species, spanning "
       f"{len(g['hogs'])} different HOGs — a group is not a HOG")

    levels = {}
    for lv in (None, "Euteleostomi", "Mammalia", "Primates", "Homininae"):
        h = oma.hog_members("P04637", lv)
        levels[lv] = (h["hog_id"], h["level"], len(h["members"]), len(h["species"]))
    need(levels[None] == ("HOG:F0782425.2c.7a", "Primates", 25, 23), f"default {levels[None]}")
    need(levels["Euteleostomi"] == ("HOG:F0782425", "Euteleostomi", 130, 108), f"root {levels['Euteleostomi']}")
    need(levels["Mammalia"][2] == 101 and levels["Homininae"][2] == 4, f"{levels}")
    ok("the default HOG level is Primates with 25 members in 23 species, NOT the root: at "
       "Euteleostomi the same HOG has 130 members in 108 species, and the reply's hog_id loses "
       "its .2c.7a suffix")
    need(levels["Primates"][3] == 23 and levels["Primates"][2] == 25,
         "a HOG holds several entries from one species")
    ok("a HOG can hold more than one entry per species (25 members, 23 species), which is exactly "
       "what an OMA group cannot")
    raises(oma.OmaError, oma.hog_members, "P04637", "Metazoa", text="HTTP 500")
    ok("asking for a level above the HOG's root answers HTTP 500 with an HTML body, and raises")
    raises(oma.NotFound, oma.hog_members, "P04637", "Nonsense", text="Invalid or unknown level")
    ok("an unknown level is a JSON 404")

    p = oma.pairs("HUMAN", "YEAST")
    need(p["pages"] == 32, f"{p['pages']} pages, measured 32 on 2026-12-19")
    need(len(p["pairs"]) == 3124, f"{len(p['pairs'])} pairs, measured 3124 on 2026-12-19")
    first, _ = oma.get("/pairs/HUMAN/YEAST/")
    need(len(first) == 100, f"first page {len(first)} rows")
    need(len(first) < len(p["pairs"]), "the first page is not the answer")
    ok(f"HUMAN/YEAST has {len(p['pairs'])} orthologous pairs over {p['pages']} pages; the "
       f"unfollowed first page is {len(first)} rows, 3.2% of the table")
    kinds = {t: sum(1 for *_, r in p["pairs"] if r == t) for t in oma.REL_TYPES}
    need(sum(kinds.values()) == len(p["pairs"]) and all(kinds[t] for t in oma.REL_TYPES),
         f"all four relation types appear: {kinds}")
    ok(f"all four relation types appear between human and yeast: {kinds}")
    # rel_type reads entry_1:entry_2 here, as it reads query:target on /orthologs/. Check it by
    # mirroring: an m:1 pair must be 1:n from the other side, with more than one partner.
    a, b, _ = next(r for r in p["pairs"] if r[2] == "m:1")
    _, _, from_b = oma.orthologs(b["omaid"])
    mirror = [r for r in from_b if r["code"] == "HUMAN"]
    need(len(mirror) > 1 and {r["rel_type"] for r in mirror} == {"1:n"},
         f"{b['omaid']} -> HUMAN is {len(mirror)} partners typed "
         f"{sorted({r['rel_type'] for r in mirror})}, expected several typed 1:n")
    need(any(r["omaid"] == a["omaid"] for r in mirror),
         f"{b['omaid']}'s human orthologues do not include {a['omaid']}")
    ok(f"rel_type reads entry_1:entry_2 — {a['omaid']}/{b['omaid']} is m:1 from the human side "
       f"and {b['omaid']} has {len(mirror)} human orthologues typed 1:n from the yeast side")

    d = tempfile.mkdtemp()
    try:
        sp = oma.species_file(d)
        need(len(sp) == 2983, f"{len(sp)} genomes, measured 2983 on 2026-12-19")
        need(sp["RATNO"]["Scientific_Name"] == "Rattus norvegicus", f"{sp['RATNO']}")
        need("RAT" not in sp, "RAT is not a code in this release")
        need(int(sp["ACAM1"]["OMA_Taxon_ID"]) < 0, "prokaryote taxon ids are negative")
        srcs = {r["Source"] for r in sp.values()}
        need(len(srcs) == 27, f"{len(srcs)} upstream sources, measured 27")
        need({"Ensembl", "RefSeq", "NCBI", "EnsemblGenomes", "WormBase"} <= srcs, f"{sorted(srcs)[:8]}")
        side = json.load(open(os.path.join(d, "oma-species.oma.json")))
        need(side["license"] == "cc-by-4.0" and side["version"] == "All.May2026.2", f"{side}")
        ok(f"oma-species.txt from the pinned record: {len(sp)} genomes, {len(srcs)} distinct "
           f"upstream sequence sources, Zenodo version {side['version']} licensed {side['license']}")
        counts = {}
        for r in sp.values():
            counts[r["Source"]] = counts.get(r["Source"], 0) + 1
        need(counts["EBI"] == 834 and counts["EnsemblGenomes"] == 494, f"{counts}")
        ok("the four largest upstream sources are EBI 834, GenomeReviews 521, EnsemblGenomes 494 "
           "and NCBI 431 genomes")
    finally:
        shutil.rmtree(d)
    # Positive control first: the real name must RESOLVE from the same record in the same call,
    # or "the wrong name raises" would also be satisfied by a record this helper cannot read.
    real = oma.zenodo_file(oma.SPECIES_RECORD, "oma-groups.orthoXML.gz")
    need(real["size"] > 10**8 and len(real["md5"]) == 32 and real["version"] == "All.May2026.2",
         f"the real HOG file did not resolve: {real}")
    e2 = raises(oma.NotFound, oma.zenodo_file, oma.SPECIES_RECORD, "oma-groups.orthoXML.xml.gz",
                text="carries 0 files")
    need("of 26" in str(e2), f"the refusal does not say the record was read whole: {e2}")
    ok(f"the pinned-object check is two-sided — oma-groups.orthoXML.gz resolves from record "
       f"{oma.SPECIES_RECORD} at {real['size']} bytes, md5 {real['md5'][:12]}…, while "
       f"oma-groups.orthoXML.xml.gz (the name in OMA's own page metadata) is absent from the "
       f"same 26-file record and raises NotFound")


if __name__ == "__main__":
    stubs()
    live()
    print(f"all checks passed ({n_ok})")
PYEOF
python3 test_oma.py
```

## Sources

- OMA Browser REST API and web site: https://omabrowser.org/api/ and https://omabrowser.org/
  (read 2026-12-19).
- OMA Terms of Use, https://omabrowser.org/oma/terms_of_use/, via the Internet Archive snapshots
  of 2023-07-21 and 2026-02-16 (read 2026-12-19; the live page answers automated clients with a
  Cloudflare challenge).
- OMA Browser Datasets, Zenodo, concept DOI 10.5281/zenodo.20816667; version All.May2026.2,
  record 23757651, DOI 10.5281/zenodo.23757651 (read 2026-12-19).
- Altenhoff AM, Warwick Vesztrocy A, Bernard C, et al. OMA orthology in 2024 — improved
  prokaryote coverage, ancestral and extant GO enrichment, a revamped synteny viewer and more in
  the OMA Ecosystem. *Nucleic Acids Res* 2024;52:D513–D521. PMID 37962356.
- Altenhoff AM, Train CM, Gilbert KJ, et al. OMA orthology in 2021 — website overhaul, conserved
  isoforms, ancestral gene order and more. *Nucleic Acids Res* 2021;49:D373–D379. PMID 33174605.
- Altenhoff AM, Gil M, Gonnet GH, Dessimoz C. Inferring hierarchical orthologous groups from
  orthologous gene pairs. *PLoS One* 2013;8:e53786. PMID 23342000.
- Altenhoff AM, Levy J, Zarowiecki M, et al. OMA standalone — orthology inference among public
  and custom genomes and transcriptomes. *Genome Res* 2019;29:1152–1163. PMID 31235654.
  (Author strings, volumes and page ranges for all four were read from Europe PMC on
  2026-12-19.)
