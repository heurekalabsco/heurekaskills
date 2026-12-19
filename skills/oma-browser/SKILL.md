---
name: oma-browser
description: Ask OMA (omabrowser.org, CC BY 4.0, no key) whether a gene has an orthologue in another species and whether it is one-to-one — pairwise orthologue calls carrying OMA's own relation type, hierarchical orthologous groups (HOGs) read at a taxonomic level you name, strict one-per-species OMA groups, whole species-pair tables with pagination followed, and the release species file pinned by checksum.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, orthology, comparative, model-organisms, taxonomy]
covers: [oma, oma browser, orthologous matrix, orthology, ortholog, orthologue, paralog, paralogue, co-ortholog, hog, hierarchical orthologous group, oma group, strict orthologous group, one to one ortholog, gene family, gene tree, species tree, comparative genomics, cross-species, model organism, human mouse ortholog, zebrafish, drosophila, yeast, arabidopsis, orthoxml, taxonomic level, ancestral gene, sib, swiss institute of bioinformatics]
papers: [PMID:37962356, PMID:33174605, PMID:32089838, PMID:23342000, PMID:31235654]
access: [open]
datasets: ["https://omabrowser.org/api/version/", "https://omabrowser.org/api/protein/P04637/orthologs/", "https://omabrowser.org/api/genome/RATNO/", "https://omabrowser.org/api/protein/P38398/isoforms/", "https://omabrowser.org/api/group/1458663/", "https://omabrowser.org/api/hog/HOG:F0782425/members/?level=Euteleostomi", "https://omabrowser.org/api/pairs/HUMAN/YEAST/", "https://zenodo.org/api/records/23757651", "https://zenodo.org/records/23757651/files/oma-species.txt"]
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
file is how you find out **whose terms to go and read** for a particular genome's sequences.
It identifies provenance and nothing more: it does not say what any of those 27 providers
permit, and this page does not either. It is the first thing to fetch under *Get the files*
because it turns an unanswerable question into a per-genome one you can take to the provider.

**What follows for a reader.** Publishing OMA's orthology calls, with attribution, is what the
licence plainly permits. Re-publishing OMA's sequences in bulk is the case the Exclusions clause
is about, and this page cannot tell you it is safe — see *What this page could not verify*. The
the helper's `full=False` drops the sequence from what it hands back and **does not save
anything on the wire**: `/protein/{id}/` serves one shape, sequence included, so the bytes
arrive either way. If you must not hold sequence at all, that is a property of your own storage,
not something this API offers.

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

| value | means | verdict | hits in that species |
|---|---|---|---|
| `1:1` | one gene on each side — the only case where "the orthologue" is a well-formed phrase | `one-to-one` | exactly 1 |
| `m:1` | several query genes, **one** target gene — the query lineage duplicated | `many-to-one` | exactly 1 |
| `1:n` | one query gene, several target genes — the target lineage duplicated. The targets are **co-orthologues** of the query, and of each other they are paralogues | `one-to-many` | 2 or more |
| `m:n` | both lineages duplicated | `many-to-many` | 2 or more |

**Read the verdict off the target half, and check it against the count.** `m:1` names *one*
gene in the target species, so calling it one-to-many reverses the direction and inverts every
duplication claim made from it. The right-hand column is not a convention either — it was
measured on 2026-12-19 across **1,697 species-groupings** from five human genes: `rel_type` was
never mixed within a species, `1:1` and `m:1` always had exactly one hit there (630 and 542
cases) and `1:n` and `m:n` always had two or more (136 and 389). So a lone `1:n` hit, or two
`m:1` hits, is a contradiction rather than an answer, and `ortholog_in()` raises instead of
returning one.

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
- **The id in the reply shortens to the ancestor that applies at the level you asked for.** At
  `Mammalia` and `Euteleostomi` the reply's `hog_id` came back as `HOG:F0782425`, without the
  `.2c.7a` suffix — the suffix names a sub-HOG that exists only below a duplication, so above
  that boundary the applicable group is the ancestor and OMA says so. It is not simply "any
  level above the sub-HOG". Read the `hog_id` and `level` out of the reply; never assume the
  request's values.

**A HOG can hold several genes from one species.** At Primates, p53's HOG held 25 members
across 23 species: *Aotus nancymaae* contributed three (`AOTNA15067`, `AOTNA17725`,
`AOTNA32936`). Those three are paralogues of one another inside one HOG, which is exactly what
makes a HOG a gene family and not a one-per-species set.

**OMA group (also "strict orthologous group")** — a **quasi-clique** in the orthology graph,
with **at most one gene per species**. "Every member is a pairwise orthologue of every other"
is the idea but not the rule: OMA's own primer says the strict version is too stringent, because
*"a single missing edge can lead to a gene being excluded from a group. In the OMA algorithm,
there is therefore a tolerance parameter, such that even if a subset of genes does not form a
fully connected subgraph, as long as it is only missing a few genes, and as long as each gene
in the subset belongs to a distinct genome, they can still form an OMA group."* So the
one-per-species rule is exact and the all-pairs rule is approximate, and this page does not
claim the second. p53's group, 1458663, had
**88 members in 88 distinct species** — one each, confirmed — and those 88 members sat in **14
different HOGs**. So:

> An OMA group is not a HOG, and neither is "the orthologues of this gene". They are three
> different sets with three different rules, and for p53 they had 88, 130 and 157 members.

Groups are the conservative object: one gene per species, and all-but-a-few pairs inferred as
orthologues, which is what makes them usable as phylogenetic markers. They are also *smaller* and they drop genes —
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
import hashlib, http.client, json, os, posixpath, re, tempfile, time, urllib.error, urllib.parse, urllib.request

API = "https://omabrowser.org/api"
API_PATH = posixpath.normpath(urllib.parse.urlsplit(API).path)
ZENODO = "https://zenodo.org/api/records"
UA = {"User-Agent": "heurekaskills-oma/1.0 (python urllib)"}
TRIES, TIMEOUT, MAX_JSON, MAX_FILE = 4, 30, 512 * 2**20, 2 * 2**30
REL_TYPES = {"1:1", "1:n", "m:1", "m:n"}          # every value seen in All.May2026
# rel_type reads query:target, so the TARGET side is the second half — and the number of hits
# in one species must agree with it. Measured 2026-12-19 over 1,697 species-groupings from five
# human genes (P04637, P60709, P00338, Q9Y6K9 and BRCA1 via its main isoform): rel_type was
# never mixed within a species, "1:1" and "m:1" always had exactly one hit there (630 and 542
# cases), and "1:n" and "m:n" always had two or more (136 and 389).
VERDICTS = {"1:1": ("one-to-one", 1), "m:1": ("many-to-one", 1),
            "1:n": ("one-to-many", 2), "m:n": ("many-to-many", 2)}
CODE = re.compile(r"[A-Z0-9]{5}")                 # every one of the 2,983 codes in All.May2026
OMAID = re.compile(r"[A-Z0-9]{5}[0-9]{5,}")       # HUMAN31534; SALSA120216 in a big genome
HOGID = re.compile(r"HOG:[A-Z]?[0-9]{7}(\.[0-9a-z]+)*")


def _origin(url):
    """(scheme, host, port) with the host lowercased and the default port filled in. Comparing
    URL strings refuses same-origin variants that are not wrong — an uppercase hostname and an
    explicit :443 on https are the same origin as the plain form — so compare origins."""
    u = urllib.parse.urlsplit(url)
    return (u.scheme.lower(), (u.hostname or "").lower(),
            u.port or {"https": 443, "http": 80}.get(u.scheme.lower()))


def _path(url):
    """A URL's path with dot segments resolved. `/api/../apiary/` is `/apiary`, and a boundary
    test on the unresolved string accepts it as being under /api — so resolve before comparing,
    and do it for every relation rather than only the ones that get fetched. `rel="last"` is
    never fetched and is exactly what the completeness check keys on."""
    return posixpath.normpath(urllib.parse.urlsplit(url).path or "/")


def _under_api(url):
    """True when `url` is this API or something under it, on this origin."""
    up = _path(url)
    return _origin(url) == _origin(API) and (up == API_PATH or up.startswith(API_PATH + "/"))


def _same_url(a, b):
    """Same origin, same path, same query. The query matters: a redirect from a table to a
    FILTERED view of the same path answers a different question, and its (accurate) row count
    would then certify the wrong collection."""
    ua, ub = urllib.parse.urlsplit(a), urllib.parse.urlsplit(b)
    return (_origin(a) == _origin(b) and _path(a) == _path(b)
            and urllib.parse.parse_qs(ua.query, keep_blank_values=True)
            == urllib.parse.parse_qs(ub.query, keep_blank_values=True))


def _same_endpoint(url, endpoint):
    """Same origin and same path, ignoring the query. Used where a URL must name the endpoint
    being walked but may legitimately carry a different ?page=. The comparison is the same one
    _read() and release() use — applying a string test here and an origin test there is how an
    uppercase hostname came to be accepted in two places and refused in the third."""
    return _origin(url) == _origin(endpoint) and _path(url) == _path(endpoint)


class _SameOriginRedirect(urllib.request.HTTPRedirectHandler):
    """Check EVERY hop, not just where the chain lands. A chain that leaves the host and comes
    back ends on the allowed origin while having handed the request to someone else in between,
    so each hop must itself stay on the same https origin as the hop before it."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urllib.parse.urlsplit(newurl).scheme.lower() != "https":
            raise OmaError(f"refusing a redirect from {req.full_url} to {newurl}: not https")
        if _origin(newurl) != _origin(req.full_url):
            raise OmaError(f"refusing a redirect from {req.full_url} to {newurl}: every hop "
                           f"must stay on the same origin")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


_OPENER = urllib.request.build_opener(_SameOriginRedirect)


def _urlopen(req, timeout):
    """One place every request goes through, so the redirect rule cannot apply at some call
    sites and not others. No global opener is installed — importing this module changes nothing
    about urllib for the rest of the program."""
    return _OPENER.open(req, timeout=timeout)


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
    """One request. Returns (body, headers, final_url), checked against Content-Length and the
    cap.

    urllib follows redirects silently, so a check on the URL asked for says nothing about the
    URL answered. The rule here is the strictest one that still works against OMA and Zenodo:
    **the final URL must be the URL that was requested** — same origin, same path, same query.
    Every hop is checked separately by the opener above, so a chain that leaves the origin and
    returns is refused too."""
    with _urlopen(req, TIMEOUT) as r:
        if urllib.parse.urlsplit(r.url).scheme.lower() != "https":
            raise OmaError(f"{req.full_url} ended at {r.url}, which is not https")
        if not _same_url(r.url, req.full_url):
            raise OmaError(f"{req.full_url} was answered from {r.url}")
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
        return body, r.headers, r.url


def _detail(raw, ctype, length, cap):
    """OMA's error bodies are JSON objects with a non-blank 'detail' string. Anything else —
    Cloudflare's challenge page, the server's own HTML 500, a duplicate 'detail' key, a blank
    one, a body that disagrees with its Content-Length — is not an OMA answer, and must not be
    allowed to become a NotFound about an identifier. The success path applies these same
    checks; this is the error path applying them too."""
    if ctype != "application/json":
        return None
    if len(raw) > cap:
        return None
    if raw.startswith(b"\xef\xbb\xbf") or not raw.strip():
        return None
    if length is not None and (not (length.isascii() and length.isdigit())
                               or int(length) != len(raw)):
        return None
    try:
        d = json.loads(raw, object_pairs_hook=_no_dupes, parse_constant=_bad_constant)
    except (ValueError, OmaError):
        return None
    if not isinstance(d, dict) or not isinstance(d.get("detail"), str) or not d["detail"].strip():
        return None
    return d["detail"]


def get(path, params=None, base=API):
    """GET a JSON endpoint. Returns (object, headers, final_url).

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
            raw, h, final = _read(req, MAX_JSON)
            ctype = (h.get("Content-Type") or "").split(";")[0].strip()
            if ctype != "application/json":
                raise OmaError(f"content type {ctype!r}, not application/json, from {url}")
            if not raw.strip() or raw.startswith(b"\xef\xbb\xbf"):
                raise OmaError(f"empty body or BOM from {url}")
            obj = json.loads(raw, object_pairs_hook=_no_dupes, parse_constant=_bad_constant)
            if not isinstance(obj, (dict, list)):
                raise OmaError(f"reply is {type(obj).__name__}, not an object or a list, from {url}")
            return obj, h, final
        except urllib.error.HTTPError as e:
            body = e.read(MAX_JSON + 1)
            # An off-host or off-path error is not OMA's answer about an identifier, so it must
            # never become NotFound. e.url is where the error actually came from.
            same = _same_url(getattr(e, "url", "") or "", url)
            det = _detail(body, (e.headers.get("Content-Type") or "").split(";")[0].strip(),
                          e.headers.get("Content-Length"), MAX_JSON) if same else None
            if e.code == 404 and det:
                if "not unique" in det:
                    raise AmbiguousId(f"OMA refused {url}: {det}") from None
                raise NotFound(f"OMA has no record for {url}: {det}") from None
            where = url if same else f"{url} (answered from {getattr(e, 'url', '?')})"
            last = OmaError(f"HTTP {e.code} from {where}" + (f": {det}" if det else
                            f" with a {len(body)}-byte {(e.headers.get('Content-Type') or '?')} body"))
            if e.code < 500 and e.code != 429:
                raise last from None
        except (OmaError, http.client.HTTPException, OSError, ValueError) as e:
            last = e if isinstance(e, OmaError) else OmaError(f"{type(e).__name__}: {e} from {url}")
        if i + 1 < TRIES:
            time.sleep(2 * (i + 1))
    raise last


def _unpaged(h, what, rows):
    """These endpoints return a whole collection in one reply: /orthologs/, /isoforms/,
    /group/{nr}/ and /hog/.../members/ all sent no Link header and no X-Total-Count on
    2026-12-19, the largest case checked being a 6,341-member HOG at LUCA (3.2 MB).

    Returns what is known about completeness, which is the honest part. A `Link` header of ANY
    value — including empty — means the shape changed and raises: empty is not "no pagination",
    it is a header this helper has never seen and cannot interpret. If OMA ever starts sending
    X-Total-Count here it is used, because a count that can be checked always beats one that
    is ignored."""
    if "Link" in h:
        raise OmaError(f"{what} now sends a Link header ({h['Link']!r}) — it has started "
                       f"paginating and must be followed to the end before its rows are used")
    total = _declared_total(h, what)
    if total is None:
        return (f"unverified: {rows} rows arrived and {what} sends no X-Total-Count, so a reply "
                f"that ended early on a complete record cannot be told from a whole one")
    if total != rows:
        raise OmaError(f"{what}: X-Total-Count is {total} but {rows} rows arrived")
    return f"verified: {rows} rows matched X-Total-Count {total}"


def _str(d, key, where):
    """A string field. Whitespace-only counts as empty — a blank identifier is not an
    identifier, and accepting one lets a blank travel as if it were a name."""
    v = d.get(key)
    if not isinstance(v, str) or not v.strip():
        raise OmaError(f"{where}: {key} is {v!r}, not a non-blank string")
    return v


def _declared_total(h, where):
    """OMA sends X-Total-Count on its paginated endpoints (3,124 for HUMAN/YEAST pairs and
    2,983 for /genome/ on 2026-12-19) and on none of the others. Returns the integer or None."""
    vs = h.get_all("X-Total-Count")
    if not vs:
        return None
    # A reply carrying the header twice lets the reader pick which total to believe, and a
    # parser that takes the first would certify a short collection against the smaller one.
    if len(vs) > 1:
        raise OmaError(f"{where}: X-Total-Count sent {len(vs)} times ({vs}); which total the "
                       f"collection is checked against must not be a parser's choice")
    v = vs[0]
    if not (v.isascii() and v.isdigit()):
        raise OmaError(f"{where}: X-Total-Count is {v!r}, not a count")
    return int(v)


def _int(d, key, where):
    v = d.get(key)
    if type(v) is not int:
        raise OmaError(f"{where}: {key} is {v!r}, not an integer")
    return v


def release():
    """The release string and API version, from the live service. Record the release with every
    answer: orthology calls change between releases."""
    d, _, _f = get("/version/")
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
    if not isinstance(code, str) or not CODE.fullmatch(code):
        raise ValueError(f"an OMA species code is five uppercase letters or digits, got {code!r}")
    d, _, _f = get(f"/genome/{code}/")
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
    # The code is what every per-species filter keys on, so a malformed one does not merely
    # look odd — it silently removes the entry from its own species' results and the answer
    # becomes "no orthologue there". Hold it to the same five characters as /genome/{code}/.
    if not CODE.fullmatch(code):
        raise OmaError(f"{where}: species code {code!r} is not five uppercase characters, so "
                       f"this entry would not match any genome it is filtered against")
    if omaid[:len(code)] != code or not omaid[len(code):].isdigit():
        raise OmaError(f"{where}: omaid {omaid} is not its species code {code} followed by "
                       f"digits only")
    out = {"entry_nr": _int(e, "entry_nr", where), "omaid": omaid,
           "canonicalid": _str(e, "canonicalid", where), "code": code,
           "species": _str(sp, "species", f"{where} species"),
           "length": _int(e, "sequence_length", where),
           "is_main_isoform": e.get("is_main_isoform"),
           "oma_group": _int(e, "oma_group", where), "oma_hog_id": e.get("oma_hog_id")}
    if type(out["is_main_isoform"]) is not bool:
        raise OmaError(f"{where}: is_main_isoform is {out['is_main_isoform']!r}, not a boolean "
                       f"(0 and 1 compare equal to False and True, so a membership test would "
                       f"have accepted them)")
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
    d, _, _f = get(f"/protein/{urllib.parse.quote(ident, safe='')}/")
    return _entry(d, f"protein {ident}", full=full)


ISO_JOIN = "; and the isoform set it was resolved through was "


def basis(completeness):
    """A short label for a `completeness` string, composing EVERY basis it carries.

    A result can rest on two independent collections — the one it asked for, and the isoform
    set the query was resolved through — and either can be unverifiable. Reporting only the
    first is how a row came to read "verified" while the isoform set behind it was not, which
    is the reassuring half of two uncertainties. If either is unverified the label says so and
    names which, so a one-line display cannot lose the caveat."""
    if not isinstance(completeness, str) or not completeness.strip():
        raise OmaError(f"completeness is {completeness!r}")
    parts = completeness.split(ISO_JOIN)
    if len(parts) > 2:
        raise OmaError("completeness carries the isoform join more than once")
    names = ("the collection", "the isoform set")
    bad = []
    for name, part in zip(names, parts):
        head = part.split(":")[0].strip()
        if head not in ("verified", "unverified"):
            raise OmaError(f"completeness basis {head!r} is neither verified nor unverified")
        if head == "unverified":
            bad.append(name)
    if not bad:
        return "verified"
    if len(bad) == len(parts) > 1:
        return "unverified (both the collection and the isoform set)"
    return f"unverified ({bad[0]})"


def _with_isoform_basis(completeness, e):
    """If the query had to be resolved through /isoforms/, that reply's completeness is part of
    this answer's basis too: "which entry is the main isoform" was read off a collection OMA
    does not let a client verify either. Every call that resolves a query this way carries it —
    one of them dropping it is how a caveat goes missing from exactly one view."""
    if not e.get("isoform_completeness"):
        return completeness
    return f"{completeness}{ISO_JOIN}{e['isoform_completeness']}"


def _placed(e, how):
    """An entry OMA has actually put somewhere. An entry in no group AND no HOG answers every
    orthology question with an empty collection, so returning one would manufacture absence.
    Both isoform paths go through this: the directly-resolved one and the one that hops through
    /isoforms/, which previously checked only the genome."""
    if not e["oma_group"] and not e["oma_hog_id"]:
        raise OmaError(f"{e['omaid']} ({how}) sits in no OMA group and no HOG, so OMA's "
                       f"orthology answers for it are empty for a reason that is not biology")
    return e


def main_isoform(ident):
    """The entry OMA placed in a group and a HOG. A non-main isoform carries oma_group 0, an
    empty oma_hog_id, and an EMPTY ORTHOLOGUE LIST under HTTP 200 — so resolve to the main
    isoform before asking anything about orthology. UniProt's own primary accession can be the
    non-main entry: P38398 (human BRCA1) is HUMAN34016, whose /orthologs/ is empty, while the
    main isoform HUMAN34017 has 116."""
    e = protein(ident, full=False)
    if e["is_main_isoform"]:
        return _placed(e, "resolved directly")
    d, h, _f = get(f"/protein/{e['entry_nr']}/isoforms/")
    iso_completeness = _unpaged(h, f"/protein/{e['entry_nr']}/isoforms/",
                                len(d) if isinstance(d, list) else 0)
    if not isinstance(d, list) or not d:
        raise OmaError(f"{e['omaid']} is not the main isoform and /isoforms/ returned "
                       f"{type(d).__name__} of {len(d) if isinstance(d, list) else '?'}")
    isoforms = [_entry(x, f"isoform of {e['omaid']}") for x in d]
    # The reply has to be about the gene that was asked about. A well-formed, correctly placed
    # main entry for a DIFFERENT gene in the same genome would otherwise silently become the
    # query — the same shape of defect as certifying a filtered table with its own row count.
    if not any(x["entry_nr"] == e["entry_nr"] for x in isoforms):
        raise OmaError(f"/protein/{e['entry_nr']}/isoforms/ does not list {e['omaid']} itself, "
                       f"so it is not the isoform set of the entry that was asked about")
    mains = [x for x in isoforms if x["is_main_isoform"]]
    if len(mains) != 1:
        raise OmaError(f"{e['omaid']}: {len(mains)} main isoforms among {len(d)} isoforms")
    if mains[0]["code"] != e["code"]:
        raise OmaError(f"{e['omaid']}: its main isoform {mains[0]['omaid']} is in another genome")
    out = _placed(mains[0], f"reached from {e['omaid']} through /isoforms/")
    # Carry the isoform reply's own completeness: if that list was short, the "one main isoform"
    # conclusion rests on a collection nothing could verify.
    return {**out, "isoform_completeness": iso_completeness}


def orthologs(ident):
    """Every pairwise orthologue OMA infers for one entry, with its relation type.

    Returns (release, query_entry, rows, completeness). `rel_type` reads query:target — "1:1",
    "1:n", "m:1" or "m:n". This endpoint does NOT paginate and ignores per_page; the whole list
    comes back in one reply, so a Link header on it would mean the shape has changed.

    `completeness` says what is known about the reply being whole. OMA sends no row count here,
    so it reads "unverified": a reply cut short between two records is valid JSON of the right
    shape with a matching Content-Length, and no check on this side can see it. That matters
    because a missing row for one species reads as "no orthologue in that species"."""
    rel = release()["release"]
    e = main_isoform(ident)
    d, h, _f = get(f"/protein/{e['entry_nr']}/orthologs/")
    if not isinstance(d, list):
        raise OmaError(f"orthologs reply is {type(d).__name__}, not a list")
    completeness = _with_isoform_basis(
        _unpaged(h, f"/protein/{e['entry_nr']}/orthologs/", len(d)), e)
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
    return rel, e, out, completeness


def ortholog_in(answer, code):
    """Is there an orthologue in genome `code`, and is it one-to-one?

    `answer` is the tuple orthologs() returned, so several species cost one fetch. Returns a
    verdict from a closed set — "one-to-one", "one-to-many" or "none" — plus the matching
    entries and the release. "none" is a claim about biology, so it is returned only after the
    species code has been confirmed to be a genome in this release, and orthologs() has already
    refused to hand back an empty list for an entry that is not a main isoform in a group or a
    HOG. Every other outcome raises."""
    if not (isinstance(answer, tuple) and len(answer) == 4 and isinstance(answer[0], str)
            and isinstance(answer[1], dict) and isinstance(answer[2], list)
            and isinstance(answer[3], str)):
        raise ValueError("pass the tuple orthologs() returned, not a bare list of orthologues")
    rel, e, orth, completeness = answer
    g = genome(code)                                   # a wrong code is NotFound, never "none"
    if e["code"] == code:
        raise ValueError(f"{e['omaid']} is itself in {code}; orthologues are between species")
    hits = sorted((x for x in orth if x["code"] == code), key=lambda x: -x["score"])
    if not hits:
        verdict = "none"
    else:
        kinds = {x["rel_type"] for x in hits}
        if len(kinds) != 1:
            raise OmaError(f"{e['omaid']}: its {len(hits)} orthologues in {code} carry "
                           f"{sorted(kinds)} — one species cannot hold two relation types")
        verdict, least = VERDICTS[kinds.pop()]
        # The verdict is read off rel_type's TARGET half, not off the hit count, so "m:1" is
        # many-to-one and never one-to-many. The count then has to agree with the type: a lone
        # "1:n" hit claims several target genes and shows one, which is a contradiction, not an
        # answer worth returning.
        if (len(hits) < least) or (least == 1 and len(hits) != 1):
            raise OmaError(f"{e['omaid']}: {len(hits)} orthologue(s) in {code} typed "
                           f"{hits[0]['rel_type']}, which implies "
                           f"{'exactly one' if least == 1 else 'two or more'} on the target "
                           f"side — the relation type and the count disagree")
    return {"release": rel, "query": e, "target": g, "verdict": verdict, "orthologs": hits,
            "completeness": completeness}


def oma_group(ident):
    """The OMA group containing `ident`: a QUASI-clique in the orthology graph, with AT MOST ONE
    ENTRY PER SPECIES. OMA's primer is explicit that the strict all-pairs version is too
    stringent and that a tolerance parameter admits subgraphs missing a few edges, so the
    one-per-species rule is exact and the all-pairs rule is approximate — this checks the first
    and does not claim the second. Not a HOG: a group's members can sit in many different HOGs."""
    e = main_isoform(ident)
    if not e["oma_group"]:
        raise OmaError(f"{e['omaid']} is in no OMA group (oma_group 0)")
    d, h, _f = get(f"/group/{e['oma_group']}/")
    if not isinstance(d, dict):
        raise OmaError("group reply is not an object")
    nr = _int(d, "group_nr", "group")
    if nr != e["oma_group"]:
        raise OmaError(f"asked for group {e['oma_group']}, reply is group {nr}")
    members = d.get("members")
    if not isinstance(members, list) or not members:
        raise OmaError(f"group {nr}: members is {str(members)[:60]}")
    completeness = _unpaged(h, f"/group/{nr}/", len(members))
    out = [_entry(x, f"group {nr} member") for x in members]
    codes = [x["code"] for x in out]
    if len(set(codes)) != len(codes):
        raise OmaError(f"group {nr} has two entries from one species — an OMA group holds at "
                       f"most one per species, which is the part of the definition that is "
                       f"exact rather than tolerance-bounded")
    if not any(x["entry_nr"] == e["entry_nr"] for x in out):
        raise OmaError(f"group {nr} does not list {e['omaid']}, which named it")
    if any(x["oma_group"] != nr for x in out):
        raise OmaError(f"group {nr} lists a member whose own oma_group differs")
    return {"group_nr": nr, "description": d.get("description"), "fingerprint": d.get("fingerprint"),
            "members": out, "hogs": sorted({x["oma_hog_id"] for x in out if x["oma_hog_id"]}),
            "completeness": _with_isoform_basis(completeness, e)}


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
    d, h, _f = get(f"/hog/{urllib.parse.quote(e['oma_hog_id'], safe='')}/members/", p)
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
    completeness = _unpaged(h, f"/hog/{hog_id}/members/", len(members))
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
            "species": sorted({x["code"] for x in out}),
            "completeness": _with_isoform_basis(completeness, e)}


_LINK = re.compile(r'<([^>]+)>;\s*rel="([a-z]+)"')


def _links(h, where):
    """The Link header as {rel: url}. A header that is present but yields no rel at all — an
    empty field included — is a shape this helper has not seen and cannot act on."""
    if "Link" not in h:
        return {}
    out = {rel: url for url, rel in _LINK.findall(h["Link"])}
    if not out:
        raise OmaError(f"{where}: Link header {h['Link']!r} carries no rel= this helper knows")
    # rel="last" is completeness evidence, so where it points matters as much as which page it
    # names: another host's ?page=1 would otherwise satisfy the end-of-walk check.
    for rel, u in out.items():
        if not _under_api(u):
            raise OmaError(f"{where}: rel=\"{rel}\" points at {u} (path {_path(u)}), which is "
                           f"not this API — a prefix is not a path boundary, and dot segments "
                           f"are resolved first because /api/../apiary/ is /apiary")
    return out


def _page_of(url, where):
    """The `page` number a pagination URL asks for. Page 1 is the unnumbered first request."""
    q = urllib.parse.parse_qs(urllib.parse.urlsplit(url).query).get("page")
    if q is None:
        return 1
    if len(q) != 1 or not (q[0].isascii() and q[0].isdigit()) or int(q[0]) < 1:
        raise OmaError(f"{where}: page parameter {q!r} is not a page number")
    return int(q[0])


def walk(path, where, cap=100_000):
    """Follow a paginated endpoint to the end and return (rows, pages_seen, completeness).

    Counting requests is not counting pages: a continuation that jumps from page 1 to page 3,
    or a walk that ends on an empty page, both make the right NUMBER of requests and still drop
    rows. So this records WHICH page each reply answered and requires the sequence to be exactly
    1..n with no gap and no repeat, refuses an empty page anywhere, and — where OMA sends
    X-Total-Count, which it does on /pairs/ and /genome/ — requires the rows to match it.
    Without that header a walk can only be called well-formed, not verified complete."""
    rows, seen, params, total, last_page = [], [], None, None, None
    url = API + path
    while True:
        d, h, final = get(path, params)
        # The page number comes from the url the server ANSWERED, not the one asked for: a
        # continuation that skips a page and a server that answers a different page are two
        # different faults and both drop rows.
        if not _same_endpoint(final, API + path):
            raise OmaError(f"{where}: a request for page {_page_of(url, where)} was answered "
                           f"from {final}")
        page = _page_of(final, where)
        if not seen and page != 1:
            raise OmaError(f"{where}: the first reply answered page {page}, not page 1, so "
                           f"every row before it is missing")
        if page in seen:
            raise OmaError(f"{where}: page {page} answered twice during one walk")
        if seen and page != seen[-1] + 1:
            raise OmaError(f"{where}: the walk went from page {seen[-1]} to page {page}; a "
                           f"continuation that skips a page drops every row on it")
        seen.append(page)
        if not isinstance(d, list):
            raise OmaError(f"{where} page {page} is {type(d).__name__}, not a list")
        if not d:
            raise OmaError(f"{where}: page {page} of {len(seen)} is empty; OMA pointed a "
                           f"continuation or a rel=\"last\" at a page with no rows")
        rows += d
        if len(rows) > cap:
            raise OmaError(f"{where}: over {cap} rows; raise cap deliberately")
        n = _declared_total(h, where)
        if n is not None:
            if total is not None and n != total:
                raise OmaError(f"{where}: X-Total-Count moved from {total} to {n} mid-walk")
            total = n
        link = _links(h, where)
        for rel in ("next", "last"):
            if rel in link and _page_of(link[rel], where) < page:
                raise OmaError(f"{where}: rel=\"{rel}\" on page {page} points backwards")
        if "last" in link:
            n_last = _page_of(link["last"], where)
            if last_page is not None and n_last != last_page:
                raise OmaError(f"{where}: rel=\"last\" moved from page {last_page} to {n_last} "
                               f"mid-walk")
            last_page = n_last
        nxt = link.get("next")
        if not nxt:
            break
        if not _same_endpoint(nxt, API + path):
            raise OmaError(f"{where}: rel=\"next\" points outside {path}: {nxt}")
        url = nxt
        params = dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(nxt).query)) or None
    # OMA drops rel="last" from the final page (it sends rel="first" and rel="prev" there), so
    # the figure comes from an earlier page and the walk must have reached exactly it.
    if last_page is not None and seen[-1] != last_page:
        raise OmaError(f"{where}: the walk ended on page {seen[-1]} but rel=\"last\" said "
                       f"page {last_page}")
    if total is None:
        return rows, seen, (f"unverified: {len(rows)} rows over pages 1-{seen[-1]} and {where} "
                            f"sends no X-Total-Count")
    if total != len(rows):
        raise OmaError(f"{where}: X-Total-Count is {total} but the walk collected {len(rows)} "
                       f"rows over pages 1-{seen[-1]}")
    return rows, seen, f"verified: {len(rows)} rows over pages 1-{seen[-1]} matched X-Total-Count {total}"


def genomes():
    """Every genome in the release, walked to the end. Cross-checks the species file: on
    2026-12-19 both gave 2,983, with the same set of codes."""
    rows, pages, completeness = walk("/genome/", "/genome/", cap=20_000)
    out = {}
    for x in rows:
        if not isinstance(x, dict):
            raise OmaError(f"/genome/: row is {type(x).__name__}, not an object")
        code = _str(x, "code", "/genome/ row")
        if not CODE.fullmatch(code):
            raise OmaError(f"/genome/: code {code!r} is not five uppercase characters")
        if code in out:
            raise OmaError(f"/genome/ lists {code} twice")
        out[code] = {"species": _str(x, "species", f"/genome/ {code}"),
                     "taxon_id": _int(x, "taxon_id", f"/genome/ {code}")}
    return {"genomes": out, "pages": len(pages), "completeness": completeness}


def pairs(code1, code2, cap=100_000):
    """Every orthologous pair between two genomes, walked to the end.

    This endpoint paginates at 100 rows, announces rel="next" and rel="last", and sends
    X-Total-Count (3,124 for HUMAN/YEAST on 2026-12-19). An unfollowed first page is 100 rows
    of however many there are and reads exactly like a complete answer."""
    if code1 == code2:
        raise ValueError("a species pair needs two different genomes")
    g1, g2 = genome(code1), genome(code2)
    where = f"/pairs/{code1}/{code2}/"
    raw, pages, completeness = walk(where, where, cap=cap)
    rows, seen = [], set()
    for x in raw:
        if not isinstance(x, dict):
            raise OmaError(f"{where}: row is {type(x).__name__}, not an object")
        a = _entry(x.get("entry_1") or {}, "pair entry_1")
        b = _entry(x.get("entry_2") or {}, "pair entry_2")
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
    return {"genomes": (g1, g2), "pages": len(pages), "pairs": rows,
            "completeness": completeness}


# ---- the release files -------------------------------------------------------------------
# omabrowser.org/<release>/<file> is a 302 to one Zenodo version record. The release string the
# API reports ("All.May2026") is NOT a pin: three Zenodo versions share it. Pin the record id.

SPECIES_RECORD = "23757651"            # Zenodo version All.May2026.2, DOI 10.5281/zenodo.23757651


def zenodo_manifest(record):
    """One Zenodo version record's file list, fetched once: {name: {"size", "md5"}} plus the
    record's version and licence. Asking for two names through two fetches cannot prove
    anything about either, because the two answers may describe different records — so take the
    manifest once and ask it both questions."""
    d, _, _f = get(f"/{record}", base=ZENODO)
    if not isinstance(d, dict):
        raise OmaError("Zenodo record reply is not an object")
    files = d.get("files")
    if not isinstance(files, list) or not files:
        raise OmaError(f"Zenodo record {record} lists no files")
    meta = d.get("metadata") or {}
    rid = d.get("id")
    if str(rid) != str(record):
        raise OmaError(f"asked Zenodo for record {record}, reply is record {rid!r}")
    out = {}
    for f in files:
        if not isinstance(f, dict):
            raise OmaError(f"Zenodo record {record}: file entry is {type(f).__name__}")
        name = _str(f, "key", f"{record} file")
        if name in out:
            raise OmaError(f"Zenodo record {record} lists {name!r} twice")
        size = _int(f, "size", f"{record}/{name}")
        chk = _str(f, "checksum", f"{record}/{name}")
        if size < 1:
            raise OmaError(f"{record}/{name}: size is {size}")
        if not chk.startswith("md5:") or not re.fullmatch(r"[0-9a-f]{32}", chk[4:]):
            raise OmaError(f"{record}/{name}: checksum {chk!r} is not an md5")
        out[name] = {"size": size, "md5": chk[4:]}
    return {"record": str(record), "version": meta.get("version"),
            "license": ((meta.get("license") or {}).get("id")), "files": out}


def zenodo_file(name, manifest):
    """One file's size and md5 from a manifest already in hand. Raises NotFound naming the
    record, its version and how many files it does hold, so a renamed or withdrawn pinned
    object fails loudly instead of being retried into silence."""
    if name not in manifest["files"]:
        raise NotFound(f"Zenodo record {manifest['record']} ({manifest['version']}) carries no "
                       f"file named {name!r}, of {len(manifest['files'])}: "
                       f"{sorted(manifest['files'])[:6]}…")
    return {"record": manifest["record"], "version": manifest["version"],
            "license": manifest["license"], "name": name, **manifest["files"][name]}


def species_file(dest=".", record=SPECIES_RECORD):
    """Download oma-species.txt for the pinned release, check it against Zenodo's own manifest,
    write it with a sidecar, and return {code: row}. The Source column names the upstream the
    sequences for each genome came from — the third parties OMA's licence note points at."""
    meta = zenodo_file("oma-species.txt", zenodo_manifest(record))
    if meta["license"] != "cc-by-4.0":
        raise OmaError(f"Zenodo record {record} is licensed {meta['license']!r}, not cc-by-4.0")
    url = f"https://zenodo.org/records/{record}/files/oma-species.txt?download=1"
    last = None
    for i in range(TRIES):
        try:
            raw, h, _f = _read(urllib.request.Request(url, headers=UA), MAX_FILE)
            if len(raw) != meta["size"]:
                raise OmaError(f"wrong size: {len(raw)} bytes, the manifest says {meta['size']}")
            got = hashlib.md5(raw).hexdigest()
            if got != meta["md5"]:
                raise OmaError(f"wrong md5: {got}, the manifest says {meta['md5']}")
            break
        except urllib.error.HTTPError as e:
            came_from = getattr(e, "url", "") or ""
            last = OmaError(f"HTTP {e.code} for {url}" if _same_url(came_from, url)
                            else f"HTTP {e.code} for {url}, answered from {came_from}")
            # A 404 from a different Zenodo path or query is not this file being withdrawn from
            # this record. Only the url that was asked for can report that.
            if e.code == 404 and _same_url(came_from, url):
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
        if not CODE.fullmatch(row["OMA_Code"]):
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

**A redirect is checked where it lands, at every hop, and against the whole URL.** `urllib`
follows redirects silently, so a check on the URL you asked for says nothing about the URL that
answered. Three rules, because each is a separate way to be answered by the wrong thing:

- **The final URL must be the URL that was requested** — same origin, same path, **same query**.
  The query is not a detail: a redirect from a table to a *filtered view of the same path*
  answers a different question, and its own perfectly accurate `X-Total-Count` would then
  certify the wrong collection as complete.
- **Every hop is checked, not just where the chain lands.** A chain that leaves the origin and
  comes back ends somewhere allowed while having handed the request to someone else in between,
  and the final-URL rule alone cannot see that. The helper builds its own opener with a redirect
  handler that refuses any hop changing origin or dropping to `http`. It installs no global
  opener, so importing it changes nothing about `urllib` for the rest of your program.
- **The same rule applies to errors.** An HTTP 404 from a host you never meant to talk to is not
  a fact about OMA's identifiers, so a `detail` string is read as OMA's answer only when the
  error came from the URL that was asked for. Otherwise it is an `OmaError` naming both.

**Compare origins, not strings, and do it in exactly one place.** A hostname is
case-insensitive and `:443` is the default for `https`, so
`https://OMABROWSER.ORG:443/api/version/` is the same origin as the plain form and is accepted.
Refusing it would be a false alarm, and `Try it` asserts both directions — for the final URL,
for the paginated walk's own checks, and for a `rel="next"`. That last one is the lesson: the
rule was first written as a string comparison in the walker and an origin comparison everywhere
else, so the same uppercase hostname was accepted by two call sites and refused by the third.
One comparison function now serves all of them.

**A prefix is not a path boundary, and a path is not a string.** `rel="last"` must point under
`/api`, and `/apiary/?page=1` starts with `/api`, so the check tests for the path itself or the
path followed by `/`. That is still not enough on its own: `/api/../apiary/` resolves to
`/apiary` while *starting* with `/api/`, so dot segments are resolved before anything is
compared. The rule runs over **every** relation, not only the ones that get fetched —
`rel="last"` is never fetched and is exactly what the completeness check keys on, which is why
it was the one left behind. And normalising refuses lookalikes without refusing equivalents:
`/api/../api/pairs/HUMAN/YEAST/` resolves to the endpoint itself and is accepted, which `Try it`
asserts alongside the refusals.

The one redirect that is expected is `omabrowser.org/<release>/<file>` → Zenodo. It crosses
origins, so the helper does not follow it: it fetches Zenodo directly.

**Requiring the query to match exactly is strict, and that strictness was checked against the
live services before it shipped.** If OMA or Zenodo appended a default parameter to a reply's
URL, this rule would refuse every real response. On 2026-12-19 neither did: the final URL equalled
the requested URL on `/api/version/`, `/api/pairs/HUMAN/YEAST/` with and without `?page=`,
`/api/genome/?page=2`, `/api/protein/P04637/orthologs/`, the Zenodo record and the Zenodo file
URL including its own `?download=1`. **This is the bound**: should either service begin adding
one, the helper refuses everything rather than accepting the wrong collection — a loud failure,
and `Try it` is where you would see it first.

## Is there a one-to-one orthologue in that species?

```python
import oma

answer = oma.orthologs("P04637")           # human p53, by UniProt accession
release, query, rows, completeness = answer
print(f"{query['omaid']} ({query['canonicalid']}), {query['species']}, OMA group "
      f"{query['oma_group']}, HOG {query['oma_hog_id']}")
print(f"{len(rows)} orthologues across {len({r['code'] for r in rows})} species in {release}")

for code in ("MOUSE", "RATNO", "RATRT", "DANRE", "CHICK", "DROME", "YEAST"):
    r = oma.ortholog_in(answer, code)
    hits = ", ".join(f"{x['omaid']} ({x['canonicalid']}) {x['rel_type']}" for x in r["orthologs"])
    # A bare "none" is the one line a reader will quote, so the caveat travels ON it rather
    # than once above the table where it is read as a header and forgotten.
    if r["verdict"] == "none":
        # oma.basis() composes every basis the result carries, so a verified collection resting
        # on an unverified isoform set cannot print as "verified". See "Well-framed is not
        # verified complete" for what an unverified basis does and does not rule out.
        hits = f"OMA returned no pairwise call; completeness {oma.basis(r['completeness'])}"
    print(f"  {r['target']['species'][:28]:<28} {r['verdict']:<13} {hits}")

# UniProt's own accession for BRCA1 is not OMA's main isoform, and answers [] under HTTP 200.
direct = oma.protein("P38398", full=False)
print(f"P38398 resolves to {direct['omaid']}, main isoform {direct['is_main_isoform']}, "
      f"group {direct['oma_group']}")
_, main, brca, _c = oma.orthologs("P38398")
print(f"  the main isoform is {main['omaid']} ({main['canonicalid']}) with {len(brca)} "
      f"orthologues, all {sorted({x['rel_type'] for x in brca})}")

# m:1 does not occur for p53, so here is one that does: human LDHA, whose own lineage
# duplicated into LDHA/LDHB/LDHC, against a mosquito that kept a single copy.
ldh = oma.orthologs("P00338")
for code in ("MOUSE", "AEDAE"):
    r = oma.ortholog_in(ldh, code)
    print(f"LDHA in {r['target']['species'][:24]:<24} {r['verdict']:<13} "
          f"{[(x['omaid'], x['rel_type']) for x in r['orthologs']]}")

for bad in ("RAT", "TP53"):
    try:
        oma.ortholog_in(answer, bad) if bad == "RAT" else oma.protein(bad)
    except (ValueError, oma.AmbiguousId) as e:
        print(f"refused {bad}: {str(e).split(': ')[-1]}")
```

Output on 2026-12-19:

```text
HUMAN31534 (P53_HUMAN), Homo sapiens, OMA group 1458663, HOG HOG:F0782425.2c.7a
157 orthologues across 143 species in All.May2026
  Mus musculus                 one-to-one    MOUSE05660 (P53_MOUSE) 1:1
  Rattus norvegicus            one-to-one    RATNO03077 (ENSRNOP00000092831.1) 1:1
  Rattus rattus                one-to-many   RATRT23580 (XP_032768227.1) 1:n, RATRT08728 (XP_032750564.1) 1:n
  Danio rerio                  one-to-many   DANRE35793 (G1K2L5) 1:n, DANRE49028 (ENSDARP00000145150.1) 1:n
  Gallus gallus                one-to-one    CHICK68530 (P53_CHICK) 1:1
  Drosophila melanogaster      none          OMA returned no pairwise call; completeness unverified (the collection)
  Saccharomyces cerevisiae (st none          OMA returned no pairwise call; completeness unverified (the collection)
P38398 resolves to HUMAN34016, main isoform False, group 0
  the main isoform is HUMAN34017 (NP_001394514.1) with 116 orthologues, all ['1:1']
LDHA in Mus musculus             one-to-one    [('MOUSE56002', '1:1')]
LDHA in Aedes aegypti            many-to-one   [('AEDAE06808', 'm:1')]
refused RAT: an OMA species code is five uppercase letters or digits, got 'RAT'
refused TP53: requested id 'TP53' is not unique
```

Four things in that output are the point of the page:

- **`RAT` is not an OMA species code.** UniProt calls *Rattus norvegicus* `RAT`; OMA calls it
  `RATNO`, and `RATRT` is *Rattus rattus*, a different animal. Filter 157 orthologues by `RAT`
  and you get an empty list, which reads exactly like "human p53 has no orthologue in rat" — and
  that is false, because it is one-to-one with `RATNO03077`. Reach for `RATRT` instead and you
  get a different species, two co-orthologues and no one-to-one relationship at all. One wrong
  code, two different wrong answers. The helper checks the code against `/genome/{code}/` before
  it will report absence, so a bad code raises.
- **`none` means OMA returned no pairwise call for that species — which is not the same as the
  gene having no orthologue there.** Both genomes are in OMA (30,719 and 6,600 entries), the
  codes were checked first, and OMA infers no pairwise orthologue of human TP53 in either. But
  the Alliance of Genome Resources calls *Drosophila* `p53` (`FB:FBgn0039044`) an orthologue of
  human TP53, matched by **6 prediction methods** at stringent filtering (read 2026-12-19;
  `alliance-genome` is the skill that serves this). Two reference resources disagree, and the
  disagreement is the finding — so report `none` as *"OMA has no pairwise call"*, never as
  *"this gene has no orthologue in that species"*. The verdict carries a `completeness` string
  for the same reason; print it.
- **The release travels with the answer.** `All.May2026`. Record it.
- **A non-main isoform answers with an empty list under HTTP 200, and UniProt's own primary
  accession can be one.** `ENSP00000269305` is a real Ensembl protein id for human p53. It
  resolves to `HUMAN31536`, `is_main_isoform: false`, `oma_group: 0`, `oma_hog_id: ""`, and its
  `/orthologs/` returns `[]` with HTTP 200 — at the same 393 aa as the main isoform, so nothing
  about the record looks wrong.

  **It is worse than a secondary-id problem.** `P38398` is UniProt's primary accession for human
  BRCA1; `BRCA1_HUMAN` is that entry's name rather than a second accession. Both spellings
  resolve to `HUMAN34016`, which is **not**
  OMA's main isoform, sits in no group and no HOG, and answers `/orthologs/` with `[]` under
  HTTP 200. OMA's main isoform for that gene is `HUMAN34017`, whose `canonicalid` is a RefSeq
  accession (`NP_001394514.1`), and it has **116 orthologues, every one of them `1:1`**. Ask the
  obvious question with the obvious identifier and the answer is "BRCA1 has no orthologue in any
  species". `main_isoform()` resolves through `/protein/{entry}/isoforms/` — 24 isoforms for
  p53, 32 for BRCA1, exactly one main in each — and every orthology call goes through it.

  Two things that resolution must not take on trust. **The reply has to be about the entry that
  was asked about**: a well-formed, correctly placed main entry for a *different* gene in the
  same genome would otherwise become the query, and the answer would be that gene's — so the
  queried entry must appear in its own isoform list. And **that list carries no row count
  either**, so "this one is the main isoform" rests on a collection OMA does not let a client
  verify; the isoform reply's completeness string is carried into the answer rather than dropped
  once it has been used.

### Well-framed is not verified complete

A reply can be valid JSON, of the right shape, with a `Content-Length` that matches the bytes
that arrived, and still be missing records — a body cut between two complete records looks
exactly like a short answer. No check on the client side can see that, so the honest move is to
say which of the two you have. **OMA sends `X-Total-Count` on `/pairs/` and `/genome/` and on
nothing else** (3,124 and 2,983 on 2026-12-19), so every result here carries a `completeness`
string that reads one of two ways:

- `verified: 3124 rows over pages 1-32 matched X-Total-Count 3124` — the collection was
  counted against a total the server published.
- `unverified: 157 rows arrived and /protein/24438216/orthologs/ sends no X-Total-Count, so a
  reply that ended early on a complete record cannot be told from a whole one` — the reply was
  well-framed and that is all that is known.

Orthologues, isoforms, OMA groups and HOG members are all in the second category. That is
exactly where a missing row turns into "no orthologue in that species", which is why
`ortholog_in()` hands the string back with the verdict rather than printing a bare `none` — and
why the worked example prints it **on the `none` row itself**, not once above the table. A
caveat that sits above a result is read as a header and forgotten; the line a reader quotes is
the row.

**A result can rest on two collections, and a one-line display must not show only the kinder
one.** Every call that resolves a query through `/isoforms/` carries that reply's completeness
into its own — `orthologs()`, `oma_group()` and `hog_members()` alike — so a result can be
verified in the collection it asked for and unverified in the isoform set behind it. Summarising
by taking the first basis printed `verified` on exactly that case, which is the reassuring half
of two uncertainties and the opposite of what putting the caveat on the row was for.
`basis(completeness)` composes them and names which is weak:

| what the result rests on | `basis()` |
|---|---|
| both counted against a published total | `verified` |
| the collection has no count | `unverified (the collection)` |
| the collection counted, the isoform set not | `unverified (the isoform set)` |
| neither counted | `unverified (both the collection and the isoform set)` |

The row therefore reads `OMA returned no pairwise call; completeness unverified (the
collection)` — a status and the word `completeness`, which is the field name to search for and
the heading of this section, so the reader can get from the row to what an unverified basis
does and does not rule out. A string that is blank, carries an unrecognised basis, or repeats
the isoform join raises rather than being summarised into something cheerful.

**Which endpoints page, and which do not.** Only `/pairs/{a}/{b}/`, `/genome/` and `/hog/` sent a
`Link` header on 2026-12-19. `/protein/{id}/orthologs/`, `/protein/{id}/isoforms/`,
`/group/{nr}/` and `/hog/{id}/members/` sent none, and return the whole collection in one reply —
the largest case checked being the root HOG of human beta-actin (`HOG:F1075516` at `LUCA`), which
came back as **6,341 members across 847 species in a single 3.2 MB reply** with no `Link` header.
`/orthologs/` also **silently ignores `per_page`**: `?per_page=5` still returned all 157 rows.

Absence of a header today is not a promise, so the helper looks for one on **all four** of those
endpoints and raises if it appears, rather than keeping a first page and calling it the
collection. A `Link` header of *any* value counts, the empty string included: empty is not
"no pagination", it is a header this page has never seen, and reading it as an absence would
decide completeness by assumption. If one of the four ever starts sending `X-Total-Count`, the
helper checks the rows against it instead of ignoring it.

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

one_page, _, _url = oma.get("/pairs/HUMAN/YEAST/")  # what an unpaginated client would keep
whole = oma.pairs("HUMAN", "YEAST")
print(f"first page alone: {len(one_page)} pairs")
print(f"following Link to the end: {len(whole['pairs'])} pairs over {whole['pages']} pages "
      f"({100 * len(one_page) / len(whole['pairs']):.1f}% of the table on page 1)")
print(" ", whole["completeness"])
print(" ", collections.Counter(kind for *_, kind in whole["pairs"]).most_common())
one_to_one = [(a["canonicalid"], b["canonicalid"]) for a, b, k in whole["pairs"] if k == "1:1"]
print(f"  {len(one_to_one)} pairs are 1:1; for example {one_to_one[0]}")
```

Output on 2026-12-19:

```text
first page alone: 100 pairs
following Link to the end: 3124 pairs over 32 pages (3.2% of the table on page 1)
  verified: 3124 rows over pages 1-32 matched X-Total-Count 3124
  [('m:n', 1083), ('1:1', 1073), ('m:1', 758), ('1:n', 210)]
  1073 pairs are 1:1; for example ('EF1B_HUMAN', 'EF1B_YEAST')
```

An unfollowed first page is 100 rows and looks exactly like a complete table. **Counting
requests is not counting pages**: a continuation that jumps from page 1 to page 3, or a walk
that ends on an empty page, both make the right number of requests and still drop rows. So the
walk records *which* page each reply answered — taken from the URL the server answered, not the
one asked for — and requires:

- the page sequence to be exactly 1..n, starting at 1, with no gap and no repeat;
- no empty page anywhere, first or last;
- the rows to equal **`X-Total-Count`**, which OMA publishes here (3,124 for HUMAN/YEAST), sent
  exactly once — a reply carrying the header twice lets the reader pick which total to believe,
  and a parser taking the first would certify a short collection against the smaller number;
- every `Link` relation, `rel="last"` included, to point at this API on this origin. `rel="last"`
  *is* the end-of-walk evidence, so another host's `?page=1` must not satisfy it, and a
  `rel="next"` naming a different endpoint under `/api` must not be followed — same origin and
  same API is not the same table;
- the walk to end on the page `rel="last"` named. OMA drops `rel="last"` from the final page —
  it sends `rel="first"` and `rel="prev"` there — so that figure comes from an earlier page,
  and a `rel="last"` that moves mid-walk raises.

`per_page` *is* honoured here, which makes it a trap in the other direction — `?per_page=5`
turns 32 pages into 625. The same walker drives `genomes()`, which is how the 2,983 figure in
this page is reproducible rather than asserted.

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

man = oma.zenodo_manifest(oma.SPECIES_RECORD)      # one manifest, asked every question below
print(f"Zenodo record {man['record']} ({man['version']}, {man['license']}): "
      f"{len(man['files'])} files")
print("  oma-groups.orthoXML.gz   ->", oma.zenodo_file("oma-groups.orthoXML.gz", man)["size"],
      "bytes")
try:
    oma.zenodo_file("oma-groups.orthoXML.xml.gz", man)   # the name in OMA's own page metadata
except oma.NotFound as e:
    print("  oma-groups.orthoXML.xml.gz ->", str(e).split(", of ")[0].split(") ")[-1])

sp = oma.species_file("oma_release")
meta = json.load(open("oma_release/oma-species.oma.json"))
print(f"{len(sp)} genomes in {meta['version']} ({meta['size']} bytes, md5 {meta['md5'][:12]}…)")
print("  RATNO ->", sp["RATNO"]["Scientific_Name"], "|", sp["RATNO"]["Source"], "|",
      sp["RATNO"]["Release"])
print("  'RAT' in the file?", "RAT" in sp)
neg = sum(1 for r in sp.values() if int(r["OMA_Taxon_ID"]) < 0)
print(f"  {neg} genomes carry a negative OMA_Taxon_ID (prokaryotes, derived from GTDB), "
      f"{len(sp) - neg} carry the NCBI id")
src = collections.Counter(r["Source"] for r in sp.values())
print(f"  {len(src)} distinct upstream sequence sources:", src.most_common(4))

walked = oma.genomes()                              # the same figure from the API, independently
print(f"/genome/ walked: {len(walked['genomes'])} genomes over {walked['pages']} pages")
print(f"  {walked['completeness']}")
print("  same set of codes as the file:", set(walked["genomes"]) == set(sp))
```

Output on 2026-12-19:

```text
Zenodo record 23757651 (All.May2026.2, cc-by-4.0): 26 files
  oma-groups.orthoXML.gz   -> 301435059 bytes
  oma-groups.orthoXML.xml.gz -> carries no file named 'oma-groups.orthoXML.xml.gz'
2983 genomes in All.May2026.2 (415680 bytes, md5 0be0e147d873…)
  RATNO -> Rattus norvegicus | Ensembl | Ensembl 106; mRatBN7.2; GCA_015227675.2
  'RAT' in the file? False
  2162 genomes carry a negative OMA_Taxon_ID (prokaryotes, derived from GTDB), 821 carry the NCBI id
  27 distinct upstream sequence sources: [('EBI', 834), ('GenomeReviews', 521), ('EnsemblGenomes', 494), ('NCBI', 431)]
/genome/ walked: 2983 genomes over 30 pages
  verified: 2983 rows over pages 1-30 matched X-Total-Count 2983
  same set of codes as the file: True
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
`zenodo_file(name, zenodo_manifest(record))` any file name to get its size and md5 before
committing to a download — the manifest is fetched once and then asked about as many names as
you like, which is also why the two-sided check below can be about one record rather than two.

## What this page could not verify

- **Whether a reply that ended early on a complete record is whole.** This is the one defect on
  this page that cannot be closed from the client side. A body cut between two complete records
  is valid JSON of the right shape, and its `Content-Length` matches the bytes that arrived, so
  no framing check can see it: remove the mouse row from p53's orthologue list and
  `ortholog_in(answer, "MOUSE")` returns `none` rather than raising. Where OMA publishes
  `X-Total-Count` — `/pairs/` and `/genome/` — the rows are checked against it and the result
  says `verified`. Where it does not — `/orthologs/`, `/isoforms/`, `/group/` and
  `/hog/.../members/` — the result says `unverified` and why, and a `none` verdict carries that
  string. Treating well-framed as complete is the mistake; saying which one you have is the
  remedy available.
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
- **Whether OMA or the Alliance is right about fly p53.** OMA returns no pairwise orthologue of
  human TP53 in *Drosophila melanogaster*; the Alliance of Genome Resources returns
  `FB:FBgn0039044` (`p53`) matched by 6 prediction methods at stringent filtering (both read
  2026-12-19). This page does not adjudicate that — it reports what OMA returned, in words that
  do not claim more. `alliance-genome` serves the other side.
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

  On this host the two lines read `IPv4 200` in 0.33–0.38 s across runs and `IPv6 000 20.00s`
  every time, and the second `curl` exits 28. That is a measurement of one machine's network,
  not a specification: a host with no IPv6 route at all, or one whose IPv6 works, will print
  something else. What the block is for is telling you whether the two families differ by
  seconds on *your* machine — if they do, a stalled request is your route and not OMA.

## Try it

**Data:** the live OMA REST API (`omabrowser.org/api`, release All.May2026, no key) and
`oma-species.txt` (415,680 bytes) from Zenodo record 23757651, version All.May2026.2 — both
CC BY 4.0, both open to anyone. **Run:** the block writes the helper and its checks into a fresh
directory and runs them; it needs network access and took **108 seconds** end to end on
2026-12-19, most of that the 32-page `HUMAN`/`YEAST` walk and the 30-page `/genome/` walk. The
**174 stubbed checks run first and need no network at all**.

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
  them, the empty string included. The pinned-object check is two-sided against **one** manifest
  — the real name resolves with its exact size and md5, and the wrong name raises — because two
  fetches could describe two different records. Each of the four relation types maps to its own
  verdict, checked in both directions, and a hit count that contradicts its type raises. A reply
  whose final URL left the expected host is refused even when its body is valid. A paginated
  walk is checked by which pages arrived and how many rows, against `X-Total-Count`. Both
  isoform paths apply the same placement guard. A species code that is not five uppercase
  characters raises rather than dropping an entry out of its own species.
- **Observed values on 2026-12-19, release All.May2026** — these move when OMA rebuilds, so a
  mismatch is drift to investigate, not a bug. P04637 → HUMAN31534, 393 aa, OMA group 1458663,
  HOG `HOG:F0782425.2c.7a`; 157 orthologues across 143 species, 130 typed `1:1` and 27 `1:n`;
  one-to-one in `MOUSE` (MOUSE05660), `RATNO` (RATNO03077) and `CHICK` (CHICK68530), one-to-many
  in `DANRE` and `RATRT`, none in `DROME`, `YEAST`, `CAEEL` or `ARATH`; group 1458663 with 88
  members in 88 species across 14 HOGs; the HOG at 25/23 (Primates, the default), 101/83
  (Mammalia) and 130/108 (Euteleostomi); `HUMAN`/`YEAST` 3,124 pairs over 32 pages matching
  `X-Total-Count` 3,124, split 1:1 1,073 / m:n 1,083 / m:1 758 / 1:n 210; `/genome/` 2,983 over
  30 pages matching `X-Total-Count` 2,983 and agreeing code-for-code with the species file;
  2,983 genomes from 27 upstream sources with 2,162 negative taxon ids; P38398 → HUMAN34016
  (not main, empty `/orthologs/`) → HUMAN34017 with 116 orthologues all `1:1`; the pinned
  `oma-groups.orthoXML.gz` at 301,435,059 bytes, md5 `b015a16e0601454c8f667b0fadf2ada8`.

**The walk is checked at two levels, and the response level is the one that counts.** Most of
`walk()`'s guards fire through an ordinary reply and are asserted that way: a `rel="next"`
pointing back at `?page=1` is answered from the URL it asked for, so nothing earlier can see it
and the repeat guard is the only thing that catches it; a `rel="next"` naming a different
endpoint under `/api` is an ordinary reply too. `Try it` also drives `walk()` directly against a
stubbed `get()`, which exercises the layer on its own terms — but that is *additional* coverage,
not a substitute.

**One guard has layer coverage only, and it is named here rather than counted with the rest.**
The walker's own endpoint check cannot fire through a reply, because `_read()` admits a reply
only when its final URL *equals* the URL requested, and that is strictly stronger than the
"same origin and same path" the walker asks for. That is an implication, not a hope, so `Try it`
checks the implication itself: every final URL equal to its request is also same-origin and
same-path with the endpoint. If that ever stopped holding, a response-level control would
become both possible and necessary, and the check is what would say so.

Claiming a guard is unreachable is a claim about what cannot happen, and this page got that
wrong once: two guards called unreachable were reached with fixture responses on the next pass.
The difference between that claim and this one is that this one is demonstrated.

Checks use explicit tests rather than `assert`, so they also run under `python3 -O`. The whole
block printed `all checks passed (198)` and exited 0 on 2026-12-19 — 174 stubbed and 24 live.

**What was mutation-tested, in both directions.** On 2026-12-19 each of the 119 guards in
`oma.py` written as `if …: raise` was disabled in turn — 119 single-guard mutations — and the
stubbed suite failed on every one. The seven remaining `raise` statements (the two retry
exhaustions, the `NaN` hook, the UTF-8 and taxon-id handlers, the `NotFound` in `get()`, and the
re-raise in the atomic file write) were each removed in turn; six made the suite fail. The one
that did not is the re-raise in the atomic write, which fires only if writing the temporary file
itself throws, and nothing in the suite makes it — so 125 of the module's 126 `raise` statements
are known to be load-bearing, and the one that is not is named here rather than counted as
covered. (An independent review then showed why that one matters: removing it lets the helper
report success with a sidecar pointing at a payload that was never written.) In the other direction, rewriting every docstring in the module left the suite passing,
so the suite is not failing on incidental change.

Defects found this way and fixed before shipping, in the order they were found. The OMA id
pattern was pinned at five digits, and `SALSA120216` — from a genome with more than 99,999
entries — has six, so the helper rejected 2 of p53's 157 orthologues; one example would never
have shown it. The loop that reads each row's `rel_type` shadowed the release string, so every
answer reported its release as `1:1`. `hog_members(ident, "")` fell through to OMA's default
level, a sub-HOG, instead of being refused. The sweep also caught a check that a later refactor
had deleted — the guard on `/orthologs/` returning an object rather than a list went quiet, and
nothing but the sweep noticed.

An independent review of this page then found more, each reproduced here before it was fixed and
each now asserted in both directions: a single `m:1` hit was reported as `one-to-many`, reversing
the direction the table above defines; a reply redirected off `omabrowser.org` had its body
trusted, so another host's empty list became `none`; the pairs walk counted requests rather than
pages and ignored `X-Total-Count`, so a continuation that skipped a page still "succeeded"; a
`species.code` of `MOUSE0` passed validation and then vanished from the `MOUSE` result, yielding
`none`; the alternate-isoform path skipped the placement guard the direct path applied;
whitespace-only identifiers and integer `0`/`1` for `is_main_isoform` were accepted, the latter
because `0 in (True, False)` is true in Python; an error body with a blank or duplicated `detail`
became a `NotFound` about an identifier; and an empty `Link` header passed the unpaged guard on
all four endpoints. A second review then found more, again reproduced before being fixed: `walk()` compared the
final URL's path but not its **query**, so a redirect to a filtered view of the same table
certified one row as complete against the filtered table's own accurate count; a duplicate
`X-Total-Count` header let the reader pick which total to believe; an off-host or BOM-prefixed
JSON 404 still became a `NotFound` about an identifier; a redirect chain that left the origin
and came back was accepted because only the landing was checked; `rel="last"` was checked for
its page number and not for where it pointed; and an isoform reply containing only a different,
correctly placed main entry silently switched the query to that gene. The same review found a
**false alarm I had introduced** — comparing URL strings refused same-origin spellings that are
not wrong, an uppercase hostname and an explicit `:443` — so the comparison is now between
origins and both directions are asserted. The one finding that could not be fixed is the
first-listed below.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > oma.py <<'PYEOF'
"""OMA Browser (omabrowser.org) client: pairwise orthologue calls with their relation type,
HOG membership at a named taxonomic level, OMA groups, whole species-pair tables and the
release species file. Standard library only. OMA's orthology data: CC BY 4.0."""
import hashlib, http.client, json, os, posixpath, re, tempfile, time, urllib.error, urllib.parse, urllib.request

API = "https://omabrowser.org/api"
API_PATH = posixpath.normpath(urllib.parse.urlsplit(API).path)
ZENODO = "https://zenodo.org/api/records"
UA = {"User-Agent": "heurekaskills-oma/1.0 (python urllib)"}
TRIES, TIMEOUT, MAX_JSON, MAX_FILE = 4, 30, 512 * 2**20, 2 * 2**30
REL_TYPES = {"1:1", "1:n", "m:1", "m:n"}          # every value seen in All.May2026
# rel_type reads query:target, so the TARGET side is the second half — and the number of hits
# in one species must agree with it. Measured 2026-12-19 over 1,697 species-groupings from five
# human genes (P04637, P60709, P00338, Q9Y6K9 and BRCA1 via its main isoform): rel_type was
# never mixed within a species, "1:1" and "m:1" always had exactly one hit there (630 and 542
# cases), and "1:n" and "m:n" always had two or more (136 and 389).
VERDICTS = {"1:1": ("one-to-one", 1), "m:1": ("many-to-one", 1),
            "1:n": ("one-to-many", 2), "m:n": ("many-to-many", 2)}
CODE = re.compile(r"[A-Z0-9]{5}")                 # every one of the 2,983 codes in All.May2026
OMAID = re.compile(r"[A-Z0-9]{5}[0-9]{5,}")       # HUMAN31534; SALSA120216 in a big genome
HOGID = re.compile(r"HOG:[A-Z]?[0-9]{7}(\.[0-9a-z]+)*")


def _origin(url):
    """(scheme, host, port) with the host lowercased and the default port filled in. Comparing
    URL strings refuses same-origin variants that are not wrong — an uppercase hostname and an
    explicit :443 on https are the same origin as the plain form — so compare origins."""
    u = urllib.parse.urlsplit(url)
    return (u.scheme.lower(), (u.hostname or "").lower(),
            u.port or {"https": 443, "http": 80}.get(u.scheme.lower()))


def _path(url):
    """A URL's path with dot segments resolved. `/api/../apiary/` is `/apiary`, and a boundary
    test on the unresolved string accepts it as being under /api — so resolve before comparing,
    and do it for every relation rather than only the ones that get fetched. `rel="last"` is
    never fetched and is exactly what the completeness check keys on."""
    return posixpath.normpath(urllib.parse.urlsplit(url).path or "/")


def _under_api(url):
    """True when `url` is this API or something under it, on this origin."""
    up = _path(url)
    return _origin(url) == _origin(API) and (up == API_PATH or up.startswith(API_PATH + "/"))


def _same_url(a, b):
    """Same origin, same path, same query. The query matters: a redirect from a table to a
    FILTERED view of the same path answers a different question, and its (accurate) row count
    would then certify the wrong collection."""
    ua, ub = urllib.parse.urlsplit(a), urllib.parse.urlsplit(b)
    return (_origin(a) == _origin(b) and _path(a) == _path(b)
            and urllib.parse.parse_qs(ua.query, keep_blank_values=True)
            == urllib.parse.parse_qs(ub.query, keep_blank_values=True))


def _same_endpoint(url, endpoint):
    """Same origin and same path, ignoring the query. Used where a URL must name the endpoint
    being walked but may legitimately carry a different ?page=. The comparison is the same one
    _read() and release() use — applying a string test here and an origin test there is how an
    uppercase hostname came to be accepted in two places and refused in the third."""
    return _origin(url) == _origin(endpoint) and _path(url) == _path(endpoint)


class _SameOriginRedirect(urllib.request.HTTPRedirectHandler):
    """Check EVERY hop, not just where the chain lands. A chain that leaves the host and comes
    back ends on the allowed origin while having handed the request to someone else in between,
    so each hop must itself stay on the same https origin as the hop before it."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urllib.parse.urlsplit(newurl).scheme.lower() != "https":
            raise OmaError(f"refusing a redirect from {req.full_url} to {newurl}: not https")
        if _origin(newurl) != _origin(req.full_url):
            raise OmaError(f"refusing a redirect from {req.full_url} to {newurl}: every hop "
                           f"must stay on the same origin")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


_OPENER = urllib.request.build_opener(_SameOriginRedirect)


def _urlopen(req, timeout):
    """One place every request goes through, so the redirect rule cannot apply at some call
    sites and not others. No global opener is installed — importing this module changes nothing
    about urllib for the rest of the program."""
    return _OPENER.open(req, timeout=timeout)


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
    """One request. Returns (body, headers, final_url), checked against Content-Length and the
    cap.

    urllib follows redirects silently, so a check on the URL asked for says nothing about the
    URL answered. The rule here is the strictest one that still works against OMA and Zenodo:
    **the final URL must be the URL that was requested** — same origin, same path, same query.
    Every hop is checked separately by the opener above, so a chain that leaves the origin and
    returns is refused too."""
    with _urlopen(req, TIMEOUT) as r:
        if urllib.parse.urlsplit(r.url).scheme.lower() != "https":
            raise OmaError(f"{req.full_url} ended at {r.url}, which is not https")
        if not _same_url(r.url, req.full_url):
            raise OmaError(f"{req.full_url} was answered from {r.url}")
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
        return body, r.headers, r.url


def _detail(raw, ctype, length, cap):
    """OMA's error bodies are JSON objects with a non-blank 'detail' string. Anything else —
    Cloudflare's challenge page, the server's own HTML 500, a duplicate 'detail' key, a blank
    one, a body that disagrees with its Content-Length — is not an OMA answer, and must not be
    allowed to become a NotFound about an identifier. The success path applies these same
    checks; this is the error path applying them too."""
    if ctype != "application/json":
        return None
    if len(raw) > cap:
        return None
    if raw.startswith(b"\xef\xbb\xbf") or not raw.strip():
        return None
    if length is not None and (not (length.isascii() and length.isdigit())
                               or int(length) != len(raw)):
        return None
    try:
        d = json.loads(raw, object_pairs_hook=_no_dupes, parse_constant=_bad_constant)
    except (ValueError, OmaError):
        return None
    if not isinstance(d, dict) or not isinstance(d.get("detail"), str) or not d["detail"].strip():
        return None
    return d["detail"]


def get(path, params=None, base=API):
    """GET a JSON endpoint. Returns (object, headers, final_url).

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
            raw, h, final = _read(req, MAX_JSON)
            ctype = (h.get("Content-Type") or "").split(";")[0].strip()
            if ctype != "application/json":
                raise OmaError(f"content type {ctype!r}, not application/json, from {url}")
            if not raw.strip() or raw.startswith(b"\xef\xbb\xbf"):
                raise OmaError(f"empty body or BOM from {url}")
            obj = json.loads(raw, object_pairs_hook=_no_dupes, parse_constant=_bad_constant)
            if not isinstance(obj, (dict, list)):
                raise OmaError(f"reply is {type(obj).__name__}, not an object or a list, from {url}")
            return obj, h, final
        except urllib.error.HTTPError as e:
            body = e.read(MAX_JSON + 1)
            # An off-host or off-path error is not OMA's answer about an identifier, so it must
            # never become NotFound. e.url is where the error actually came from.
            same = _same_url(getattr(e, "url", "") or "", url)
            det = _detail(body, (e.headers.get("Content-Type") or "").split(";")[0].strip(),
                          e.headers.get("Content-Length"), MAX_JSON) if same else None
            if e.code == 404 and det:
                if "not unique" in det:
                    raise AmbiguousId(f"OMA refused {url}: {det}") from None
                raise NotFound(f"OMA has no record for {url}: {det}") from None
            where = url if same else f"{url} (answered from {getattr(e, 'url', '?')})"
            last = OmaError(f"HTTP {e.code} from {where}" + (f": {det}" if det else
                            f" with a {len(body)}-byte {(e.headers.get('Content-Type') or '?')} body"))
            if e.code < 500 and e.code != 429:
                raise last from None
        except (OmaError, http.client.HTTPException, OSError, ValueError) as e:
            last = e if isinstance(e, OmaError) else OmaError(f"{type(e).__name__}: {e} from {url}")
        if i + 1 < TRIES:
            time.sleep(2 * (i + 1))
    raise last


def _unpaged(h, what, rows):
    """These endpoints return a whole collection in one reply: /orthologs/, /isoforms/,
    /group/{nr}/ and /hog/.../members/ all sent no Link header and no X-Total-Count on
    2026-12-19, the largest case checked being a 6,341-member HOG at LUCA (3.2 MB).

    Returns what is known about completeness, which is the honest part. A `Link` header of ANY
    value — including empty — means the shape changed and raises: empty is not "no pagination",
    it is a header this helper has never seen and cannot interpret. If OMA ever starts sending
    X-Total-Count here it is used, because a count that can be checked always beats one that
    is ignored."""
    if "Link" in h:
        raise OmaError(f"{what} now sends a Link header ({h['Link']!r}) — it has started "
                       f"paginating and must be followed to the end before its rows are used")
    total = _declared_total(h, what)
    if total is None:
        return (f"unverified: {rows} rows arrived and {what} sends no X-Total-Count, so a reply "
                f"that ended early on a complete record cannot be told from a whole one")
    if total != rows:
        raise OmaError(f"{what}: X-Total-Count is {total} but {rows} rows arrived")
    return f"verified: {rows} rows matched X-Total-Count {total}"


def _str(d, key, where):
    """A string field. Whitespace-only counts as empty — a blank identifier is not an
    identifier, and accepting one lets a blank travel as if it were a name."""
    v = d.get(key)
    if not isinstance(v, str) or not v.strip():
        raise OmaError(f"{where}: {key} is {v!r}, not a non-blank string")
    return v


def _declared_total(h, where):
    """OMA sends X-Total-Count on its paginated endpoints (3,124 for HUMAN/YEAST pairs and
    2,983 for /genome/ on 2026-12-19) and on none of the others. Returns the integer or None."""
    vs = h.get_all("X-Total-Count")
    if not vs:
        return None
    # A reply carrying the header twice lets the reader pick which total to believe, and a
    # parser that takes the first would certify a short collection against the smaller one.
    if len(vs) > 1:
        raise OmaError(f"{where}: X-Total-Count sent {len(vs)} times ({vs}); which total the "
                       f"collection is checked against must not be a parser's choice")
    v = vs[0]
    if not (v.isascii() and v.isdigit()):
        raise OmaError(f"{where}: X-Total-Count is {v!r}, not a count")
    return int(v)


def _int(d, key, where):
    v = d.get(key)
    if type(v) is not int:
        raise OmaError(f"{where}: {key} is {v!r}, not an integer")
    return v


def release():
    """The release string and API version, from the live service. Record the release with every
    answer: orthology calls change between releases."""
    d, _, _f = get("/version/")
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
    if not isinstance(code, str) or not CODE.fullmatch(code):
        raise ValueError(f"an OMA species code is five uppercase letters or digits, got {code!r}")
    d, _, _f = get(f"/genome/{code}/")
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
    # The code is what every per-species filter keys on, so a malformed one does not merely
    # look odd — it silently removes the entry from its own species' results and the answer
    # becomes "no orthologue there". Hold it to the same five characters as /genome/{code}/.
    if not CODE.fullmatch(code):
        raise OmaError(f"{where}: species code {code!r} is not five uppercase characters, so "
                       f"this entry would not match any genome it is filtered against")
    if omaid[:len(code)] != code or not omaid[len(code):].isdigit():
        raise OmaError(f"{where}: omaid {omaid} is not its species code {code} followed by "
                       f"digits only")
    out = {"entry_nr": _int(e, "entry_nr", where), "omaid": omaid,
           "canonicalid": _str(e, "canonicalid", where), "code": code,
           "species": _str(sp, "species", f"{where} species"),
           "length": _int(e, "sequence_length", where),
           "is_main_isoform": e.get("is_main_isoform"),
           "oma_group": _int(e, "oma_group", where), "oma_hog_id": e.get("oma_hog_id")}
    if type(out["is_main_isoform"]) is not bool:
        raise OmaError(f"{where}: is_main_isoform is {out['is_main_isoform']!r}, not a boolean "
                       f"(0 and 1 compare equal to False and True, so a membership test would "
                       f"have accepted them)")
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
    d, _, _f = get(f"/protein/{urllib.parse.quote(ident, safe='')}/")
    return _entry(d, f"protein {ident}", full=full)


ISO_JOIN = "; and the isoform set it was resolved through was "


def basis(completeness):
    """A short label for a `completeness` string, composing EVERY basis it carries.

    A result can rest on two independent collections — the one it asked for, and the isoform
    set the query was resolved through — and either can be unverifiable. Reporting only the
    first is how a row came to read "verified" while the isoform set behind it was not, which
    is the reassuring half of two uncertainties. If either is unverified the label says so and
    names which, so a one-line display cannot lose the caveat."""
    if not isinstance(completeness, str) or not completeness.strip():
        raise OmaError(f"completeness is {completeness!r}")
    parts = completeness.split(ISO_JOIN)
    if len(parts) > 2:
        raise OmaError("completeness carries the isoform join more than once")
    names = ("the collection", "the isoform set")
    bad = []
    for name, part in zip(names, parts):
        head = part.split(":")[0].strip()
        if head not in ("verified", "unverified"):
            raise OmaError(f"completeness basis {head!r} is neither verified nor unverified")
        if head == "unverified":
            bad.append(name)
    if not bad:
        return "verified"
    if len(bad) == len(parts) > 1:
        return "unverified (both the collection and the isoform set)"
    return f"unverified ({bad[0]})"


def _with_isoform_basis(completeness, e):
    """If the query had to be resolved through /isoforms/, that reply's completeness is part of
    this answer's basis too: "which entry is the main isoform" was read off a collection OMA
    does not let a client verify either. Every call that resolves a query this way carries it —
    one of them dropping it is how a caveat goes missing from exactly one view."""
    if not e.get("isoform_completeness"):
        return completeness
    return f"{completeness}{ISO_JOIN}{e['isoform_completeness']}"


def _placed(e, how):
    """An entry OMA has actually put somewhere. An entry in no group AND no HOG answers every
    orthology question with an empty collection, so returning one would manufacture absence.
    Both isoform paths go through this: the directly-resolved one and the one that hops through
    /isoforms/, which previously checked only the genome."""
    if not e["oma_group"] and not e["oma_hog_id"]:
        raise OmaError(f"{e['omaid']} ({how}) sits in no OMA group and no HOG, so OMA's "
                       f"orthology answers for it are empty for a reason that is not biology")
    return e


def main_isoform(ident):
    """The entry OMA placed in a group and a HOG. A non-main isoform carries oma_group 0, an
    empty oma_hog_id, and an EMPTY ORTHOLOGUE LIST under HTTP 200 — so resolve to the main
    isoform before asking anything about orthology. UniProt's own primary accession can be the
    non-main entry: P38398 (human BRCA1) is HUMAN34016, whose /orthologs/ is empty, while the
    main isoform HUMAN34017 has 116."""
    e = protein(ident, full=False)
    if e["is_main_isoform"]:
        return _placed(e, "resolved directly")
    d, h, _f = get(f"/protein/{e['entry_nr']}/isoforms/")
    iso_completeness = _unpaged(h, f"/protein/{e['entry_nr']}/isoforms/",
                                len(d) if isinstance(d, list) else 0)
    if not isinstance(d, list) or not d:
        raise OmaError(f"{e['omaid']} is not the main isoform and /isoforms/ returned "
                       f"{type(d).__name__} of {len(d) if isinstance(d, list) else '?'}")
    isoforms = [_entry(x, f"isoform of {e['omaid']}") for x in d]
    # The reply has to be about the gene that was asked about. A well-formed, correctly placed
    # main entry for a DIFFERENT gene in the same genome would otherwise silently become the
    # query — the same shape of defect as certifying a filtered table with its own row count.
    if not any(x["entry_nr"] == e["entry_nr"] for x in isoforms):
        raise OmaError(f"/protein/{e['entry_nr']}/isoforms/ does not list {e['omaid']} itself, "
                       f"so it is not the isoform set of the entry that was asked about")
    mains = [x for x in isoforms if x["is_main_isoform"]]
    if len(mains) != 1:
        raise OmaError(f"{e['omaid']}: {len(mains)} main isoforms among {len(d)} isoforms")
    if mains[0]["code"] != e["code"]:
        raise OmaError(f"{e['omaid']}: its main isoform {mains[0]['omaid']} is in another genome")
    out = _placed(mains[0], f"reached from {e['omaid']} through /isoforms/")
    # Carry the isoform reply's own completeness: if that list was short, the "one main isoform"
    # conclusion rests on a collection nothing could verify.
    return {**out, "isoform_completeness": iso_completeness}


def orthologs(ident):
    """Every pairwise orthologue OMA infers for one entry, with its relation type.

    Returns (release, query_entry, rows, completeness). `rel_type` reads query:target — "1:1",
    "1:n", "m:1" or "m:n". This endpoint does NOT paginate and ignores per_page; the whole list
    comes back in one reply, so a Link header on it would mean the shape has changed.

    `completeness` says what is known about the reply being whole. OMA sends no row count here,
    so it reads "unverified": a reply cut short between two records is valid JSON of the right
    shape with a matching Content-Length, and no check on this side can see it. That matters
    because a missing row for one species reads as "no orthologue in that species"."""
    rel = release()["release"]
    e = main_isoform(ident)
    d, h, _f = get(f"/protein/{e['entry_nr']}/orthologs/")
    if not isinstance(d, list):
        raise OmaError(f"orthologs reply is {type(d).__name__}, not a list")
    completeness = _with_isoform_basis(
        _unpaged(h, f"/protein/{e['entry_nr']}/orthologs/", len(d)), e)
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
    return rel, e, out, completeness


def ortholog_in(answer, code):
    """Is there an orthologue in genome `code`, and is it one-to-one?

    `answer` is the tuple orthologs() returned, so several species cost one fetch. Returns a
    verdict from a closed set — "one-to-one", "one-to-many" or "none" — plus the matching
    entries and the release. "none" is a claim about biology, so it is returned only after the
    species code has been confirmed to be a genome in this release, and orthologs() has already
    refused to hand back an empty list for an entry that is not a main isoform in a group or a
    HOG. Every other outcome raises."""
    if not (isinstance(answer, tuple) and len(answer) == 4 and isinstance(answer[0], str)
            and isinstance(answer[1], dict) and isinstance(answer[2], list)
            and isinstance(answer[3], str)):
        raise ValueError("pass the tuple orthologs() returned, not a bare list of orthologues")
    rel, e, orth, completeness = answer
    g = genome(code)                                   # a wrong code is NotFound, never "none"
    if e["code"] == code:
        raise ValueError(f"{e['omaid']} is itself in {code}; orthologues are between species")
    hits = sorted((x for x in orth if x["code"] == code), key=lambda x: -x["score"])
    if not hits:
        verdict = "none"
    else:
        kinds = {x["rel_type"] for x in hits}
        if len(kinds) != 1:
            raise OmaError(f"{e['omaid']}: its {len(hits)} orthologues in {code} carry "
                           f"{sorted(kinds)} — one species cannot hold two relation types")
        verdict, least = VERDICTS[kinds.pop()]
        # The verdict is read off rel_type's TARGET half, not off the hit count, so "m:1" is
        # many-to-one and never one-to-many. The count then has to agree with the type: a lone
        # "1:n" hit claims several target genes and shows one, which is a contradiction, not an
        # answer worth returning.
        if (len(hits) < least) or (least == 1 and len(hits) != 1):
            raise OmaError(f"{e['omaid']}: {len(hits)} orthologue(s) in {code} typed "
                           f"{hits[0]['rel_type']}, which implies "
                           f"{'exactly one' if least == 1 else 'two or more'} on the target "
                           f"side — the relation type and the count disagree")
    return {"release": rel, "query": e, "target": g, "verdict": verdict, "orthologs": hits,
            "completeness": completeness}


def oma_group(ident):
    """The OMA group containing `ident`: a QUASI-clique in the orthology graph, with AT MOST ONE
    ENTRY PER SPECIES. OMA's primer is explicit that the strict all-pairs version is too
    stringent and that a tolerance parameter admits subgraphs missing a few edges, so the
    one-per-species rule is exact and the all-pairs rule is approximate — this checks the first
    and does not claim the second. Not a HOG: a group's members can sit in many different HOGs."""
    e = main_isoform(ident)
    if not e["oma_group"]:
        raise OmaError(f"{e['omaid']} is in no OMA group (oma_group 0)")
    d, h, _f = get(f"/group/{e['oma_group']}/")
    if not isinstance(d, dict):
        raise OmaError("group reply is not an object")
    nr = _int(d, "group_nr", "group")
    if nr != e["oma_group"]:
        raise OmaError(f"asked for group {e['oma_group']}, reply is group {nr}")
    members = d.get("members")
    if not isinstance(members, list) or not members:
        raise OmaError(f"group {nr}: members is {str(members)[:60]}")
    completeness = _unpaged(h, f"/group/{nr}/", len(members))
    out = [_entry(x, f"group {nr} member") for x in members]
    codes = [x["code"] for x in out]
    if len(set(codes)) != len(codes):
        raise OmaError(f"group {nr} has two entries from one species — an OMA group holds at "
                       f"most one per species, which is the part of the definition that is "
                       f"exact rather than tolerance-bounded")
    if not any(x["entry_nr"] == e["entry_nr"] for x in out):
        raise OmaError(f"group {nr} does not list {e['omaid']}, which named it")
    if any(x["oma_group"] != nr for x in out):
        raise OmaError(f"group {nr} lists a member whose own oma_group differs")
    return {"group_nr": nr, "description": d.get("description"), "fingerprint": d.get("fingerprint"),
            "members": out, "hogs": sorted({x["oma_hog_id"] for x in out if x["oma_hog_id"]}),
            "completeness": _with_isoform_basis(completeness, e)}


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
    d, h, _f = get(f"/hog/{urllib.parse.quote(e['oma_hog_id'], safe='')}/members/", p)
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
    completeness = _unpaged(h, f"/hog/{hog_id}/members/", len(members))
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
            "species": sorted({x["code"] for x in out}),
            "completeness": _with_isoform_basis(completeness, e)}


_LINK = re.compile(r'<([^>]+)>;\s*rel="([a-z]+)"')


def _links(h, where):
    """The Link header as {rel: url}. A header that is present but yields no rel at all — an
    empty field included — is a shape this helper has not seen and cannot act on."""
    if "Link" not in h:
        return {}
    out = {rel: url for url, rel in _LINK.findall(h["Link"])}
    if not out:
        raise OmaError(f"{where}: Link header {h['Link']!r} carries no rel= this helper knows")
    # rel="last" is completeness evidence, so where it points matters as much as which page it
    # names: another host's ?page=1 would otherwise satisfy the end-of-walk check.
    for rel, u in out.items():
        if not _under_api(u):
            raise OmaError(f"{where}: rel=\"{rel}\" points at {u} (path {_path(u)}), which is "
                           f"not this API — a prefix is not a path boundary, and dot segments "
                           f"are resolved first because /api/../apiary/ is /apiary")
    return out


def _page_of(url, where):
    """The `page` number a pagination URL asks for. Page 1 is the unnumbered first request."""
    q = urllib.parse.parse_qs(urllib.parse.urlsplit(url).query).get("page")
    if q is None:
        return 1
    if len(q) != 1 or not (q[0].isascii() and q[0].isdigit()) or int(q[0]) < 1:
        raise OmaError(f"{where}: page parameter {q!r} is not a page number")
    return int(q[0])


def walk(path, where, cap=100_000):
    """Follow a paginated endpoint to the end and return (rows, pages_seen, completeness).

    Counting requests is not counting pages: a continuation that jumps from page 1 to page 3,
    or a walk that ends on an empty page, both make the right NUMBER of requests and still drop
    rows. So this records WHICH page each reply answered and requires the sequence to be exactly
    1..n with no gap and no repeat, refuses an empty page anywhere, and — where OMA sends
    X-Total-Count, which it does on /pairs/ and /genome/ — requires the rows to match it.
    Without that header a walk can only be called well-formed, not verified complete."""
    rows, seen, params, total, last_page = [], [], None, None, None
    url = API + path
    while True:
        d, h, final = get(path, params)
        # The page number comes from the url the server ANSWERED, not the one asked for: a
        # continuation that skips a page and a server that answers a different page are two
        # different faults and both drop rows.
        if not _same_endpoint(final, API + path):
            raise OmaError(f"{where}: a request for page {_page_of(url, where)} was answered "
                           f"from {final}")
        page = _page_of(final, where)
        if not seen and page != 1:
            raise OmaError(f"{where}: the first reply answered page {page}, not page 1, so "
                           f"every row before it is missing")
        if page in seen:
            raise OmaError(f"{where}: page {page} answered twice during one walk")
        if seen and page != seen[-1] + 1:
            raise OmaError(f"{where}: the walk went from page {seen[-1]} to page {page}; a "
                           f"continuation that skips a page drops every row on it")
        seen.append(page)
        if not isinstance(d, list):
            raise OmaError(f"{where} page {page} is {type(d).__name__}, not a list")
        if not d:
            raise OmaError(f"{where}: page {page} of {len(seen)} is empty; OMA pointed a "
                           f"continuation or a rel=\"last\" at a page with no rows")
        rows += d
        if len(rows) > cap:
            raise OmaError(f"{where}: over {cap} rows; raise cap deliberately")
        n = _declared_total(h, where)
        if n is not None:
            if total is not None and n != total:
                raise OmaError(f"{where}: X-Total-Count moved from {total} to {n} mid-walk")
            total = n
        link = _links(h, where)
        for rel in ("next", "last"):
            if rel in link and _page_of(link[rel], where) < page:
                raise OmaError(f"{where}: rel=\"{rel}\" on page {page} points backwards")
        if "last" in link:
            n_last = _page_of(link["last"], where)
            if last_page is not None and n_last != last_page:
                raise OmaError(f"{where}: rel=\"last\" moved from page {last_page} to {n_last} "
                               f"mid-walk")
            last_page = n_last
        nxt = link.get("next")
        if not nxt:
            break
        if not _same_endpoint(nxt, API + path):
            raise OmaError(f"{where}: rel=\"next\" points outside {path}: {nxt}")
        url = nxt
        params = dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(nxt).query)) or None
    # OMA drops rel="last" from the final page (it sends rel="first" and rel="prev" there), so
    # the figure comes from an earlier page and the walk must have reached exactly it.
    if last_page is not None and seen[-1] != last_page:
        raise OmaError(f"{where}: the walk ended on page {seen[-1]} but rel=\"last\" said "
                       f"page {last_page}")
    if total is None:
        return rows, seen, (f"unverified: {len(rows)} rows over pages 1-{seen[-1]} and {where} "
                            f"sends no X-Total-Count")
    if total != len(rows):
        raise OmaError(f"{where}: X-Total-Count is {total} but the walk collected {len(rows)} "
                       f"rows over pages 1-{seen[-1]}")
    return rows, seen, f"verified: {len(rows)} rows over pages 1-{seen[-1]} matched X-Total-Count {total}"


def genomes():
    """Every genome in the release, walked to the end. Cross-checks the species file: on
    2026-12-19 both gave 2,983, with the same set of codes."""
    rows, pages, completeness = walk("/genome/", "/genome/", cap=20_000)
    out = {}
    for x in rows:
        if not isinstance(x, dict):
            raise OmaError(f"/genome/: row is {type(x).__name__}, not an object")
        code = _str(x, "code", "/genome/ row")
        if not CODE.fullmatch(code):
            raise OmaError(f"/genome/: code {code!r} is not five uppercase characters")
        if code in out:
            raise OmaError(f"/genome/ lists {code} twice")
        out[code] = {"species": _str(x, "species", f"/genome/ {code}"),
                     "taxon_id": _int(x, "taxon_id", f"/genome/ {code}")}
    return {"genomes": out, "pages": len(pages), "completeness": completeness}


def pairs(code1, code2, cap=100_000):
    """Every orthologous pair between two genomes, walked to the end.

    This endpoint paginates at 100 rows, announces rel="next" and rel="last", and sends
    X-Total-Count (3,124 for HUMAN/YEAST on 2026-12-19). An unfollowed first page is 100 rows
    of however many there are and reads exactly like a complete answer."""
    if code1 == code2:
        raise ValueError("a species pair needs two different genomes")
    g1, g2 = genome(code1), genome(code2)
    where = f"/pairs/{code1}/{code2}/"
    raw, pages, completeness = walk(where, where, cap=cap)
    rows, seen = [], set()
    for x in raw:
        if not isinstance(x, dict):
            raise OmaError(f"{where}: row is {type(x).__name__}, not an object")
        a = _entry(x.get("entry_1") or {}, "pair entry_1")
        b = _entry(x.get("entry_2") or {}, "pair entry_2")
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
    return {"genomes": (g1, g2), "pages": len(pages), "pairs": rows,
            "completeness": completeness}


# ---- the release files -------------------------------------------------------------------
# omabrowser.org/<release>/<file> is a 302 to one Zenodo version record. The release string the
# API reports ("All.May2026") is NOT a pin: three Zenodo versions share it. Pin the record id.

SPECIES_RECORD = "23757651"            # Zenodo version All.May2026.2, DOI 10.5281/zenodo.23757651


def zenodo_manifest(record):
    """One Zenodo version record's file list, fetched once: {name: {"size", "md5"}} plus the
    record's version and licence. Asking for two names through two fetches cannot prove
    anything about either, because the two answers may describe different records — so take the
    manifest once and ask it both questions."""
    d, _, _f = get(f"/{record}", base=ZENODO)
    if not isinstance(d, dict):
        raise OmaError("Zenodo record reply is not an object")
    files = d.get("files")
    if not isinstance(files, list) or not files:
        raise OmaError(f"Zenodo record {record} lists no files")
    meta = d.get("metadata") or {}
    rid = d.get("id")
    if str(rid) != str(record):
        raise OmaError(f"asked Zenodo for record {record}, reply is record {rid!r}")
    out = {}
    for f in files:
        if not isinstance(f, dict):
            raise OmaError(f"Zenodo record {record}: file entry is {type(f).__name__}")
        name = _str(f, "key", f"{record} file")
        if name in out:
            raise OmaError(f"Zenodo record {record} lists {name!r} twice")
        size = _int(f, "size", f"{record}/{name}")
        chk = _str(f, "checksum", f"{record}/{name}")
        if size < 1:
            raise OmaError(f"{record}/{name}: size is {size}")
        if not chk.startswith("md5:") or not re.fullmatch(r"[0-9a-f]{32}", chk[4:]):
            raise OmaError(f"{record}/{name}: checksum {chk!r} is not an md5")
        out[name] = {"size": size, "md5": chk[4:]}
    return {"record": str(record), "version": meta.get("version"),
            "license": ((meta.get("license") or {}).get("id")), "files": out}


def zenodo_file(name, manifest):
    """One file's size and md5 from a manifest already in hand. Raises NotFound naming the
    record, its version and how many files it does hold, so a renamed or withdrawn pinned
    object fails loudly instead of being retried into silence."""
    if name not in manifest["files"]:
        raise NotFound(f"Zenodo record {manifest['record']} ({manifest['version']}) carries no "
                       f"file named {name!r}, of {len(manifest['files'])}: "
                       f"{sorted(manifest['files'])[:6]}…")
    return {"record": manifest["record"], "version": manifest["version"],
            "license": manifest["license"], "name": name, **manifest["files"][name]}


def species_file(dest=".", record=SPECIES_RECORD):
    """Download oma-species.txt for the pinned release, check it against Zenodo's own manifest,
    write it with a sidecar, and return {code: row}. The Source column names the upstream the
    sequences for each genome came from — the third parties OMA's licence note points at."""
    meta = zenodo_file("oma-species.txt", zenodo_manifest(record))
    if meta["license"] != "cc-by-4.0":
        raise OmaError(f"Zenodo record {record} is licensed {meta['license']!r}, not cc-by-4.0")
    url = f"https://zenodo.org/records/{record}/files/oma-species.txt?download=1"
    last = None
    for i in range(TRIES):
        try:
            raw, h, _f = _read(urllib.request.Request(url, headers=UA), MAX_FILE)
            if len(raw) != meta["size"]:
                raise OmaError(f"wrong size: {len(raw)} bytes, the manifest says {meta['size']}")
            got = hashlib.md5(raw).hexdigest()
            if got != meta["md5"]:
                raise OmaError(f"wrong md5: {got}, the manifest says {meta['md5']}")
            break
        except urllib.error.HTTPError as e:
            came_from = getattr(e, "url", "") or ""
            last = OmaError(f"HTTP {e.code} for {url}" if _same_url(came_from, url)
                            else f"HTTP {e.code} for {url}, answered from {came_from}")
            # A 404 from a different Zenodo path or query is not this file being withdrawn from
            # this record. Only the url that was asked for can report that.
            if e.code == 404 and _same_url(came_from, url):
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
        if not CODE.fullmatch(row["OMA_Code"]):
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
_PENDING_URL = "https://omabrowser.org/api/stub/"
TRIES_ = 4          # mirrors oma.TRIES; a literal here would drift silently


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
    """A stubbed reply. `url` is the FINAL url urllib reports after redirects. Left unset it
    becomes the url that was requested — i.e. no redirect, the ordinary case — so a test only
    has to name it when it is standing in for a redirect."""
    def __init__(self, body, ctype="application/json", status=200, length=True, extra=None,
                 url=None):
        self.body = body if isinstance(body, bytes) else json.dumps(body).encode()
        self.status = status
        self.url = url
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


class Err:
    """A queued HTTP error. `url` is where the error CAME FROM; left unset it becomes the url
    that was requested, because an error from somewhere else is a different finding and a
    fixture with a fixed url would exercise the off-host branch by accident."""
    def __init__(self, code, body=b'{"detail": "boom"}', ctype="application/json", url=None,
                 length=None):
        self.code, self.body, self.ctype, self.url, self.length = code, body, ctype, url, length

    def raise_for(self, requested):
        h = email.message.Message()
        h["Content-Type"] = self.ctype
        if self.length is not None:
            h["Content-Length"] = str(self.length)
        raise urllib.error.HTTPError(self.url or requested, self.code, "x", h,
                                     io.BytesIO(self.body))


def err(*a, **kw):
    return Err(*a, **kw)


class Net:
    """Serves queued replies; each item is a Resp or an exception. Records the URLs asked for."""
    def __init__(self, *items):
        self.items, self.urls = list(items), []

    def __call__(self, req, timeout=None):
        self.urls.append(req.full_url)
        if not self.items:
            raise AssertionError(f"unexpected request {req.full_url}")
        x = self.items.pop(0)
        if isinstance(x, Err):
            x.raise_for(req.full_url)
        if isinstance(x, BaseException):
            raise x
        x._f = io.BytesIO(x.body)        # a reply reused in a list is served whole each time
        if x.url is None:
            x.url = req.full_url         # no redirect unless the fixture names one
        return x


def use(*items):
    net = Net(*items)
    oma._urlopen = net          # every request in the helper goes through this one function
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


def answer_for(*rows, release="All.Test2026", query=None, completeness="unverified: fixture"):
    """The tuple orthologs() returns, built through the helper's own record checker."""
    return (release, parsed(query or entry()), [parsed(r) for r in rows], completeness)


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


def zen(name="oma-species.txt", body=ZEN_FILE, lic="cc-by-4.0", version="All.Test2026.2",
        record="23757651"):
    return {"id": int(record), "metadata": {"license": {"id": lic}, "version": version},
            "files": [{"key": name, "size": len(body),
                       "checksum": "md5:" + hashlib.md5(body).hexdigest()}]}


# ---- stubbed checks -------------------------------------------------------------------------
def stubs():
    sleep, real = oma.time.sleep, oma._urlopen
    oma.time.sleep = lambda s: None
    try:
        _transport()
        _absence()
        _shapes()
        _pagination()
        _files()
    finally:
        oma.time.sleep, oma._urlopen = sleep, real   # the live part gets the real transport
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
    V = "https://omabrowser.org/api/version/"
    for bad, why in ((("https://elsewhere.example/api/version/"), "another host"),
                     ("https://omabrowser.org/oma/home/", "another path on the right host"),
                     ("https://omabrowser.org/api/version/?filtered=1", "a query that was not asked for"),
                     ("https://omabrowser.org:8443/api/version/", "a different port")):
        use(*[Resp(VER, url=bad)] * TRIES_)
        raises(oma.OmaError, oma.release, text="was answered from")
    ok("a reply whose FINAL url is not the url that was requested is refused — another host, "
       "another path, an unrequested query or a different port. The query matters most: a "
       "redirect to a FILTERED view of the same path answers a different question, and its own "
       "accurate row count would then certify the wrong collection")
    use(*[Resp(VER, url="http://omabrowser.org/api/version/")] * TRIES_)
    raises(oma.OmaError, oma.release, text="which is not https")
    ok("a reply downgraded to http is refused even on the right host and path")
    # EVERY hop, not just where the chain lands. A chain that leaves the origin and comes back
    # ends on the allowed one while having handed the request to someone else in between, and
    # the final-url rule alone cannot see that. The handler is exercised directly because the
    # stubbed transport above replaces the whole opener.
    hop = oma._SameOriginRedirect()
    hop.parent = None
    for frm, to, why in (
            (V, "https://elsewhere.example/hop/", "a hop to another host"),
            (V, "http://omabrowser.org/api/version/", "a hop through http"),
            ("https://elsewhere.example/hop/", V, "a hop back from another host"),
            (V, "https://omabrowser.org:8443/api/version/", "a hop to another port")):
        try:
            hop.redirect_request(urllib.request.Request(frm), io.BytesIO(b""), 302, "m",
                                 email.message.Message(), to)
        except oma.OmaError as e:
            want = "not https" if to.startswith("http://") else "every hop"
            need(want in str(e), f"{why}: expected {want!r}, got {e}")
        else:
            raise AssertionError(f"{why} was allowed: {frm} -> {to}")
    r = hop.redirect_request(urllib.request.Request(V), io.BytesIO(b""), 301, "m",
                             email.message.Message(), "https://OMABROWSER.ORG:443/api/version/")
    need(r is not None, "a same-origin hop must still be followed")
    ok("every redirect hop is checked on its own, so a chain that leaves the origin and returns "
       "is refused at the hop that leaves — while a same-origin hop spelled differently is "
       "still followed")
    # And the symmetric error: same-origin spellings that are NOT wrong must be accepted.
    for good, why in (("https://omabrowser.org/api/version/", "the plain form"),
                      ("https://OMABROWSER.ORG/api/version/", "an uppercase hostname"),
                      ("https://omabrowser.org:443/api/version/", "an explicit default port")):
        use(Resp(VER, url=good))
        need(oma.release()["release"] == "All.Test2026", f"{why} was refused: {good}")
    ok("same-origin spellings are accepted — hostnames are case-insensitive and :443 is the "
       "default for https, so the comparison is between origins, not between strings")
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
    for body, why in ((b'{"detail": "   "}', "a blank detail"),
                      (b'{"detail": "a", "detail": "b"}', "duplicate detail keys"),
                      (b'{"detail": 7}', "a non-string detail"),
                      (b'{"other": "x"}', "no detail at all"),
                      (b'[{"detail": "x"}]', "a list rather than an object")):
        use(err(404, body))
        e = raises(oma.OmaError, oma.protein, "ZZZZZ", text="HTTP 404")
        need(type(e) is oma.OmaError, f"{why} became {type(e).__name__}")
    ok("an error body with a blank, duplicated, non-string or absent detail is OmaError, not "
       "NotFound — the error path applies the same checks as the success path")
    use(err(404, b'{"detail": "requested id \'ZZZZZ\' is unknown"}',
            url="https://elsewhere.example/api/protein/ZZZZZ/"))
    e = raises(oma.OmaError, oma.protein, "ZZZZZ", text="answered from https://elsewhere.example")
    need(type(e) is oma.OmaError, f"an off-host 404 became {type(e).__name__}")
    ok("an off-host JSON 404 is OmaError, not NotFound — an error from a host you never meant "
       "to talk to is not a fact about OMA's identifiers")
    use(err(404, b"\xef\xbb\xbf" + b'{"detail": "requested id \'ZZZZZ\' is unknown"}'))
    e = raises(oma.OmaError, oma.protein, "ZZZZZ", text="HTTP 404")
    need(type(e) is oma.OmaError, f"a BOM-prefixed 404 became {type(e).__name__}")
    ok("a BOM-prefixed JSON 404 is OmaError, not NotFound — the success path rejects a BOM and "
       "the error path now applies the same rule")
    cap = oma.MAX_JSON
    try:
        oma.MAX_JSON = 24
        use(err(404, b'{"detail": "is unknown"}' + b" " * 40))
        e = raises(oma.OmaError, oma.protein, "ZZZZZ", text="HTTP 404")
        need(type(e) is oma.OmaError, f"an over-cap 404 became {type(e).__name__}")
        ok("a lengthless error body longer than the cap is OmaError, not NotFound — the error "
           "path reads one byte past the cap so it can tell that there was more")
    finally:
        oma.MAX_JSON = cap
    h404 = email.message.Message()
    h404["Content-Type"] = "application/json"
    h404["Content-Length"] = "999"
    use(urllib.error.HTTPError("u", 404, "x", h404, io.BytesIO(b'{"detail": "is unknown"}')))
    e = raises(oma.OmaError, oma.protein, "ZZZZZ", text="HTTP 404")
    need(type(e) is oma.OmaError, f"a short error body became {type(e).__name__}")
    ok("an error body shorter than its Content-Length is OmaError, not NotFound")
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
    got, _, _u = oma.get("/genome/?page=2")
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
    raises(oma.OmaError, oma.ortholog_in, bad, "DANRE", text="cannot hold two relation types")
    ok("two orthologues of one species carrying different relation types is a contradiction")

    # The verdict is read off rel_type's TARGET half. Getting this backwards reverses every
    # duplication claim made from it, so each of the four types is checked in both directions.
    for kind, verdict, n in (("1:1", "one-to-one", 1), ("m:1", "many-to-one", 1),
                             ("1:n", "one-to-many", 2), ("m:n", "many-to-many", 2)):
        rows = [orth(omaid=f"MOUSE0000{i}", nr=i, canon=f"m{i}", rel=kind) for i in range(1, n + 1)]
        use(Resp(GEN))
        r = oma.ortholog_in(answer_for(*rows), "MOUSE")
        need(r["verdict"] == verdict, f"{kind} with {n} hit(s) gave {r['verdict']!r}, want {verdict!r}")
        need(len(r["orthologs"]) == n, f"{kind}: {len(r['orthologs'])} hits")
    ok("each relation type maps to its own verdict — 1:1 one-to-one, m:1 MANY-TO-ONE, "
       "1:n one-to-many, m:n many-to-many; m:1 names one target gene and must never read as "
       "one-to-many")
    for kind, n, why in (("1:1", 2, "exactly one"), ("m:1", 2, "exactly one"),
                         ("1:n", 1, "two or more"), ("m:n", 1, "two or more")):
        rows = [orth(omaid=f"MOUSE0000{i}", nr=i, canon=f"m{i}", rel=kind) for i in range(1, n + 1)]
        use(Resp(GEN))
        raises(oma.OmaError, oma.ortholog_in, answer_for(*rows), "MOUSE", text=why)
    ok("a hit count that contradicts its relation type raises in both directions — one 1:n or "
       "m:n hit, and two 1:1 or m:1 hits, are each refused rather than answered")
    for verdict_rows, want in ((( orth(),), "one-to-one"), ((), "none")):
        use(Resp(GEN))
        r = oma.ortholog_in(answer_for(*verdict_rows), "MOUSE")
        need(r["verdict"] == want, f"{want}")
        need(r["completeness"].startswith("unverified"),
             f"the {want!r} verdict lost its completeness basis: {r['completeness']!r}")
    ok("EVERY verdict carries the completeness basis of the reply it came from, 'none' "
       "included — that is the one where it matters, because 'none' is the biological claim")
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
    use(Resp(VER), Resp(iso), Resp([entry(omaid="HUMAN31536", nr=24438218, main=False, group=0, hog="", seq=False), entry(omaid="HUMAN31533", nr=24438215, main=False,
                                   group=0, hog="", seq=False), entry(seq=False)]), Resp([orth()]))
    rel_, q, rows, comp_ = oma.orthologs("ENSP00000269305")
    need(q["omaid"] == "HUMAN31534" and len(rows) == 1,
         f"resolved to {q['omaid']} with {len(rows)} orthologs")
    ok("a non-main isoform is resolved to the main isoform before orthologues are read")
    use(Resp(VER), Resp(iso), Resp([entry(omaid="HUMAN31536", nr=24438218, main=False, group=0, hog="", seq=False)]))
    raises(oma.OmaError, oma.orthologs, "ENSP00000269305", text="0 main isoforms")
    ok("an isoform set with no main isoform raises instead of answering empty")
    use(Resp(VER), Resp(iso), Resp([entry(omaid="HUMAN31536", nr=24438218, main=False, group=0, hog="", seq=False), entry(seq=False),
                                   entry(nr=99, omaid="HUMAN99999", seq=False)]))
    raises(oma.OmaError, oma.orthologs, "ENSP00000269305", text="2 main isoforms")
    ok("two main isoforms raise")
    use(Resp(VER), Resp(iso), Resp([]))
    raises(oma.OmaError, oma.orthologs, "ENSP00000269305", text="/isoforms/ returned")
    ok("an empty isoform list raises")
    use(Resp(VER), Resp(iso), Resp([entry(omaid="HUMAN31536", nr=24438218, main=False, group=0, hog="", seq=False), orth()]))
    raises(oma.OmaError, oma.orthologs, "ENSP00000269305", text="is in another genome")
    ok("an isoform set whose main entry sits in another genome raises")
    ok("an isoform set whose main entry sits in another genome raises")
    use(Resp(VER), Resp(entry(group=0, hog="")))
    raises(oma.OmaError, oma.orthologs, "P04637", text="resolved directly) sits in no OMA group")
    ok("a directly-resolved main isoform in neither a group nor a HOG raises rather than "
       "answering empty")
    # The same guard on the OTHER path: an isoform set whose main entry is in the right genome
    # but sits nowhere. That path used to check only the genome.
    iso3 = entry(omaid="HUMAN31536", nr=24438218, main=False, group=0, hog="")
    stray = entry(omaid="HUMAN99999", nr=99999, main=True, group=0, hog="", seq=False)
    use(Resp(VER), Resp(iso3), Resp([entry(omaid="HUMAN31536", nr=24438218, main=False, group=0, hog="", seq=False), stray]))
    raises(oma.OmaError, oma.orthologs, "ENSP00000269305",
           text="through /isoforms/) sits in no OMA group")
    use(Resp(VER), Resp(iso3), Resp([entry(omaid="HUMAN99999", nr=99999, main=True, group=77,
                                          hog="HOG:F0000001", seq=False)]))
    raises(oma.OmaError, oma.orthologs, "ENSP00000269305", text="does not list HUMAN31536 itself")
    ok("an isoform reply containing only a DIFFERENT well-formed, correctly placed main entry "
       "raises instead of silently switching the query to that gene — the reply has to be about "
       "the entry that was asked about")
    selfiso = entry(omaid="HUMAN31536", nr=24438218, main=False, group=0, hog="", seq=False)
    use(Resp(VER), Resp(iso3), Resp([selfiso, entry(seq=False)]), Resp([orth()]))
    rel_i, q_i, rows_i, comp_i = oma.orthologs("ENSP00000269305")
    need(q_i["omaid"] == "HUMAN31534", f"resolved to {q_i['omaid']}")
    need("isoform set it was resolved through" in comp_i, f"completeness {comp_i!r}")
    ok("when the query is resolved through /isoforms/, that reply's own completeness is carried "
       "into the answer rather than discarded — 'which entry is the main isoform' was read off a "
       "collection OMA does not let a client verify either")
    # The isoform basis has to reach EVERY view, not just the orthologue one: a caveat present
    # in one result and missing from the next is worse than no caveat, because the reader
    # learns to expect it.
    selfiso2 = entry(omaid="HUMAN31536", nr=24438218, main=False, group=0, hog="", seq=False)
    grp_iso = {"group_nr": 1458663, "members": [entry(seq=False)]}
    use(Resp(iso3), Resp([selfiso2, entry(seq=False)]), Resp(grp_iso))
    gi = oma.oma_group("ENSP00000269305")
    need("isoform set it was resolved through" in gi["completeness"], f"{gi['completeness']!r}")
    use(Resp(iso3), Resp([selfiso2, entry(seq=False)]),
        Resp({"hog_id": "HOG:F0782425.2c.7a", "level": "Primates", "members": [entry(seq=False)]}))
    hi = oma.hog_members("ENSP00000269305")
    need("isoform set it was resolved through" in hi["completeness"], f"{hi['completeness']!r}")
    J = oma.ISO_JOIN
    V, U = "verified: 1 rows matched X-Total-Count 1", "unverified: 5 rows arrived and x"
    for s, want in ((V, "verified"),
                    (U, "unverified (the collection)"),
                    (V + J + U, "unverified (the isoform set)"),
                    (U + J + V, "unverified (the collection)"),
                    (U + J + U, "unverified (both the collection and the isoform set)")):
        need(oma.basis(s) == want, f"basis({s[:28]}…) = {oma.basis(s)!r}, want {want!r}")
    ok("basis() composes EVERY basis a result carries, so a verified collection resting on an "
       "unverified isoform set reads 'unverified (the isoform set)' and not 'verified' — "
       "reporting only the first is how a row showed the reassuring half of two uncertainties")
    for bad in ("", "   ", "maybe: 1 rows", V + J + V + J + V, None):
        raises(oma.OmaError, oma.basis, bad)
    ok("a completeness string that is blank, carries an unknown basis, or repeats the isoform "
       "join raises rather than being summarised into something cheerful")
    ok("oma_group() and hog_members() carry the isoform reply's completeness too, not only "
       "orthologs() — one view dropping it is how a caveat goes missing from exactly the place "
       "a reader happens to look")
    ok("the alternate-isoform path applies the SAME placement guard as the direct one, so a "
       "main isoform that sits in no group and no HOG cannot be reached through /isoforms/ "
       "and answered with an empty collection")
    # the orthologs endpoint is unpaginated today; if that changes, say so rather than truncate
    grp0 = {"group_nr": 1458663, "members": [entry(seq=False)]}
    L = {"extra": link(next="https://omabrowser.org/x")}
    use(Resp(VER), Resp(entry()), Resp([orth()], **L))
    raises(oma.OmaError, oma.orthologs, "P04637", text="/orthologs/ now sends a Link header")
    iso2 = entry(omaid="HUMAN31536", nr=24438218, main=False, group=0, hog="")
    use(Resp(VER), Resp(iso2), Resp([entry(omaid="HUMAN31536", nr=24438218, main=False, group=0, hog="", seq=False), entry(seq=False)], **L))
    raises(oma.OmaError, oma.orthologs, "ENSP00000269305", text="/isoforms/ now sends a Link header")
    use(Resp(entry()), Resp(grp0, **L))
    raises(oma.OmaError, oma.oma_group, "P04637", text="/group/1458663/ now sends a Link header")
    use(Resp(entry()), Resp({"hog_id": "HOG:F0782425.2c.7a", "level": "Primates",
                             "members": [entry(seq=False)]}, **L))
    raises(oma.OmaError, oma.hog_members, "P04637",
           text="HOG:F0782425.2c.7a/members/ now sends a Link header")
    ok("a Link header appearing on /orthologs/, /isoforms/, /group/ or /hog/.../members/ raises "
       "on each of them — none of those four paginates today, and a first page must never pass "
       "for the whole collection if one starts")
    # ...and the same four with an EMPTY Link, which is the decision this page made explicitly.
    E = {"extra": {"Link": ""}}
    use(Resp(VER), Resp(entry()), Resp([orth()], **E))
    raises(oma.OmaError, oma.orthologs, "P04637", text="/orthologs/ now sends a Link header ('')")
    use(Resp(VER), Resp(iso2), Resp([entry(omaid="HUMAN31536", nr=24438218, main=False, group=0,
                                           hog="", seq=False), entry(seq=False)], **E))
    raises(oma.OmaError, oma.orthologs, "ENSP00000269305", text="/isoforms/ now sends a Link header ('')")
    use(Resp(entry()), Resp(grp0, **E))
    raises(oma.OmaError, oma.oma_group, "P04637", text="/group/1458663/ now sends a Link header ('')")
    use(Resp(entry()), Resp({"hog_id": "HOG:F0782425.2c.7a", "level": "Primates",
                             "members": [entry(seq=False)]}, **E))
    raises(oma.OmaError, oma.hog_members, "P04637", text="members/ now sends a Link header ('')")
    ok("an EMPTY Link header raises on all four unpaged endpoints too — empty is not 'no "
       "pagination', it is a header this page has never seen, and reading it as an absence "
       "would decide completeness by assumption")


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
    rel_, q_, rows_, comp_ = oma.orthologs("P04637")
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
    """An unfollowed continuation must not read as a complete answer — and neither must a walk
    that made the right number of requests while skipping a page or ending on an empty one."""
    P = "https://omabrowser.org/api/pairs/HUMAN/YEAST/"
    g1, g2 = Resp({**GEN, "code": "HUMAN", "species": "Homo sapiens"}), \
        Resp({**GEN, "code": "YEAST", "species": "Saccharomyces cerevisiae"})

    def page(rows, n=None, total=None, **rels):
        extra = dict(link(**rels)) if rels else {}
        if total is not None:
            extra["X-Total-Count"] = str(total)
        url = P if n in (None, 1) else f"{P}?page={n}"
        return Resp(rows, extra=extra or None, url=url)

    n = use(g1, g2,
            page([pair(1, 1), pair(2, 2)], 1, 4, next=f"{P}?page=2", last=f"{P}?page=3"),
            page([pair(3, 3)], 2, 4, next=f"{P}?page=3", last=f"{P}?page=3"),
            page([pair(4, 4, "m:n")], 3, 4))
    r = oma.pairs("HUMAN", "YEAST")
    need(r["pages"] == 3 and len(r["pairs"]) == 4, f"{r['pages']} pages, {len(r['pairs'])} pairs")
    need(r["completeness"].startswith("verified") and "X-Total-Count 4" in r["completeness"],
         f"completeness {r['completeness']!r}")
    need([u for u in n.urls if "page=" in u] == [f"{P}?page=2", f"{P}?page=3"], f"walk {n.urls}")
    ok("pairs follows rel=\"next\" to the end, returns every page's rows, and reports the walk "
       "as verified when X-Total-Count matches")

    use(g1, g2, page([pair(1, 1)], 1, 4, next=f"{P}?page=2", last=f"{P}?page=2"),
        page([pair(2, 2)], 2, 4))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="X-Total-Count is 4 but the walk collected 2")
    ok("a walk whose rows fall short of X-Total-Count raises — the count OMA publishes is the "
       "completeness evidence, and ignoring it was the defect")
    use(g1, g2, page([pair(1, 1)], 1, 99, last=f"{P}?page=1"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="X-Total-Count is 99")
    ok("a single page that disagrees with X-Total-Count raises")
    use(g1, g2, page([pair(1, 1)], 1, 2, next=f"{P}?page=2", last=f"{P}?page=2"),
        page([pair(2, 2)], 2, 7))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="X-Total-Count moved from 2 to 7")
    ok("X-Total-Count changing mid-walk raises — the table moved underneath the walk")
    use(g1, g2, page([pair(1, 1)], 1, 2, next=f"{P}?page=2", last=f"{P}?page=2"),
        page([pair(2, 2)], 2, "x"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="X-Total-Count is 'x'")
    ok("a non-numeric X-Total-Count raises")

    use(g1, g2, page([pair(1, 1)], 1, next=f"{P}?page=3", last=f"{P}?page=3"),
        page([pair(3, 3)], 3))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="went from page 1 to page 3")
    ok("a continuation that skips a page raises — it makes the right NUMBER of requests and "
       "drops every row on the page it jumped over")
    use(g1, g2, page([pair(1, 1)], 1, next=f"{P}?page=2", last=f"{P}?page=2"),
        *[page([pair(2, 2)], 1)] * TRIES_)
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="was answered from")
    ok("a request for page 2 answered from the page-1 url is refused by the transport rule — "
       "the reply must come from the url that was asked for, query included")
    use(g1, g2, *[Resp([pair(1, 1)], url="https://omabrowser.org/api/pairs/HUMAN/MOUSE/")] * TRIES_)
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="was answered from")
    ok("a pairs request answered from a different path on the same host raises")
    # The guarantee's edge: a redirect to a FILTERED view of the same path, whose own
    # X-Total-Count is accurate for the filtered table.
    use(g1, g2, *[Resp([pair(1, 1)], extra={"X-Total-Count": "1"},
                       url=f"{P}?rel_type=1%3A1")] * TRIES_)
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="was answered from")
    ok("a redirect to ?rel_type=1:1 is refused even though its X-Total-Count matches the rows "
       "it returned — the count would be accurate for a different question than the one asked")
    use(g1, g2, page([pair(1, 1)], 1, next=f"{P}?page=2", last=f"{P}?page=2"), page([], 2))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="page 2 of 2 is empty")
    ok("a walk that ends on an empty page raises rather than succeeding one row short")
    use(g1, g2, page([], 1, last=f"{P}?page=1"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="page 1 of 1 is empty")
    ok("an empty first page raises instead of reporting that two genomes share no orthologues")
    use(g1, g2, page([pair(1, 1)], 1, next=f"{P}?page=2", last=f"{P}?page=3"),
        page([pair(2, 2)], 2))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text='ended on page 2 but rel="last" said page 3')
    ok("a walk that stops before the page rel=\"last\" named raises")
    use(g1, g2, page([pair(1, 1)], 1, next=f"{P}?page=2", last=f"{P}?page=2"),
        page([pair(2, 2)], 2, last=f"{P}?page=9"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text='rel="last" moved from page 2 to 9')
    ok("rel=\"last\" moving mid-walk raises")
    use(g1, g2, page([pair(1, 1)], 1, next=f"{P}?page=x"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="page parameter")
    ok("a continuation whose page parameter is not a number raises")
    use(g1, g2, *[page([pair(1, 1)], 3, next=f"{P}?page=4", last=f"{P}?page=4")] * TRIES_)
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="was answered from")
    ok("a first reply that answers from the page-3 url is refused: with the transport rule in "
       "place the page the server answers can no longer differ from the page asked for, which "
       "is what the walk's own first-page and sequence checks then rest on")
    use(g1, g2, page([pair(1, 1)], 1, next=f"{P}?page=2", last=f"{P}?page=3"),
        page([pair(2, 2)], 2, next=f"{P}?page=1", last=f"{P}?page=3"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text='rel="next" on page 2 points backwards')
    ok("a continuation pointing at an earlier page raises")
    use(g1, g2, Resp([pair(1, 1)], extra={"Link": ""}, url=P))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="carries no rel=")
    ok("an empty Link header on a paginated endpoint raises — it is neither a continuation nor "
       "an absence of one, and guessing which would decide completeness by assumption")
    for rel in ("next", "last", "first", "prev"):
        use(g1, g2, page([pair(1, 1)], 1,
                         **{rel: "https://elsewhere.example/api/pairs/HUMAN/YEAST/?page=1"}))
        raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="which is not this API")
    ok("a Link rel of ANY kind pointing at another host raises — rel=\"last\" is completeness "
       "evidence, so another host's ?page=1 must not be able to satisfy the end-of-walk check")
    use(g1, g2, page([pair(1, 1)], 1, next="https://omabrowser.org/oma/home/?page=2"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="which is not this API")
    ok("a Link pointing outside /api on the right host raises")
    use(g1, g2, *[Resp([pair(1, 1)], url="https://elsewhere.example/api/pairs/HUMAN/YEAST/")] * TRIES_)
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="was answered from")
    ok("an on-host pair request REDIRECTED to another host raises, so another host's rows "
       "cannot be contributed to a successful walk")
    use(g1, g2, page([pair(1, 1), pair(1, 1)], 1, last=f"{P}?page=1"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="appears twice")
    ok("the same pair twice raises")
    use(g1, g2, page([pair(1, 1)], 1, last=f"{P}?page=1"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", cap=0, text="over 0 rows")
    ok("the row cap stops a walk over a very large species pair")
    bad = pair(1, 1)
    bad["entry_2"]["species"] = {"code": "MOUSE", "taxon_id": 1, "species": "Mus musculus"}
    bad["entry_2"]["omaid"] = "MOUSE00001"
    use(g1, g2, page([bad], 1, last=f"{P}?page=1"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="asked for HUMAN/YEAST")
    ok("a pair from the wrong genomes raises")
    use(g1, g2, page([{**pair(1, 1), "rel_type": "one-to-one"}], 1, last=f"{P}?page=1"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="rel_type 'one-to-one'")
    ok("an unrecognised rel_type raises rather than being passed through")
    use(g1, g2, page(["notadict"], 1, last=f"{P}?page=1"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="row is str")
    ok("a pairs row that is not an object raises")
    use(g1, g2, Resp({"pairs": [pair(1, 1)]}, url=P))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="page 1 is dict")
    ok("an object where a pairs page sends a list is refused")
    raises(ValueError, oma.pairs, "HUMAN", "HUMAN", text="two different genomes")
    ok("a pair of one genome with itself is refused")

    # RESPONSE-LEVEL controls for the two guards that are reachable through a real reply. A
    # rel="next" pointing back at ?page=1 is answered from the url that was asked for, so the
    # transport rule is satisfied and walk()'s own repeat guard is the only thing that catches
    # it; a rel="next" naming another endpoint under /api is likewise a real reply.
    use(g1, g2, page([pair(1, 1)], 1, next=f"{P}?page=1"),
        Resp([pair(2, 2)], url=f"{P}?page=1"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="page 1 answered twice")
    ok("a rel=\"next\" pointing back at page 1 is caught by the repeat guard through a real "
       "reply — the final url equals the one requested, so nothing earlier can see it")
    use(g1, g2, page([pair(1, 1)], 1, next="https://omabrowser.org/api/pairs/HUMAN/MOUSE/?page=2"))
    raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="points outside")
    ok("a rel=\"next\" naming another endpoint under /api is caught through a real reply too")
    # And the symmetric error in the walker, which was refusing same-origin spellings that
    # _read() and release() accept — one rule applied in two places and not the third.
    for spelling in ("https://OMABROWSER.ORG/api/pairs/HUMAN/YEAST/",
                     "https://omabrowser.org:443/api/pairs/HUMAN/YEAST/"):
        use(g1, g2, Resp([pair(1, 1)], extra={"X-Total-Count": "1"}, url=spelling))
        r = oma.pairs("HUMAN", "YEAST")
        need(len(r["pairs"]) == 1, f"{spelling} was refused by the walker")
    use(g1, g2,
        page([pair(1, 1)], 1, 2, next="https://OMABROWSER.ORG/api/pairs/HUMAN/YEAST/?page=2"),
        page([pair(2, 2)], 2, 2))
    need(len(oma.pairs("HUMAN", "YEAST")["pairs"]) == 2, "an uppercase rel=next was refused")
    ok("the walker accepts the same same-origin spellings _read() and release() do — an "
       "uppercase host and an explicit :443, in a final url and in a rel=\"next\"")
    # Every relation, every spelling. rel="last" is never fetched and is exactly what the
    # completeness check keys on, so it needs the same normalise-then-compare as the rest.
    for rel in ("last", "next", "first", "prev"):
        for off in ("https://omabrowser.org/apiary/?page=1",
                    "https://omabrowser.org/api/../apiary/?page=1",
                    "https://omabrowser.org/api/x/../../apiary/?page=1",
                    "https://omabrowser.org/apiary/../apiary/?page=1"):
            use(g1, g2, Resp([pair(1, 1)], url=P,
                             extra={"X-Total-Count": "1", "Link": f'<{off}>; rel="{rel}"'}))
            raises(oma.OmaError, oma.pairs, "HUMAN", "YEAST", text="which is not this API")
    need(oma._path("https://omabrowser.org/api/../apiary/") == "/apiary", "normalisation")
    need(oma._path("https://omabrowser.org/api/x/../../apiary/") == "/apiary", "deep normalisation")
    ok("every Link relation is normalised before it is compared, so /apiary/, /api/../apiary/ "
       "and /api/x/../../apiary/ are all refused on all four relations — a boundary test on the "
       "unresolved string accepts a dot-segment path as being under /api")
    use(g1, g2, Resp([pair(1, 1)], url=P, extra={
        "X-Total-Count": "1",
        "Link": f'<https://omabrowser.org/api/../api/pairs/HUMAN/YEAST/?page=1>; rel="last"'}))
    need(len(oma.pairs("HUMAN", "YEAST")["pairs"]) == 1,
         "a dot-segment path that resolves BACK under /api must still be accepted")
    ok("and the symmetric error: /api/../api/pairs/HUMAN/YEAST/ resolves to the endpoint itself "
       "and is accepted, so normalising refuses lookalikes without refusing equivalents")

    # The walker's own endpoint guard has LAYER COVERAGE ONLY, and this is why rather than an
    # assertion that it cannot be reached: _read() admits a reply only when its final url equals
    # the url requested, and that is strictly stronger than "same origin and same path", which
    # is all the walker asks. So no reply _read() passes can fail the walker's check. The
    # implication is the thing to check, because if it ever stopped holding a response-level
    # control would become both possible and necessary.
    for final, requested, endpoint in (
            ("https://omabrowser.org/api/pairs/HUMAN/YEAST/?page=2",
             "https://omabrowser.org/api/pairs/HUMAN/YEAST/?page=2",
             "https://omabrowser.org/api/pairs/HUMAN/YEAST/"),
            ("https://OMABROWSER.ORG:443/api/pairs/HUMAN/YEAST/",
             "https://omabrowser.org/api/pairs/HUMAN/YEAST/",
             "https://omabrowser.org/api/pairs/HUMAN/YEAST/"),
            ("https://omabrowser.org/api/../api/genome/?page=3",
             "https://omabrowser.org/api/genome/?page=3",
             "https://omabrowser.org/api/genome/")):
        need(oma._same_url(final, requested), f"fixture: {final} should pass _read()")
        need(oma._same_endpoint(final, endpoint),
             f"_read() admitted {final} but the walker's endpoint guard would reject it — the "
             f"guard is reachable at the response level and needs a control there")
    ok("the walker's endpoint guard is unreachable through any reply _read() admits, and that "
       "is shown by the implication rather than asserted: every final url equal to its request "
       "is also same-origin-and-same-path with the endpoint. It therefore has LAYER COVERAGE "
       "ONLY, which the page says in those words")

    # walk()'s own contract, exercised against a stubbed get(). Four of these guards are
    # reachable through a real reply as well (two directly above, the skipped page through the
    # page-sequence test, and the final-url guard through the equivalent-origin spellings); this
    # exercises the layer on its own terms, which is additional coverage rather than a
    # substitute for the response-level controls.
    def scripted(*replies):
        it = iter(replies)

        def fake_get(path, params=None, base=oma.API):
            obj, hdrs, final = next(it)
            h = email.message.Message()
            for k, v in (hdrs or {}).items():
                h[k] = v
            return obj, h, final
        oma.get = fake_get

    real_get = oma.get
    PP = "/pairs/HUMAN/YEAST/"
    U = oma.API + PP
    try:
        scripted(([pair(1, 1)], {}, U + "?page=3"))
        raises(oma.OmaError, oma.walk, PP, PP, text="first reply answered page 3")
        ok("walk(): a first reply answering page 3 raises — every row before it would be missing")
        scripted(([pair(1, 1)], {"Link": f'<{U}?page=2>; rel="next"'}, U),
                 ([pair(2, 2)], {}, U))
        raises(oma.OmaError, oma.walk, PP, PP, text="page 1 answered twice")
        ok("walk(): the same page answered twice raises")
        scripted(([pair(1, 1)], {}, oma.API + "/pairs/HUMAN/MOUSE/"))
        raises(oma.OmaError, oma.walk, PP, PP, text="was answered from")
        ok("walk(): a reply from a different path raises")
        # A rel="next" that passes the origin-and-/api check in _links() but names a DIFFERENT
        # endpoint under /api — continuing there would mix two species pairs into one answer.
        scripted(([pair(1, 1)],
                  {"Link": '<https://omabrowser.org/api/pairs/HUMAN/MOUSE/?page=2>; rel="next"'}, U))
        raises(oma.OmaError, oma.walk, PP, PP, text="points outside")
        ok("walk(): a rel=\"next\" naming another endpoint under /api raises — same origin and "
           "same API is not the same table")
        scripted(([pair(1, 1)], {"Link": '<https://omabrowser.org/api/pairs/HUMAN/YEAST/?page=2>; rel="next"'}, U),
                 ([pair(2, 2)], {}, U + "?page=2"))
        rows, pages, comp = oma.walk(PP, PP)
        need(len(rows) == 2 and pages == [1, 2] and comp.startswith("unverified"), f"{pages} {comp}")
        ok("walk(): an ordinary two-page walk with no count returns both pages as unverified")
    finally:
        oma.get = real_get

    # the same walker drives /genome/, which is how the page's genome count is cross-checked
    G = "https://omabrowser.org/api/genome/"
    use(Resp([{"code": "HUMAN", "taxon_id": 9606, "species": "Homo sapiens"}],
             extra={**link(next=f"{G}?page=2", last=f"{G}?page=2"), "X-Total-Count": "2"}, url=G),
        Resp([{"code": "UC098", "taxon_id": -390384419, "species": "bacterium"}],
             extra={"X-Total-Count": "2"}, url=f"{G}?page=2"))
    g = oma.genomes()
    need(set(g["genomes"]) == {"HUMAN", "UC098"} and g["pages"] == 2, f"{g}")
    need(g["completeness"].startswith("verified"), f"{g['completeness']!r}")
    ok("genomes() walks /genome/ with the same checks, so the 2,983 figure the page quotes is "
       "reproducible rather than asserted")
    use(Resp([{"code": "HUMAN", "taxon_id": 9606, "species": "Homo sapiens"},
              {"code": "HUMAN", "taxon_id": 9606, "species": "Homo sapiens"}],
             extra={"X-Total-Count": "2"}, url=G))
    raises(oma.OmaError, oma.genomes, text="lists HUMAN twice")
    ok("a genome listed twice raises")
    use(Resp([{"code": "TOOLONG", "taxon_id": 1, "species": "x"}],
             extra={"X-Total-Count": "1"}, url=G))
    raises(oma.OmaError, oma.genomes, text="not five uppercase characters")
    ok("a malformed species code in the genome list raises")
    use(Resp(["HUMAN"], extra={"X-Total-Count": "1"}, url=G))
    raises(oma.OmaError, oma.genomes, text="row is str, not an object")
    ok("a genome row that is not an object raises")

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
    use(Resp(VER), Resp(entry()), Resp([orth(), orth(canon="other")]))
    raises(oma.OmaError, oma.orthologs, "P04637", text="appears twice among")
    ok("the same entry twice in an orthologue list raises")
    use(Resp(VER), Resp(entry()), Resp([orth()], extra={"X-Total-Count": "9"}))
    raises(oma.OmaError, oma.orthologs, "P04637", text="X-Total-Count is 9 but 1 rows arrived")
    ok("if an unpaged endpoint ever starts sending X-Total-Count it is CHECKED, not ignored — "
       "a count that disagrees with the rows raises")
    dup = email.message.Message()
    dup["X-Total-Count"] = "1"
    dup["X-Total-Count"] = "3"
    need(dup.get("X-Total-Count") == "1" and dup.get_all("X-Total-Count") == ["1", "3"],
         "the fixture must really carry the header twice")
    use(Resp(VER), Resp(entry()), Resp([orth()], extra=dup))
    raises(oma.OmaError, oma.orthologs, "P04637", text="X-Total-Count sent 2 times")
    ok("a reply carrying X-Total-Count twice raises — a parser that takes the first value would "
       "have certified one row against a total of 1 while the server also said 3")
    use(Resp(VER), Resp(entry()), Resp([orth()], extra={"X-Total-Count": "1"}))
    rel_, q_, rows_, comp_ = oma.orthologs("P04637")
    need(comp_.startswith("verified") and "X-Total-Count 1" in comp_, f"completeness {comp_!r}")
    ok("and a count that agrees turns the completeness basis from unverified to verified")
    # The species code is what every per-species filter keys on: a malformed one removes the
    # entry from its own species' results, and the answer becomes "no orthologue there".
    for bad_code in ("MOUSE0", "MOUS", "mouse", "MOUS-"):
        row = orth()
        row["species"] = {"code": bad_code, "taxon_id": 10090, "species": "Mus musculus"}
        use(Resp(VER), Resp(entry()), Resp([row]))
        raises(oma.OmaError, oma.orthologs, "P04637", text="not five uppercase characters")
    ok("a species code that is not five uppercase characters raises rather than silently "
       "dropping the entry out of the species it belongs to")
    row = orth()
    row["omaid"] = "MOUSEX5660"
    use(Resp(VER), Resp(entry()), Resp([row]))
    raises(oma.OmaError, oma.orthologs, "P04637", text="at least five digits")
    ok("an omaid whose tail is not all digits raises on the id pattern")
    row = orth(omaid="MOUSE056600")
    row["species"] = {"code": "MOUSE", "taxon_id": 10090, "species": "Mus musculus"}
    use(Resp(VER), Resp(entry()), Resp([dict(row, omaid="MOUSE0566A0")]))
    raises(oma.OmaError, oma.orthologs, "P04637", text="at least five digits")
    ok("a non-digit inside the numeric tail raises")
    use(Resp(VER), Resp(entry()), Resp([{**orth(), "sequence_length": 0}]))
    raises(oma.OmaError, oma.orthologs, "P04637", text="sequence_length is 0")
    ok("a zero sequence_length is refused on a record read without its sequence too")
    iso4 = entry(omaid="HUMAN31536", nr=24438218, main=False, group=0, hog="")
    use(Resp(VER), Resp(iso4), Resp({"isoforms": []}))
    raises(oma.OmaError, oma.orthologs, "ENSP00000269305", text="/isoforms/ returned dict")
    ok("an object where /isoforms/ sends a list raises")
    use(Resp(VER), Resp(entry()), Resp({"orthologs": [orth()]}))
    raises(oma.OmaError, oma.orthologs, "P04637", text="orthologs reply is dict")
    ok("an object where /orthologs/ sends a list raises")


def _files():
    """The pinned release file: one manifest, read once, asked both questions."""
    REC = "23757651"
    use(Resp(zen()))
    man = oma.zenodo_manifest(REC)
    need(man["record"] == REC and man["version"] == "All.Test2026.2"
         and man["license"] == "cc-by-4.0", f"manifest {man}")
    m = oma.zenodo_file("oma-species.txt", man)
    need(m["md5"] == hashlib.md5(ZEN_FILE).hexdigest() and m["size"] == len(ZEN_FILE), "manifest")
    ok("the Zenodo manifest is fetched once and carries every file's size and md5")
    n = use()
    e = raises(oma.NotFound, oma.zenodo_file, "oma-groups.orthoXML.xml.gz", man,
               text="carries no file named")
    need("of 1" in str(e) and REC in str(e) and "All.Test2026.2" in str(e),
         f"the refusal names the record, its version and the count: {e}")
    need(not n.urls, "the absent-name check reuses the manifest instead of fetching again")
    ok("a name absent from the manifest raises NotFound naming the record, its version and how "
       "many files it does hold — from the SAME manifest the positive control used, so the two "
       "answers cannot describe two different records")
    use(Resp({**zen(), "id": 99999999}))
    raises(oma.OmaError, oma.zenodo_manifest, REC, text="reply is record")
    ok("a manifest for another record id raises")
    use(Resp({"metadata": {"license": {"id": "cc-by-4.0"}}, "files": []}))
    raises(oma.OmaError, oma.zenodo_manifest, REC, text="lists no files")
    ok("a record with no files raises")
    use(Resp([zen()]))
    raises(oma.OmaError, oma.zenodo_manifest, REC, text="not an object")
    ok("a list where Zenodo sends a record object is refused")
    f = zen()
    f["files"] = ["notadict"]
    use(Resp(f))
    raises(oma.OmaError, oma.zenodo_manifest, REC, text="file entry is str")
    ok("a Zenodo file entry that is not an object raises")
    f = zen()
    f["files"][0]["checksum"] = "sha256:" + "0" * 64
    use(Resp(f))
    raises(oma.OmaError, oma.zenodo_manifest, REC, text="is not an md5")
    ok("a checksum that is not an md5 raises")
    f = zen()
    f["files"][0]["size"] = 0
    use(Resp(f))
    raises(oma.OmaError, oma.zenodo_manifest, REC, text="size is 0")
    ok("a zero-size file entry raises")
    f = zen()
    f["files"] = f["files"] + [dict(f["files"][0])]
    use(Resp(f))
    raises(oma.OmaError, oma.zenodo_manifest, REC, text="twice")
    ok("a manifest listing one name twice raises")
    d = tempfile.mkdtemp()
    try:
        GZ = "application/octet-stream"
        use(Resp(zen()), Resp(ZEN_FILE, GZ, extra={"Last-Modified": "Thu, 29 Oct 2026 22:22:02 GMT"},
                              url="https://zenodo.org/records/23757651/files/oma-species.txt?download=1"))
        tbl = oma.species_file(d, REC)
        need(set(tbl) == {"HUMAN", "ACAM1"}, f"parsed {sorted(tbl)}")
        need(tbl["ACAM1"]["Source"] == "NCBI", "the Source column names the upstream provider")
        side = json.load(open(os.path.join(d, "oma-species.oma.json")))
        need(side["md5"] == hashlib.md5(ZEN_FILE).hexdigest() and side["genomes"] == 2, f"sidecar {side}")
        need(os.path.exists(os.path.join(d, f"oma-species.{side['md5']}.txt")), "payload on disk")
        ok("the species file is verified against the manifest, written with a sidecar, and parsed")

        def dl(body, **kw):
            return Resp(body, "application/octet-stream",
                        url="https://zenodo.org/records/23757651/files/oma-species.txt?download=1",
                        **kw)

        use(Resp(zen()), *[dl(ZEN_FILE[:-10])] * oma.TRIES)
        raises(oma.OmaError, oma.species_file, d, REC, text="wrong size")
        ok("a download whose size disagrees with the manifest raises")
        other = ZEN_FILE.replace(b"Homo sapiens", b"Homo sapiexs")
        need(len(other) == len(ZEN_FILE), "same length, different bytes")
        use(Resp(zen()), *[dl(other)] * oma.TRIES)
        raises(oma.OmaError, oma.species_file, d, REC, text="wrong md5")
        ok("a download of the right size with the wrong md5 raises")
        use(Resp(zen()), *[Resp(ZEN_FILE, "application/octet-stream",
                                url="https://cdn.example/oma-species.txt")] * oma.TRIES)
        raises(oma.OmaError, oma.species_file, d, REC, text="was answered from")
        ok("a species-file download redirected off zenodo.org raises even when the bytes match")
        use(Resp(zen(lic="cc-by-nc-4.0")))
        raises(oma.OmaError, oma.species_file, d, REC, text="cc-by-nc-4.0")
        ok("a record whose Zenodo licence is no longer cc-by-4.0 stops the download")
        use(Resp(zen()), err(404))
        raises(oma.NotFound, oma.species_file, d, REC, text="gone from Zenodo record")
        ok("a 404 on the pinned file raises NotFound naming the record")
        use(Resp(zen()), *[err(404, url="https://zenodo.org/records/99999999/files/other.txt")] * oma.TRIES)
        e3 = raises(oma.OmaError, oma.species_file, d, REC, text="answered from")
        need(type(e3) is oma.OmaError, f"an off-path Zenodo 404 became {type(e3).__name__}")
        ok("a 404 from a DIFFERENT Zenodo path is OmaError, not 'gone from Zenodo record' — only "
           "the url that was asked for can report that this file was withdrawn")
        use(Resp(zen()), *[dl(b"<!DOCTYPE html><html>")] * oma.TRIES)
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
            use(Resp(zen(body=body)),
                *[Resp(body, "application/octet-stream",
                       url="https://zenodo.org/records/23757651/files/oma-species.txt?download=1")]
                * oma.TRIES)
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
    main = oma.protein("P04637")
    need(iso["length"] == main["length"] == 393,
         f"the non-main isoform is {iso['length']} aa and the main one {main['length']} aa; both "
         f"were 393, which is why nothing about the record looks wrong")
    raw, _, _u = oma.get(f"/protein/{iso['entry_nr']}/orthologs/")
    need(raw == [], f"OMA answers {len(raw)} orthologs for the non-main isoform, expected 0")
    need(oma.main_isoform("ENSP00000269305")["omaid"] == "HUMAN31534", "resolved to the main isoform")
    ok("ENSP00000269305 is HUMAN31536, not a main isoform, and OMA answers its /orthologs/ with an "
       "empty list under HTTP 200; the helper resolves it to HUMAN31534 instead")

    answer = oma.orthologs("P04637")
    rel, q, rows, completeness = answer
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
       "one-to-many in zebrafish and Rattus rattus, and HAS NO PAIRWISE CALL in fly, worm, yeast "
       "or Arabidopsis — which is what OMA returned, not a claim that those genes have no "
       "orthologue there; the Alliance calls fly p53 an orthologue of TP53 by 6 methods")
    raises(ValueError, oma.ortholog_in, answer, "RAT", text="five uppercase")
    raises(oma.NotFound, oma.ortholog_in, answer, "ZZZZZ", text="is unknown")
    ok("RAT — UniProt's code for Rattus norvegicus — is not five characters and is refused; a "
       "well-formed but unused code raises NotFound. OMA's code is RATNO, and RATRT is Rattus "
       "rattus, a different species")

    # BRCA1: UniProt's OWN primary accession is not OMA's main isoform. Without the hop through
    # /isoforms/, OMA answers "no orthologue in any species" for a gene with 116.
    b_direct = oma.protein("P38398", full=False)
    need(b_direct["omaid"] == "HUMAN34016" and b_direct["is_main_isoform"] is False,
         f"P38398 -> {b_direct['omaid']}, main {b_direct['is_main_isoform']}")
    need(b_direct["oma_group"] == 0 and b_direct["oma_hog_id"] == "", f"{b_direct}")
    b_raw, _, _u = oma.get(f"/protein/{b_direct['entry_nr']}/orthologs/")
    need(b_raw == [], f"HUMAN34016 answered {len(b_raw)} orthologs, expected 0")
    b_rel, b_q, b_rows, b_comp = oma.orthologs("P38398")
    need(b_q["omaid"] == "HUMAN34017" and b_q["oma_group"] == 1121153, f"{b_q}")
    need(len(b_rows) == 116 and {r["rel_type"] for r in b_rows} == {"1:1"},
         f"{len(b_rows)} orthologs, types {sorted({r['rel_type'] for r in b_rows})}")
    need(oma.ortholog_in((b_rel, b_q, b_rows, b_comp), "MOUSE")["verdict"] == "one-to-one", "mouse")
    ok("P38398 — UniProt's own accession for human BRCA1 — is HUMAN34016, NOT OMA's main "
       "isoform, in no group and no HOG, and its /orthologs/ is empty under HTTP 200. The "
       "helper resolves it to HUMAN34017 and finds 116 orthologues, all 1:1. The isoform trap "
       "is not confined to secondary ids")

    # The verdict mapping rests on an invariant, so check the invariant on live data rather
    # than only on fixtures: rel_type never mixes within a species, and the hit count agrees.
    seen_kinds = set()
    for gene, answer in (("P04637", answer), ("P38398", (b_rel, b_q, b_rows, b_comp))):
        per = {}
        for r in answer[2]:
            per.setdefault(r["code"], []).append(r["rel_type"])
        for code, kk in per.items():
            need(len(set(kk)) == 1, f"{gene}/{code} carries {sorted(set(kk))}")
            k, n = kk[0], len(kk)
            need((n == 1) == (k in ("1:1", "m:1")),
                 f"{gene}/{code}: {n} hit(s) typed {k} contradicts the type")
            seen_kinds.add(k)
    need(seen_kinds >= {"1:1", "1:n"}, f"types seen live: {sorted(seen_kinds)}")
    ok(f"live over two genes and {len({r['code'] for r in answer[2]})}+116 species-groupings, "
       f"rel_type never mixed within a species and the hit count always agreed with the type "
       f"(exactly one for 1:1 and m:1, two or more for 1:n and m:n)")

    need(answer[3].startswith("unverified") and "X-Total-Count" in answer[3],
         f"orthologs completeness {answer[3]!r}")
    ok("the orthologue reply reports its completeness as UNVERIFIED and says why — OMA sends no "
       "row count there, so a reply cut short between two records cannot be told from a whole "
       "one, and a 'none' verdict inherits that caveat rather than hiding it")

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
    need(levels["Mammalia"] == ("HOG:F0782425", "Mammalia", 101, 83), f"Mammalia {levels['Mammalia']}")
    need(levels["Homininae"] == ("HOG:F0782425.2c.7a", "Homininae", 4, 4), f"{levels['Homininae']}")
    need(levels["Primates"] == levels[None], "an explicit Primates equals the default")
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

    gw = oma.genomes()
    need(len(gw["genomes"]) == 2983 and gw["pages"] == 30, f"{len(gw['genomes'])} over {gw['pages']}")
    need(gw["completeness"] == "verified: 2983 rows over pages 1-30 matched X-Total-Count 2983",
         f"genome walk completeness {gw['completeness']!r}")
    ok(f"/genome/ walked to the end: {len(gw['genomes'])} genomes over {gw['pages']} pages, "
       f"VERIFIED against X-Total-Count rather than counted and hoped for")

    p = oma.pairs("HUMAN", "YEAST")
    need(p["pages"] == 32, f"{p['pages']} pages, measured 32 on 2026-12-19")
    need(len(p["pairs"]) == 3124, f"{len(p['pairs'])} pairs, measured 3124 on 2026-12-19")
    first, _, _u = oma.get("/pairs/HUMAN/YEAST/")
    need(len(first) == 100, f"first page {len(first)} rows")
    need(len(first) < len(p["pairs"]), "the first page is not the answer")
    need(p["completeness"] == "verified: 3124 rows over pages 1-32 matched X-Total-Count 3124",
         f"pairs completeness {p['completeness']!r}")
    ok(f"HUMAN/YEAST has {len(p['pairs'])} orthologous pairs over {p['pages']} pages, VERIFIED "
       f"against X-Total-Count 3124; the unfollowed first page is {len(first)} rows, 3.2% of "
       f"the table")
    kinds = {t: sum(1 for *_, r in p["pairs"] if r == t) for t in oma.REL_TYPES}
    need(kinds == {"1:1": 1073, "m:n": 1083, "m:1": 758, "1:n": 210},
         f"per-type pair counts {kinds}, measured 1:1 1073 / m:n 1083 / m:1 758 / 1:n 210")
    need(sum(kinds.values()) == len(p["pairs"]), "the four types account for every pair")
    ok(f"each relation type has its own measured count between human and yeast: {kinds}")
    # rel_type reads entry_1:entry_2 here, as it reads query:target on /orthologs/. Check it by
    # mirroring: an m:1 pair must be 1:n from the other side, with more than one partner.
    a, b, _ = next(r for r in p["pairs"] if r[2] == "m:1")
    _, _, from_b, _c = oma.orthologs(b["omaid"])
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
        neg = sum(1 for r in sp.values() if int(r["OMA_Taxon_ID"]) < 0)
        need((neg, len(sp) - neg) == (2162, 821),
             f"{neg} negative and {len(sp) - neg} non-negative OMA_Taxon_ID, measured 2162/821")
        srcs = {r["Source"] for r in sp.values()}
        need(len(srcs) == 27, f"{len(srcs)} upstream sources, measured 27")
        need({"Ensembl", "RefSeq", "NCBI", "EnsemblGenomes", "WormBase"} <= srcs, f"{sorted(srcs)[:8]}")
        need(set(sp) == set(gw["genomes"]),
             f"the species file and the /genome/ walk disagree: "
             f"{sorted(set(sp) ^ set(gw['genomes']))[:5]}")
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
    # ONE manifest, asked both questions. Two fetches could describe two different records, so
    # "the real name resolves" and "the wrong name raises" would not be about the same object.
    man = oma.zenodo_manifest(oma.SPECIES_RECORD)
    need(man["version"] == "All.May2026.2" and man["license"] == "cc-by-4.0", f"{man['version']}")
    need(len(man["files"]) == 26, f"{len(man['files'])} files, measured 26")
    real = oma.zenodo_file("oma-groups.orthoXML.gz", man)
    need((real["size"], real["md5"]) == (301435059, "b015a16e0601454c8f667b0fadf2ada8"),
         f"the real HOG file is {real['size']} bytes / {real['md5']}, measured 301435059 / "
         f"b015a16e0601454c8f667b0fadf2ada8")
    e2 = raises(oma.NotFound, oma.zenodo_file, "oma-groups.orthoXML.xml.gz", man,
                text="carries no file named")
    need("of 26" in str(e2) and oma.SPECIES_RECORD in str(e2), f"{e2}")
    sp_meta = oma.zenodo_file("oma-species.txt", man)
    need((sp_meta["size"], sp_meta["md5"]) == (415680, "0be0e147d873e195c8d84d3a7d485638"),
         f"oma-species.txt is {sp_meta['size']} / {sp_meta['md5']}")
    ok(f"the pinned-object check is two-sided against ONE manifest of {len(man['files'])} files — "
       f"oma-groups.orthoXML.gz at exactly {real['size']} bytes / md5 {real['md5'][:12]}…, "
       f"oma-species.txt at {sp_meta['size']} bytes, and oma-groups.orthoXML.xml.gz (the name in "
       f"OMA's own page metadata) absent and raising NotFound")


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
- Zahn-Zabal M, Dessimoz C, Glover NM. Identifying orthologs with OMA — a primer.
  *F1000Research* 2020;9:27. PMID 32089838. (The source for what an OMA group actually
  guarantees, quoted above.)
- Altenhoff AM, Gil M, Gonnet GH, Dessimoz C. Inferring hierarchical orthologous groups from
  orthologous gene pairs. *PLoS One* 2013;8:e53786. PMID 23342000.
- Altenhoff AM, Levy J, Zarowiecki M, et al. OMA standalone — orthology inference among public
  and custom genomes and transcriptomes. *Genome Res* 2019;29:1152–1163. PMID 31235654.
  (Author strings, volumes and page ranges for all four were read from Europe PMC on
  2026-12-19.)
