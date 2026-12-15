---
name: openalex
description: Query OpenAlex's CC0 scholarly graph — works, authors, institutions, topics and citations — by DOI, PMID, ORCID or ROR with identity checks; list every citing work or an author's output with exact totals, count by year or institution, catch merged ids, and download verified snapshot files. Works keyless on a small shared daily budget; a free key raises it.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [openalex, bibliometrics, literature, citations, public-data]
covers: [openalex, scholarly graph, bibliometrics, citations, cited by, citing works, citation counts, references, author profiles, author disambiguation, orcid, ror, institutions, affiliations, co-authors, collaboration network, research output, topics, fields, subfields, domains, doi lookup, pmid lookup, group by, counts by year, merged ids, snapshot, cc0, microsoft academic graph, mag]
papers: [doi:10.48550/arXiv.2205.01833]
access: [open]
datasets: [https://api.openalex.org/works/doi:10.7717/peerj.4375, https://api.openalex.org/works/pmid:29456894, "https://api.openalex.org/authors/orcid:0000-0001-6187-6610", "https://api.openalex.org/institutions/ror:00py81415", https://api.openalex.org/works/W10106787, "https://api.openalex.org/works?filter=cites:W2741809807&per_page=100&select=id", https://openalex.s3.amazonaws.com/data/jsonl/topics/manifest.json, https://openalex.s3.amazonaws.com/data/jsonl/fields/manifest.json]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: OpenAlex REST API, keyless tier, on 2026-12-15 / OpenAlex public snapshot release 2026-10-14 (s3://openalex/data, read over HTTPS) / Python 3.14.6 standard library / macOS arm64
  executed: 7
  unverified: 0
---

# OpenAlex — works, authors, institutions and citations

OpenAlex is a nonprofit index of the scholarly literature: about 300 million works in its
default view, with their authors, institutions, journals, topics, funders and the citations
between them. **Every record is CC0**, whether it comes from the API, the website or the
snapshot, commercial use included. This skill reads it through the REST API at
`api.openalex.org`, with no key, and through the free quarterly snapshot.

## Access and cost

The data is free; API *usage* is metered. Measured on 2026-12-15 from the response headers
(`X-RateLimit-*`) and OpenAlex's own pricing pages:

| operation | cost | keyless calls a day |
|---|---|---|
| one record by id, DOI, PMID, ORCID or ROR | free | unlimited |
| a list or filter page (up to 100 records), `group_by` on a list | $0.0001 | 1,000 |
| a search (`search=`, any `.search` filter) | $0.001 | 100 |

- **Without a key** the budget is **$0.10 a day, shared by everyone on your network** (one IPv4
  address or one IPv6 /64), including people browsing openalex.org signed out. On a campus or
  cloud network it may already be spent; you then get `429` with reason `daily_budget`, which
  the helper raises as `BudgetExhausted`.
- **A free key gives $1 a day** of your own. Put it in the `OPENALEX_API_KEY` environment
  variable. The helper checks it looks like a key and sends it only as a bearer-token header,
  never in a URL (an `api_key=` argument is refused). It follows no redirect off https, keeps the
  header only on `https://api.openalex.org`, and replaces the key and any `api_key=` value with
  `***` in error text. It is never printed or written to disk.
  Get one at <https://openalex.org/settings/api>. OpenAlex also lets an agent request a key by
  posting the user's email address; only do that with an address the user has given you for
  that purpose, never one you guess.
- **Keyless paging stops at 10,000 results** (`page × per_page`). Past that OpenAlex requires
  cursor paging, and following a cursor needs a key. `list_all` raises `NeedsKey` before
  fetching a second page if a query matches more than 10,000 records and no key is set.
- **Whole-database work belongs on the snapshot**, not the API: see [Get the files](#get-the-files).

## What OpenAlex adds to the registry

| skill | what it is for | what OpenAlex adds |
|---|---|---|
| `pubmed` | biomedical citations, MeSH, PMC full text | every field, not only biomedicine; author and institution records; who cites what |
| `europe-pmc` | life-science literature, full text, text-mined annotations | the same, plus funders, topics and grouped counts across all of science |
| `citation-checker` | checking a manuscript's references exist | it uses OpenAlex for single lookups; this skill is the general route to the graph |
| `journal-selection`, `reviewer-scouting` | where to submit, who could review | both are built on OpenAlex queries; use this skill for anything they don't ask |
| `journal-editor-finder` | which editors handled similar papers | uses the published record, not OpenAlex |

Use OpenAlex for **bibliometrics and the graph**: citing works, an author's output, an
institution's output, co-authorship, counts by year or topic. Use `pubmed` or `europe-pmc`
for abstracts with MeSH terms and for full text.

## The data model

- **Ids.** Every record has an OpenAlex id with a type letter: `W` work, `A` author, `S` source,
  `I` institution, `T` topic, `P` publisher, `F` funder, `G` award. Ids are case-insensitive;
  the helper normalises `https://openalex.org/w2741809807` to `W2741809807` (`oa_key`).
  Records also carry external ids: a work's DOI and PMID, an author's ORCID, an
  institution's ROR.
- **DOIs** come back as `https://doi.org/10.…` in lowercase. `norm_doi` takes a bare DOI, a
  `doi:` one or a `https://doi.org/` link (percent-decoded once) and returns the bare DOI in
  lowercase, so joins on DOI
  match; `get("works", …)` takes any of the three forms. DOIs are case-insensitive by
  definition.
- **Merged records.** When OpenAlex finds two records are the same, it keeps one and answers
  the old id with the survivor: `W10106787` returns `W7165222585`, with status 200 and no
  redirect. `get()` compares the id it gets back with the one you asked for and raises
  `Merged(requested, survivor)`, so a stored key is never silently swapped for another.
  Update your key to the survivor.
- **Default view.** Works queries see the curated **core** corpus only. They leave out the
  ~118 million *expansion* works (mostly datasets and repository records), components of other
  works (a figure with its own DOI), and pulled works (retracted, withdrawn or removed). Add
  `corpus="all"`, `include_parts="true"` or `include_pulled="true"` as extra arguments when you
  want them. Single lookups by id or DOI return any of them.
- **Two citation counts.** A work's `cited_by_count` field is not the number of works you can
  list with `filter=cites:W…`. For `W2741809807` on 2026-12-15 the field said **1,855**, the
  default list had **1,728** works and `corpus=all` had **1,868**. Say which one you report.
- **Missing values.** `group_by` hides works that have no value for the field unless asked;
  the helper always asks (`:include_unknown`) and keys that bucket `"unknown"` (OpenAlex keys it
  `-111` for numeric fields). On a single-valued field the groups then add up to the total.
  One `group_by` page holds up to 200 groups. More come behind a cursor, and following a cursor
  needs a key, so keyless `group_by` raises `NeedsKey` rather than return part of the groups.
- **The data are as OpenAlex has them.** One of the 1,728 works citing a 2018 paper is dated
  1996; author profiles are built by a matcher and can merge two people or split one.

## Setup

The helper is standard-library Python. Every reply is checked before it is used:

- the status, a JSON content type, no duplicate keys and no `NaN`;
- a `200` that carries an `error` field is a failure;
- `NotFound` only for OpenAlex's exact 404 for the id you asked for (`{"error": "Not Found",
  "message": "Work W… not found"}`); every other failure raises `OpenAlexError`;
- identity: the record returned must be the entity type you asked for and carry the id, DOI,
  PMID, ORCID or ROR you looked it up by, compared exactly after normalising;
- lists: every page must hold exactly the rows its position implies (`per_page`, or what is left
  of `meta.count` on the last page), no id may come twice, and the count must not change
  mid-walk. A search must be sorted, since relevance order can shift between pages;
- a `429` that persists through every retry raises `RateLimited`; a spent daily budget raises
  `BudgetExhausted`.

Paging reads a live index. If records are added and removed between two page requests in a way
that leaves the count the same, a walk can miss one record and the checks above cannot see it.
For a count you will publish, run the walk twice and compare, or use the snapshot.

Write it once into your working directory:

```bash
cat > openalex_helper.py <<'PYHELPER_EOF'
"""OpenAlex REST API and snapshot helper (standard library only).

Keyless by default. If OPENALEX_API_KEY is set it is sent as a bearer token to
api.openalex.org only, and never printed. Nothing here creates a key.
"""
import gzip, hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request, zlib

API_HOST = "api.openalex.org"
API = f"https://{API_HOST}"
SNAPSHOT = "https://openalex.s3.amazonaws.com"
UA = "heurekaskills-openalex/1.0"
KINDS = {"W": "works", "A": "authors", "S": "sources", "I": "institutions",
         "T": "topics", "P": "publishers", "F": "funders", "G": "awards"}
BASIC_LIMIT = 10_000          # keyless: page * per_page may not exceed this
PER_PAGE = 100                # the documented supported maximum

class OpenAlexError(Exception): pass
class NotFound(OpenAlexError): pass
class NeedsKey(OpenAlexError): pass
class BudgetExhausted(OpenAlexError): pass
class RateLimited(OpenAlexError): pass
class IdentityMismatch(OpenAlexError): pass
class Merged(OpenAlexError):
    def __init__(self, requested, survivor):
        super().__init__(f"{requested} was merged into {survivor}; update your key")
        self.requested, self.survivor = requested, survivor

# ---- the key never leaves api.openalex.org and never appears in a message ----
def _key():
    k = os.environ.get("OPENALEX_API_KEY") or None
    if k is not None and not re.fullmatch(r"[A-Za-z0-9_\-]{8,200}", k):
        raise OpenAlexError("OPENALEX_API_KEY is set but is not a key (letters, digits, - and _ only)")
    return k

def _scrub(text):
    k = os.environ.get("OPENALEX_API_KEY")
    text = re.sub(r"(api_key=)[^&\s]*", r"\1***", str(text), flags=re.I)
    return text.replace(k, "***") if k else text

class _NoKeyOffHost(urllib.request.HTTPRedirectHandler):
    """Never follow a redirect off https; keep the key only on https://api.openalex.org."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        target = urllib.parse.urlsplit(newurl)
        if target.scheme != "https":
            raise OpenAlexError(f"refused a redirect to {target.scheme}://{target.hostname}")
        new = super().redirect_request(req, fp, code, msg, headers, newurl)
        if new is not None and target.hostname != API_HOST:
            new.remove_header("Authorization")
        return new

_OPENER = urllib.request.build_opener(_NoKeyOffHost)

def _open(req, timeout):
    return _OPENER.open(req, timeout=timeout)

def _media(ctype):
    return (ctype or "").split(";", 1)[0].strip().lower()

def _strict_json(raw):
    def pairs(kv):
        keys = [k for k, _ in kv]
        if len(keys) != len(set(keys)):
            raise OpenAlexError("duplicate keys in JSON reply")
        return dict(kv)
    def bad_constant(c):
        raise OpenAlexError(f"non-finite number {c} in JSON reply")
    try:
        return json.loads(raw.decode("utf-8"), object_pairs_hook=pairs, parse_constant=bad_constant)
    except (UnicodeDecodeError, ValueError) as e:
        raise OpenAlexError(f"reply is not valid JSON: {e}") from None

# ---- identifiers ------------------------------------------------------------
def oa_key(x):
    """'https://openalex.org/W123' / 'w123' -> 'W123'. Anything else raises."""
    s = str(x).strip()
    s = re.sub(r"^https?://(api\.)?openalex\.org/(\w+/)?", "", s, flags=re.I)
    if not re.fullmatch(r"[WASITPFG][0-9]+", s, flags=re.I):
        raise ValueError(f"not an OpenAlex id: {x!r}")
    return s.upper()

_DOI_PREFIX = r"^(https?://(dx\.)?doi\.org/|doi:)"

def norm_doi(x):
    """Bare, 'doi:' or https://doi.org/ DOI -> lowercase bare DOI; refuses non-DOIs.

    A resolver link is percent-decoded once, so %3C in a link and < in a bare DOI agree.
    """
    s = str(x).strip()
    if re.match(r"^https?://", s, re.I):
        s = urllib.parse.unquote(s)
    s = re.sub(_DOI_PREFIX, "", s, flags=re.I).strip()
    if not re.fullmatch(r"10\.\d{4,9}/\S+", s):
        raise ValueError(f"not a DOI: {x!r}")
    return s.lower()

def _orcid(x):
    m = re.fullmatch(r"(?:https?://orcid\.org/|orcid:)?(\d{4}-\d{4}-\d{4}-\d{3}[\dX])", str(x or "").strip(), re.I)
    return m.group(1).upper() if m else None

def _ror(x):
    m = re.fullmatch(r"(?:https?://ror\.org/|ror:)?(0[a-z0-9]{6}\d{2})", str(x or "").strip(), re.I)
    return m.group(1).lower() if m else None

# ---- HTTP -------------------------------------------------------------------
def _request(path, params=None, tries=4):
    params = dict(params or {})
    if any(str(k).lower() in ("api_key", "api-key") for k in params):
        raise ValueError("never put the key in a URL: set OPENALEX_API_KEY and it goes in a header")
    url = f"{API}/{path.lstrip('/')}"
    if params:
        url += "?" + urllib.parse.urlencode(params, safe=":|,*")
    headers = {"User-Agent": UA, "Accept": "application/json"}
    key = _key()
    if key:
        headers["Authorization"] = f"Bearer {key}"
    last = None
    for attempt in range(tries):
        retry_after = None
        try:
            with _open(urllib.request.Request(url, headers=headers), timeout=60) as r:
                status, ctype, raw = r.status, r.headers.get("Content-Type", ""), r.read(50_000_000)
        except urllib.error.HTTPError as e:
            status, ctype, raw = e.code, e.headers.get("Content-Type", ""), e.read(1_000_000)
            retry_after = e.headers.get("Retry-After")
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            last = OpenAlexError(_scrub(f"network error on {url}: {e}"))
            time.sleep(2 ** attempt)
            continue
        if _media(ctype) != "application/json":
            raise OpenAlexError(_scrub(f"HTTP {status} with {_media(ctype) or 'no content type'} from {url}"))
        body = _strict_json(raw)
        if not isinstance(body, dict):
            raise OpenAlexError(f"HTTP {status}: reply is not a JSON object")
        said = _scrub(f"{body.get('error')}: {body.get('message')}")
        if status == 200:
            if "error" in body:
                raise OpenAlexError(f"HTTP 200 carrying an error: {said}")
            return body
        reason = body.get("reason")
        if status == 429 and reason == "requests_per_second":
            try:
                wait = float(retry_after or 1)
            except ValueError:
                raise OpenAlexError(f"429 with an unreadable Retry-After") from None
            if not 0 <= wait <= 10:
                raise OpenAlexError(f"429 asks for a {wait}s wait")
            last = RateLimited(f"still rate-limited after {tries} tries")
            time.sleep(wait)
            continue
        if status == 429 and reason == "daily_budget":
            raise BudgetExhausted("today's API budget is spent (keyless: $0.10 a day shared by your network); "
                                  "wait for midnight UTC or set OPENALEX_API_KEY")
        if status == 429:
            raise RateLimited(f"HTTP 429: {said}")
        if status == 401:
            raise NeedsKey(f"HTTP 401: {said}")
        if status in (500, 502, 503, 504):
            last = OpenAlexError(_scrub(f"HTTP {status} ({body.get('reason') or body.get('error')}) on {url}"))
            try:
                time.sleep(float(retry_after) if (status == 503 and retry_after) else 2 ** attempt)
            except ValueError:
                time.sleep(2 ** attempt)
            continue
        e = OpenAlexError(f"HTTP {status}: {said}")
        e.status, e.body = status, body
        raise e
    raise last

# ---- single records (free) ----------------------------------------------------
_LABEL = {"works": "Work", "authors": "Author", "institutions": "Institution", "sources": "Source",
          "topics": "Topic", "publishers": "Publisher", "funders": "Funder", "awards": "Award"}

def get(entity, ident, select=None):
    """One record by OpenAlex id, DOI (bare, doi: or https://doi.org/), pmid:, orcid: or ror:. Free.

    NotFound only for OpenAlex's exact JSON 404 naming this id. A merged id raises
    Merged with the surviving id. An external id must come back on the record.
    """
    if entity not in _LABEL:
        raise ValueError(f"unknown entity {entity!r}")
    s = str(ident).strip()
    low = s.lower()
    if re.match(_DOI_PREFIX, s, re.I) or low.startswith("10."):
        scheme = "doi"
        if entity != "works":
            raise ValueError("DOI lookups are for works")
        want = norm_doi(s); path_id = "doi:" + want
    elif low.startswith("pmid:"):
        scheme = "pmid"; want = s.split(":", 1)[1].strip()
        if entity != "works" or not want.isdigit():
            raise ValueError(f"not a work PMID: {s!r}")
        path_id = "pmid:" + want
    elif low.startswith("orcid:") or "orcid.org/" in low:
        scheme = "orcid"; want = _orcid(s)
        if entity != "authors" or want is None:
            raise ValueError(f"not an author ORCID: {s!r}")
        path_id = "orcid:" + want
    elif low.startswith("ror:") or "ror.org/" in low:
        scheme = "ror"; want = _ror(s)
        if entity != "institutions" or want is None:
            raise ValueError(f"not an institution ROR id: {s!r}")
        path_id = "ror:" + want
    else:
        scheme = None; want = path_id = oa_key(s)
        if KINDS[want[0]] != entity:
            raise ValueError(f"{want} is not a {entity} id")
    # select= trims the reply; an external-id lookup keeps the full record so the
    # identity check can see the id it needs (single lookups are free either way)
    params = {"select": ",".join(sorted(set(select) | {"id"}))} if (select and scheme is None) else {}
    try:
        rec = _request(f"{entity}/{urllib.parse.quote(path_id, safe=':/')}", params)
    except OpenAlexError as e:
        if getattr(e, "status", None) == 404 and e.body == {
                "error": "Not Found", "message": f"{_LABEL[entity]} {path_id} not found"}:
            raise NotFound(f"no {entity[:-1]} {path_id} in OpenAlex") from None
        raise
    got = oa_key(_field(rec, "id"))
    if KINDS[got[0]] != entity:
        raise IdentityMismatch(f"asked {entity} for {path_id}, got {got}")
    if scheme is None:
        if got != want:
            raise Merged(want, got)
    elif scheme == "doi":
        if rec.get("doi") is None or norm_doi(rec["doi"]) != want:
            raise IdentityMismatch(f"asked for doi {want}, got {got} with doi {rec.get('doi')}")
    elif scheme == "pmid":
        pm = (rec.get("ids") or {}).get("pmid") or ""
        if pm.rstrip("/").rsplit("/", 1)[-1] != want:
            raise IdentityMismatch(f"asked for pmid {want}, got {got} with pmid {pm or None}")
    elif scheme == "orcid":
        seen = {_orcid(o) for o in [rec.get("orcid")] + list(rec.get("observed_orcids") or [])}
        if want not in seen:
            raise IdentityMismatch(f"asked for orcid {want}, got {got}")
    elif scheme == "ror":
        if _ror(rec.get("ror")) != want:
            raise IdentityMismatch(f"asked for ror {want}, got {got} with ror {rec.get('ror')}")
    return rec

def _field(rec, name):
    if not isinstance(rec, dict) or name not in rec or rec[name] in (None, ""):
        raise OpenAlexError(f"record without {name!r}")
    return rec[name]

# ---- lists -------------------------------------------------------------------
def _meta_count(body):
    meta = body.get("meta")
    if not isinstance(meta, dict) or type(meta.get("count")) is not int or meta["count"] < 0:
        raise OpenAlexError("reply without an integer meta.count")
    if not isinstance(body.get("results"), list):
        raise OpenAlexError("reply without a results list")
    return meta["count"]

def count(entity, filter=None, search=None, **extra):
    """Exact meta.count for a query. One credit (ten for a search)."""
    p = {**extra, "per_page": 1, "select": "id"}
    if filter: p["filter"] = filter
    if search: p["search"] = search
    return _meta_count(_request(entity, p))

def list_all(entity, filter=None, search=None, select=None, sort=None, per_page=PER_PAGE, **extra):
    """Every record a query matches: exactly meta.count of them, no id twice.

    Keyless, OpenAlex serves the first 10,000 results only; past that this raises
    NeedsKey before a second page. With OPENALEX_API_KEY set it uses cursor paging.
    A search must be sorted (relevance order shifts between requests).
    """
    if type(per_page) is not int or not 1 <= per_page <= PER_PAGE:
        raise ValueError(f"per_page must be 1..{PER_PAGE}")
    p = {**extra, "per_page": per_page}
    if filter: p["filter"] = filter
    if search:
        if not sort:
            raise ValueError("give sort= with search=: relevance order can repeat or skip across pages")
        p["search"] = search
    if sort: p["sort"] = sort
    if select: p["select"] = ",".join(sorted(set(select) | {"id"}))
    out, seen, total = [], set(), None
    cursor = "*" if _key() else None
    page = 1
    while True:
        body = _request(entity, dict(p, cursor=cursor) if cursor else dict(p, page=page))
        n = _meta_count(body)
        if total is None:
            total = n
            if not _key() and total > BASIC_LIMIT:
                raise NeedsKey(f"{total:,} results; keyless paging stops at {BASIC_LIMIT:,}. "
                               "Set OPENALEX_API_KEY, narrow the query, or use the snapshot")
        elif n != total:
            raise OpenAlexError(f"count changed mid-walk: {total} then {n}")
        rows = body["results"]
        expect = min(per_page, total - len(out))
        if len(rows) != expect:
            raise OpenAlexError(f"page {page} has {len(rows)} rows, expected {expect} "
                                f"({len(out)} of {total} so far)")
        for r in rows:
            rid = oa_key(_field(r, "id"))
            if KINDS[rid[0]] != entity:
                raise OpenAlexError(f"{rid} in a {entity} list")
            if rid in seen:
                raise OpenAlexError(f"{rid} returned twice: the data or order shifted between pages; rerun")
            seen.add(rid); out.append(r)
        if len(out) == total:
            return out
        page += 1
        if cursor:
            cursor = body["meta"].get("next_cursor")
            if not cursor:
                raise OpenAlexError(f"cursor ended after {len(out)} of {total}")

def group_by(entity, field, filter=None, **extra):
    """(counts per value of `field`, meta.count).

    The unknown bucket is always requested and keyed "unknown" (OpenAlex keys it -111
    on numeric fields). One page holds up to 200 groups; more need cursor paging, and
    following a cursor needs OPENALEX_API_KEY, so keyless this raises NeedsKey.
    On a single-valued field the counts sum to meta.count.
    """
    p = {**extra, "group_by": f"{field}:include_unknown"}
    if filter: p["filter"] = filter
    out, total, cursor = {}, None, "*" if _key() else None
    while True:
        body = _request(entity, dict(p, cursor=cursor) if cursor else p)
        groups, meta = body.get("group_by"), body.get("meta")
        if not isinstance(groups, list) or not isinstance(meta, dict) \
                or type(meta.get("groups_count")) is not int or type(meta.get("count")) is not int:
            raise OpenAlexError("group_by reply without groups, groups_count and count")
        if total is not None and meta["count"] != total:
            raise OpenAlexError("count changed between group pages")
        total = meta["count"]
        if len(groups) != meta["groups_count"]:
            raise OpenAlexError(f"groups_count {meta['groups_count']} but {len(groups)} groups returned")
        for g in groups:
            if not isinstance(g, dict) or type(g.get("count")) is not int or not isinstance(g.get("key"), str):
                raise OpenAlexError(f"malformed group {g!r}")
            k = "unknown" if g["key"] in ("-111", "-111.0") else g["key"]
            if k in out:
                raise OpenAlexError(f"group {k!r} twice")
            out[k] = g["count"]
        nxt = meta.get("next_cursor")
        if not groups and (nxt or total > 0):
            raise OpenAlexError(f"empty group page with count {total}" + (" and a cursor" if nxt else ""))
        if not nxt:
            return out, total
        if not cursor:
            raise NeedsKey(f"more than {len(groups)} groups: the rest need cursor paging, "
                           "which needs OPENALEX_API_KEY")
        cursor = nxt

def get_many(entity, keys, select=None):
    """Records for many OpenAlex ids, 100 per list call.

    Returns (found, merged, missing). An id the list call doesn't return is settled
    with a free single lookup: works outside the default list view (expansion corpus,
    components, pulled works) come back that way and are kept in found; merged ids go
    to merged with their survivor; ids OpenAlex doesn't have go to missing.
    """
    want = []
    for k in keys:
        k = oa_key(k)
        if KINDS[k[0]] != entity:
            raise ValueError(f"{k} is not a {entity} id")
        if k not in want:
            want.append(k)
    found, merged, missing = {}, {}, []
    for i in range(0, len(want), PER_PAGE):
        chunk = want[i:i + PER_PAGE]
        for r in list_all(entity, filter="ids.openalex:" + "|".join(chunk), select=select):
            k = oa_key(r["id"])
            if k in chunk:
                found[k] = r
        for k in chunk:
            if k in found:
                continue
            try:
                found[k] = get(entity, k, select=select)
            except Merged as m:
                merged[k] = m.survivor
            except NotFound:
                missing.append(k)
    return found, merged, missing

def abstract(work):
    """Rebuild a work's abstract from abstract_inverted_index (None if absent)."""
    inv = work.get("abstract_inverted_index")
    if inv is None:
        return None
    pos = {}
    for word, idxs in inv.items():
        for i in idxs:
            if type(i) is not int or i < 0 or i in pos:
                raise OpenAlexError(f"bad inverted index position {i!r}")
            pos[i] = word
    if sorted(pos) != list(range(len(pos))):
        raise OpenAlexError("inverted index has gaps")
    return " ".join(pos[i] for i in range(len(pos)))

# ---- snapshot (free, quarterly, CC0) -------------------------------------------
def _fetch_bytes(url, limit):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with _open(req, timeout=120) as r:
            n = r.headers.get("Content-Length")
            if r.status != 200 or n is None or not n.isdigit() or int(n) > limit:
                raise OpenAlexError(f"{url}: status {r.status}, Content-Length {n}, limit {limit}")
            return r.read(int(n) + 1)
    except urllib.error.HTTPError as e:
        raise OpenAlexError(f"{url}: HTTP {e.code}") from None
    except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
        raise OpenAlexError(f"{url}: {e}") from None

def snapshot_manifest(entity, fmt="jsonl"):
    """(manifest, sha256 of its bytes). Each part needs an integer size and record count."""
    raw = _fetch_bytes(f"{SNAPSHOT}/data/{fmt}/{entity}/manifest.json", 50_000_000)
    m = _strict_json(raw)
    ok = (isinstance(m, dict) and m.get("entity") == entity and m.get("format") == fmt
          and re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(m.get("date")))
          and type(m.get("record_count")) is int and isinstance(m.get("files"), list) and m["files"])
    if ok:
        for f in m["files"]:
            meta = f.get("meta") if isinstance(f, dict) else None
            if not (isinstance(meta, dict) and isinstance(f.get("url"), str)
                    and f["url"].startswith(f"s3://openalex/data/{fmt}/{entity}/")
                    and type(meta.get("content_length")) is int and meta["content_length"] > 0
                    and type(meta.get("record_count")) is int and meta["record_count"] >= 0):
                ok = False
    if not ok:
        raise OpenAlexError(f"malformed {entity} manifest")
    if sum(f["meta"]["record_count"] for f in m["files"]) != m["record_count"]:
        raise OpenAlexError("manifest record counts do not add up")
    return m, hashlib.sha256(raw).hexdigest()

def snapshot_entity(entity, dest, max_bytes=100_000_000):
    """Download one small snapshot entity, verified, as dest/<entity>-<release>.jsonl.gz.

    Each part must match the manifest's byte size and record count and parse line by
    line; the records are written out again as one gzip with one record per line. The
    manifest is read again afterwards and must be byte-identical (no mixed releases).
    OpenAlex publishes no checksums, so the sidecar records the sha256 we measured.
    """
    m, msha = snapshot_manifest(entity)
    size = sum(f["meta"]["content_length"] for f in m["files"])
    if size > max_bytes:
        raise OpenAlexError(f"{entity} is {size:,} bytes, over max_bytes {max_bytes:,}")
    os.makedirs(dest, exist_ok=True)
    final = os.path.join(dest, f"{entity}-{m['date']}.jsonl.gz")
    side = final + ".json"
    if os.path.exists(final) and os.path.exists(side):
        try:
            meta = json.load(open(side))
        except ValueError:
            meta = {}
        if (meta.get("manifest_sha256") == msha and os.path.getsize(final) == meta.get("size")
                and hashlib.sha256(open(final, "rb").read()).hexdigest() == meta.get("sha256")):
            return final, meta
    fd, tmp = tempfile.mkstemp(dir=dest, prefix=f".{entity}-", suffix=".part")
    os.close(fd)
    ids, records = set(), []
    try:
        for f in m["files"]:
            url = f["url"].replace("s3://openalex/", SNAPSHOT + "/")
            raw = _fetch_bytes(url, f["meta"]["content_length"])
            if len(raw) != f["meta"]["content_length"]:
                raise OpenAlexError(f"{url}: {len(raw)} bytes, manifest says {f['meta']['content_length']}")
            try:
                text = gzip.decompress(raw).decode("utf-8")
            except (OSError, EOFError, zlib.error, UnicodeDecodeError) as e:
                raise OpenAlexError(f"{url}: not a readable gzip file ({e})") from None
            lines = [ln for ln in text.split("\n") if ln.strip()]
            if len(lines) != f["meta"]["record_count"]:
                raise OpenAlexError(f"{url}: {len(lines)} records, manifest says {f['meta']['record_count']}")
            for line in lines:
                rid = _field(_strict_json(line.encode()), "id")
                if rid in ids:
                    raise OpenAlexError(f"{rid} appears twice in the snapshot")
                ids.add(rid)
                records.append(line.strip() + "\n")
        with open(tmp, "wb") as out:      # mtime=0: the same records give the same bytes
            out.write(gzip.compress("".join(records).encode("utf-8"), mtime=0))
        m2, msha2 = snapshot_manifest(entity)
        if msha2 != msha:
            raise OpenAlexError("the snapshot manifest changed during the download; run again")
        data = open(tmp, "rb").read()
        meta = {"entity": entity, "release": m["date"], "records": len(ids), "size": len(data),
                "sha256": hashlib.sha256(data).hexdigest(), "manifest_sha256": msha,
                "source": f"{SNAPSHOT}/data/jsonl/{entity}/manifest.json"}
        os.replace(tmp, final)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise
    fd, stmp = tempfile.mkstemp(dir=dest, suffix=".json")
    with os.fdopen(fd, "w") as s:
        json.dump(meta, s, indent=1)
    os.replace(stmp, side)
    return final, meta

def read_snapshot(path):
    with gzip.open(path, "rt", encoding="utf-8") as f:
        for line in f:
            if line.strip():
                yield _strict_json(line.encode())
PYHELPER_EOF
python3 -c "import openalex_helper; print('ok')"
```

## Look up a record

```python
import openalex_helper as oa

w = oa.get("works", "doi:10.7717/PeerJ.4375")              # DOI case and prefix don't matter
print(oa.oa_key(w["id"]), w["publication_year"], w["type"], "|", w["display_name"][:60])
print("  pmid", w["ids"].get("pmid"), "| refs", w["referenced_works_count"],
      "| cited_by_count", w["cited_by_count"], "| retracted", w["is_retracted"])
print("  abstract:", oa.abstract(w)[:90], "...")
a = oa.get("authors", "orcid:0000-0001-6187-6610")
print(oa.oa_key(a["id"]), a["display_name"], "|", a["works_count"], "works")
i = oa.get("institutions", "ror:00py81415")
print(oa.oa_key(i["id"]), i["display_name"], i["country_code"], i["type"])
for bad in ["W99999999999", "W10106787"]:
    try:
        oa.get("works", bad)
    except oa.NotFound as e:
        print("NotFound:", e)
    except oa.Merged as e:
        print("Merged:", e.requested, "->", e.survivor)
```

Output on 2026-12-15:

```text
W2741809807 2018 article | The state of OA: a large-scale analysis of the prevalence an
  pmid https://pubmed.ncbi.nlm.nih.gov/29456894 | refs 42 | cited_by_count 1855 | retracted False
  abstract: Despite growing interest in Open Access (OA) to scholarly literature, there is an unmet ne ...
A5023888391 Jason R Priem | 50 works
I170897317 Duke University US education
NotFound: no work W99999999999 in OpenAlex
Merged: W10106787 -> W7165222585
```

Single lookups are free. `get(entity, id, select=[...])` trims the reply when you pass an
OpenAlex id. A lookup by `doi:`, `pmid:`, `orcid:` or `ror:` keeps the full record so the
identity check can see the external id.

## Who cites a paper

```python
import collections
import openalex_helper as oa

citing = oa.list_all("works", filter="cites:W2741809807",
                     select=["doi", "publication_year", "type"], sort="publication_date:desc")
by_year, total = oa.group_by("works", "publication_year", filter="cites:W2741809807")
print(len(citing), "citing works listed |", total, "by group_by |",
      oa.count("works", filter="cites:W2741809807", corpus="all"), "with corpus=all")
print("cited_by_count on the record:", oa.get("works", "W2741809807")["cited_by_count"])
print("by year:", dict(sorted(by_year.items())))
print("types:", collections.Counter(r["type"] for r in citing).most_common(4))
print("with a DOI:", sum(r["doi"] is not None for r in citing))
```

Output on 2026-12-15:

```text
1728 citing works listed | 1728 by group_by | 1868 with corpus=all
cited_by_count on the record: 1855
by year: {'1996': 1, '2017': 18, '2018': 72, '2019': 178, '2020': 189, '2021': 183, '2022': 178, '2023': 166, '2024': 167, '2025': 218, '2026': 351, 'unknown': 7}
types: [('article', 1150), ('preprint', 93), ('book-chapter', 89), ('dissertation', 72)]
with a DOI: 1587
```

This cost 18 list pages plus three counts, about $0.002. A paper with more than 10,000 citing
works needs `OPENALEX_API_KEY` set, or the snapshot. A work's own references are its
`referenced_works` list; check that its length equals `referenced_works_count`.

## An author's output and collaborators

```python
import openalex_helper as oa

author = "A5023888391"
works = oa.list_all("works", filter=f"authorships.author.id:{author}",
                    select=["doi", "publication_year", "authorships"], sort="publication_date:desc")
print(len(works), "works")
inst, n = oa.group_by("works", "authorships.institutions.lineage", filter=f"authorships.author.id:{author}")
names = {k: oa.get("institutions", k)["display_name"] for k in sorted(inst, key=inst.get, reverse=True)[:5]
         if k != "unknown"}
for k, name in names.items():
    print(f"  {inst[k]:>3}  {oa.oa_key(k)}  {name}")
coauthors = {}
for w in works:
    for au in w["authorships"]:
        aid = au["author"]["id"]
        if aid and oa.oa_key(aid) != author:
            coauthors[oa.oa_key(aid)] = au["author"]["display_name"]
print(len(coauthors), "distinct co-author ids")
```

Output on 2026-12-15:

```text
47 works
   16  I4200000001  OpenAlex
   14  I114027177  University of North Carolina at Chapel Hill
    5  I70931966  Université de Montréal
    2  I130217899  Åbo Akademi University
66 distinct co-author ids
```

Find an author by ORCID (`get("authors", "orcid:…")`), never by name: names are shared, and
an author profile is OpenAlex's match of printed names to a person. `institutions.lineage`
counts a work once for an institution and once for each parent it belongs to.

## Resolve many ids at once

```python
import openalex_helper as oa

found, merged, missing = oa.get_many("works", ["W2741809807", "https://openalex.org/W10106787",
                                               "w2100837269", "W99999999999"],
                                     select=["doi", "publication_year"])
for k, r in found.items():
    print("found  ", k, r["doi"], r["publication_year"])
print("merged ", merged)
print("missing", missing)
```

Output on 2026-12-15:

```text
found   W2100837269 https://doi.org/10.1038/227680a0 1970
found   W2741809807 https://doi.org/10.7717/peerj.4375 2018
merged  {'W10106787': 'W7165222585'}
missing ['W99999999999']
```

`get_many` asks for 100 ids per list call (one credit each). An id that doesn't come back is
settled with a free single lookup. Works outside the default list view (the expansion corpus,
components of other works, pulled works) come back that way and are kept in `found`; a merged id
goes to `merged` with its survivor and an unknown id to `missing`, so nothing is dropped. For many DOIs, call `get("works", "doi:…")` for each; single lookups are free.

## Get the files

The snapshot is the whole database as gzipped JSON lines, one record per line in the same shape
as an API reply, in a public bucket. It is free, CC0 and released quarterly (the second
Wednesday of January, April, July and October); each release replaces the files in place, so
an old release can't be fetched again. OpenAlex publishes no checksums. `snapshot_entity`
refuses an entity whose parts add up to more than `max_bytes`, then checks each part against
the manifest's byte size and record count and parses it line by line. It refuses a repeated
id, writes the records out again as one gzip file with one record per line (so a part with no
final newline can't run two records together), reads the manifest again afterwards and requires
it to be byte-identical, and only then moves the file into place. The sidecar records the
release, the size and the SHA-256 it measured.

```python
import collections
import openalex_helper as oa

path, meta = oa.snapshot_entity("topics", "openalex-cache")
print(meta["release"], meta["records"], "topics |", meta["size"], "bytes | sha256", meta["sha256"][:16])
topics = list(oa.read_snapshot(path))
print(collections.Counter(t["domain"]["display_name"] for t in topics).most_common())
print(len({t["field"]["id"] for t in topics}), "fields,", len({t["subfield"]["id"] for t in topics}), "subfields")
```

Output on 2026-12-15:

```text
2026-10-14 4516 topics | 7010464 bytes | sha256 0a30df9666d6fb58
[('Physical Sciences', 1571), ('Social Sciences', 1487), ('Health Sciences', 844), ('Life Sciences', 614)]
26 fields, 252 subfields
```

Works (hundreds of GB) and authors are too large for this helper; use
`aws s3 sync s3://openalex/data/jsonl/works/ … --no-sign-request` and read the manifest the same
way.

## Joining to other skills

- Join works on the normalised DOI (`norm_doi`) or on the OpenAlex id (`oa_key`); join
  PubMed records (`pubmed`, `europe-pmc`) on PMID via `get("works", "pmid:…")`. Never join on
  titles: they are not unique, and punctuation and case vary between sources.
- Join authors on ORCID and institutions on ROR.
- Before a join on stored OpenAlex ids, re-check them: a merged id raises `Merged` with its
  survivor.
- Datasets with DOIs (Zenodo, Dryad, DataCite) are mostly in the expansion corpus; add
  `corpus="all"` to find them.

## Try it

Writes the helper into a fresh directory, checks live records with durable values, then feeds
the helper broken replies. Uses about $0.003 of the keyless daily budget.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > openalex_helper.py <<'PYHELPER_EOF'
"""OpenAlex REST API and snapshot helper (standard library only).

Keyless by default. If OPENALEX_API_KEY is set it is sent as a bearer token to
api.openalex.org only, and never printed. Nothing here creates a key.
"""
import gzip, hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request, zlib

API_HOST = "api.openalex.org"
API = f"https://{API_HOST}"
SNAPSHOT = "https://openalex.s3.amazonaws.com"
UA = "heurekaskills-openalex/1.0"
KINDS = {"W": "works", "A": "authors", "S": "sources", "I": "institutions",
         "T": "topics", "P": "publishers", "F": "funders", "G": "awards"}
BASIC_LIMIT = 10_000          # keyless: page * per_page may not exceed this
PER_PAGE = 100                # the documented supported maximum

class OpenAlexError(Exception): pass
class NotFound(OpenAlexError): pass
class NeedsKey(OpenAlexError): pass
class BudgetExhausted(OpenAlexError): pass
class RateLimited(OpenAlexError): pass
class IdentityMismatch(OpenAlexError): pass
class Merged(OpenAlexError):
    def __init__(self, requested, survivor):
        super().__init__(f"{requested} was merged into {survivor}; update your key")
        self.requested, self.survivor = requested, survivor

# ---- the key never leaves api.openalex.org and never appears in a message ----
def _key():
    k = os.environ.get("OPENALEX_API_KEY") or None
    if k is not None and not re.fullmatch(r"[A-Za-z0-9_\-]{8,200}", k):
        raise OpenAlexError("OPENALEX_API_KEY is set but is not a key (letters, digits, - and _ only)")
    return k

def _scrub(text):
    k = os.environ.get("OPENALEX_API_KEY")
    text = re.sub(r"(api_key=)[^&\s]*", r"\1***", str(text), flags=re.I)
    return text.replace(k, "***") if k else text

class _NoKeyOffHost(urllib.request.HTTPRedirectHandler):
    """Never follow a redirect off https; keep the key only on https://api.openalex.org."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        target = urllib.parse.urlsplit(newurl)
        if target.scheme != "https":
            raise OpenAlexError(f"refused a redirect to {target.scheme}://{target.hostname}")
        new = super().redirect_request(req, fp, code, msg, headers, newurl)
        if new is not None and target.hostname != API_HOST:
            new.remove_header("Authorization")
        return new

_OPENER = urllib.request.build_opener(_NoKeyOffHost)

def _open(req, timeout):
    return _OPENER.open(req, timeout=timeout)

def _media(ctype):
    return (ctype or "").split(";", 1)[0].strip().lower()

def _strict_json(raw):
    def pairs(kv):
        keys = [k for k, _ in kv]
        if len(keys) != len(set(keys)):
            raise OpenAlexError("duplicate keys in JSON reply")
        return dict(kv)
    def bad_constant(c):
        raise OpenAlexError(f"non-finite number {c} in JSON reply")
    try:
        return json.loads(raw.decode("utf-8"), object_pairs_hook=pairs, parse_constant=bad_constant)
    except (UnicodeDecodeError, ValueError) as e:
        raise OpenAlexError(f"reply is not valid JSON: {e}") from None

# ---- identifiers ------------------------------------------------------------
def oa_key(x):
    """'https://openalex.org/W123' / 'w123' -> 'W123'. Anything else raises."""
    s = str(x).strip()
    s = re.sub(r"^https?://(api\.)?openalex\.org/(\w+/)?", "", s, flags=re.I)
    if not re.fullmatch(r"[WASITPFG][0-9]+", s, flags=re.I):
        raise ValueError(f"not an OpenAlex id: {x!r}")
    return s.upper()

_DOI_PREFIX = r"^(https?://(dx\.)?doi\.org/|doi:)"

def norm_doi(x):
    """Bare, 'doi:' or https://doi.org/ DOI -> lowercase bare DOI; refuses non-DOIs.

    A resolver link is percent-decoded once, so %3C in a link and < in a bare DOI agree.
    """
    s = str(x).strip()
    if re.match(r"^https?://", s, re.I):
        s = urllib.parse.unquote(s)
    s = re.sub(_DOI_PREFIX, "", s, flags=re.I).strip()
    if not re.fullmatch(r"10\.\d{4,9}/\S+", s):
        raise ValueError(f"not a DOI: {x!r}")
    return s.lower()

def _orcid(x):
    m = re.fullmatch(r"(?:https?://orcid\.org/|orcid:)?(\d{4}-\d{4}-\d{4}-\d{3}[\dX])", str(x or "").strip(), re.I)
    return m.group(1).upper() if m else None

def _ror(x):
    m = re.fullmatch(r"(?:https?://ror\.org/|ror:)?(0[a-z0-9]{6}\d{2})", str(x or "").strip(), re.I)
    return m.group(1).lower() if m else None

# ---- HTTP -------------------------------------------------------------------
def _request(path, params=None, tries=4):
    params = dict(params or {})
    if any(str(k).lower() in ("api_key", "api-key") for k in params):
        raise ValueError("never put the key in a URL: set OPENALEX_API_KEY and it goes in a header")
    url = f"{API}/{path.lstrip('/')}"
    if params:
        url += "?" + urllib.parse.urlencode(params, safe=":|,*")
    headers = {"User-Agent": UA, "Accept": "application/json"}
    key = _key()
    if key:
        headers["Authorization"] = f"Bearer {key}"
    last = None
    for attempt in range(tries):
        retry_after = None
        try:
            with _open(urllib.request.Request(url, headers=headers), timeout=60) as r:
                status, ctype, raw = r.status, r.headers.get("Content-Type", ""), r.read(50_000_000)
        except urllib.error.HTTPError as e:
            status, ctype, raw = e.code, e.headers.get("Content-Type", ""), e.read(1_000_000)
            retry_after = e.headers.get("Retry-After")
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            last = OpenAlexError(_scrub(f"network error on {url}: {e}"))
            time.sleep(2 ** attempt)
            continue
        if _media(ctype) != "application/json":
            raise OpenAlexError(_scrub(f"HTTP {status} with {_media(ctype) or 'no content type'} from {url}"))
        body = _strict_json(raw)
        if not isinstance(body, dict):
            raise OpenAlexError(f"HTTP {status}: reply is not a JSON object")
        said = _scrub(f"{body.get('error')}: {body.get('message')}")
        if status == 200:
            if "error" in body:
                raise OpenAlexError(f"HTTP 200 carrying an error: {said}")
            return body
        reason = body.get("reason")
        if status == 429 and reason == "requests_per_second":
            try:
                wait = float(retry_after or 1)
            except ValueError:
                raise OpenAlexError(f"429 with an unreadable Retry-After") from None
            if not 0 <= wait <= 10:
                raise OpenAlexError(f"429 asks for a {wait}s wait")
            last = RateLimited(f"still rate-limited after {tries} tries")
            time.sleep(wait)
            continue
        if status == 429 and reason == "daily_budget":
            raise BudgetExhausted("today's API budget is spent (keyless: $0.10 a day shared by your network); "
                                  "wait for midnight UTC or set OPENALEX_API_KEY")
        if status == 429:
            raise RateLimited(f"HTTP 429: {said}")
        if status == 401:
            raise NeedsKey(f"HTTP 401: {said}")
        if status in (500, 502, 503, 504):
            last = OpenAlexError(_scrub(f"HTTP {status} ({body.get('reason') or body.get('error')}) on {url}"))
            try:
                time.sleep(float(retry_after) if (status == 503 and retry_after) else 2 ** attempt)
            except ValueError:
                time.sleep(2 ** attempt)
            continue
        e = OpenAlexError(f"HTTP {status}: {said}")
        e.status, e.body = status, body
        raise e
    raise last

# ---- single records (free) ----------------------------------------------------
_LABEL = {"works": "Work", "authors": "Author", "institutions": "Institution", "sources": "Source",
          "topics": "Topic", "publishers": "Publisher", "funders": "Funder", "awards": "Award"}

def get(entity, ident, select=None):
    """One record by OpenAlex id, DOI (bare, doi: or https://doi.org/), pmid:, orcid: or ror:. Free.

    NotFound only for OpenAlex's exact JSON 404 naming this id. A merged id raises
    Merged with the surviving id. An external id must come back on the record.
    """
    if entity not in _LABEL:
        raise ValueError(f"unknown entity {entity!r}")
    s = str(ident).strip()
    low = s.lower()
    if re.match(_DOI_PREFIX, s, re.I) or low.startswith("10."):
        scheme = "doi"
        if entity != "works":
            raise ValueError("DOI lookups are for works")
        want = norm_doi(s); path_id = "doi:" + want
    elif low.startswith("pmid:"):
        scheme = "pmid"; want = s.split(":", 1)[1].strip()
        if entity != "works" or not want.isdigit():
            raise ValueError(f"not a work PMID: {s!r}")
        path_id = "pmid:" + want
    elif low.startswith("orcid:") or "orcid.org/" in low:
        scheme = "orcid"; want = _orcid(s)
        if entity != "authors" or want is None:
            raise ValueError(f"not an author ORCID: {s!r}")
        path_id = "orcid:" + want
    elif low.startswith("ror:") or "ror.org/" in low:
        scheme = "ror"; want = _ror(s)
        if entity != "institutions" or want is None:
            raise ValueError(f"not an institution ROR id: {s!r}")
        path_id = "ror:" + want
    else:
        scheme = None; want = path_id = oa_key(s)
        if KINDS[want[0]] != entity:
            raise ValueError(f"{want} is not a {entity} id")
    # select= trims the reply; an external-id lookup keeps the full record so the
    # identity check can see the id it needs (single lookups are free either way)
    params = {"select": ",".join(sorted(set(select) | {"id"}))} if (select and scheme is None) else {}
    try:
        rec = _request(f"{entity}/{urllib.parse.quote(path_id, safe=':/')}", params)
    except OpenAlexError as e:
        if getattr(e, "status", None) == 404 and e.body == {
                "error": "Not Found", "message": f"{_LABEL[entity]} {path_id} not found"}:
            raise NotFound(f"no {entity[:-1]} {path_id} in OpenAlex") from None
        raise
    got = oa_key(_field(rec, "id"))
    if KINDS[got[0]] != entity:
        raise IdentityMismatch(f"asked {entity} for {path_id}, got {got}")
    if scheme is None:
        if got != want:
            raise Merged(want, got)
    elif scheme == "doi":
        if rec.get("doi") is None or norm_doi(rec["doi"]) != want:
            raise IdentityMismatch(f"asked for doi {want}, got {got} with doi {rec.get('doi')}")
    elif scheme == "pmid":
        pm = (rec.get("ids") or {}).get("pmid") or ""
        if pm.rstrip("/").rsplit("/", 1)[-1] != want:
            raise IdentityMismatch(f"asked for pmid {want}, got {got} with pmid {pm or None}")
    elif scheme == "orcid":
        seen = {_orcid(o) for o in [rec.get("orcid")] + list(rec.get("observed_orcids") or [])}
        if want not in seen:
            raise IdentityMismatch(f"asked for orcid {want}, got {got}")
    elif scheme == "ror":
        if _ror(rec.get("ror")) != want:
            raise IdentityMismatch(f"asked for ror {want}, got {got} with ror {rec.get('ror')}")
    return rec

def _field(rec, name):
    if not isinstance(rec, dict) or name not in rec or rec[name] in (None, ""):
        raise OpenAlexError(f"record without {name!r}")
    return rec[name]

# ---- lists -------------------------------------------------------------------
def _meta_count(body):
    meta = body.get("meta")
    if not isinstance(meta, dict) or type(meta.get("count")) is not int or meta["count"] < 0:
        raise OpenAlexError("reply without an integer meta.count")
    if not isinstance(body.get("results"), list):
        raise OpenAlexError("reply without a results list")
    return meta["count"]

def count(entity, filter=None, search=None, **extra):
    """Exact meta.count for a query. One credit (ten for a search)."""
    p = {**extra, "per_page": 1, "select": "id"}
    if filter: p["filter"] = filter
    if search: p["search"] = search
    return _meta_count(_request(entity, p))

def list_all(entity, filter=None, search=None, select=None, sort=None, per_page=PER_PAGE, **extra):
    """Every record a query matches: exactly meta.count of them, no id twice.

    Keyless, OpenAlex serves the first 10,000 results only; past that this raises
    NeedsKey before a second page. With OPENALEX_API_KEY set it uses cursor paging.
    A search must be sorted (relevance order shifts between requests).
    """
    if type(per_page) is not int or not 1 <= per_page <= PER_PAGE:
        raise ValueError(f"per_page must be 1..{PER_PAGE}")
    p = {**extra, "per_page": per_page}
    if filter: p["filter"] = filter
    if search:
        if not sort:
            raise ValueError("give sort= with search=: relevance order can repeat or skip across pages")
        p["search"] = search
    if sort: p["sort"] = sort
    if select: p["select"] = ",".join(sorted(set(select) | {"id"}))
    out, seen, total = [], set(), None
    cursor = "*" if _key() else None
    page = 1
    while True:
        body = _request(entity, dict(p, cursor=cursor) if cursor else dict(p, page=page))
        n = _meta_count(body)
        if total is None:
            total = n
            if not _key() and total > BASIC_LIMIT:
                raise NeedsKey(f"{total:,} results; keyless paging stops at {BASIC_LIMIT:,}. "
                               "Set OPENALEX_API_KEY, narrow the query, or use the snapshot")
        elif n != total:
            raise OpenAlexError(f"count changed mid-walk: {total} then {n}")
        rows = body["results"]
        expect = min(per_page, total - len(out))
        if len(rows) != expect:
            raise OpenAlexError(f"page {page} has {len(rows)} rows, expected {expect} "
                                f"({len(out)} of {total} so far)")
        for r in rows:
            rid = oa_key(_field(r, "id"))
            if KINDS[rid[0]] != entity:
                raise OpenAlexError(f"{rid} in a {entity} list")
            if rid in seen:
                raise OpenAlexError(f"{rid} returned twice: the data or order shifted between pages; rerun")
            seen.add(rid); out.append(r)
        if len(out) == total:
            return out
        page += 1
        if cursor:
            cursor = body["meta"].get("next_cursor")
            if not cursor:
                raise OpenAlexError(f"cursor ended after {len(out)} of {total}")

def group_by(entity, field, filter=None, **extra):
    """(counts per value of `field`, meta.count).

    The unknown bucket is always requested and keyed "unknown" (OpenAlex keys it -111
    on numeric fields). One page holds up to 200 groups; more need cursor paging, and
    following a cursor needs OPENALEX_API_KEY, so keyless this raises NeedsKey.
    On a single-valued field the counts sum to meta.count.
    """
    p = {**extra, "group_by": f"{field}:include_unknown"}
    if filter: p["filter"] = filter
    out, total, cursor = {}, None, "*" if _key() else None
    while True:
        body = _request(entity, dict(p, cursor=cursor) if cursor else p)
        groups, meta = body.get("group_by"), body.get("meta")
        if not isinstance(groups, list) or not isinstance(meta, dict) \
                or type(meta.get("groups_count")) is not int or type(meta.get("count")) is not int:
            raise OpenAlexError("group_by reply without groups, groups_count and count")
        if total is not None and meta["count"] != total:
            raise OpenAlexError("count changed between group pages")
        total = meta["count"]
        if len(groups) != meta["groups_count"]:
            raise OpenAlexError(f"groups_count {meta['groups_count']} but {len(groups)} groups returned")
        for g in groups:
            if not isinstance(g, dict) or type(g.get("count")) is not int or not isinstance(g.get("key"), str):
                raise OpenAlexError(f"malformed group {g!r}")
            k = "unknown" if g["key"] in ("-111", "-111.0") else g["key"]
            if k in out:
                raise OpenAlexError(f"group {k!r} twice")
            out[k] = g["count"]
        nxt = meta.get("next_cursor")
        if not groups and (nxt or total > 0):
            raise OpenAlexError(f"empty group page with count {total}" + (" and a cursor" if nxt else ""))
        if not nxt:
            return out, total
        if not cursor:
            raise NeedsKey(f"more than {len(groups)} groups: the rest need cursor paging, "
                           "which needs OPENALEX_API_KEY")
        cursor = nxt

def get_many(entity, keys, select=None):
    """Records for many OpenAlex ids, 100 per list call.

    Returns (found, merged, missing). An id the list call doesn't return is settled
    with a free single lookup: works outside the default list view (expansion corpus,
    components, pulled works) come back that way and are kept in found; merged ids go
    to merged with their survivor; ids OpenAlex doesn't have go to missing.
    """
    want = []
    for k in keys:
        k = oa_key(k)
        if KINDS[k[0]] != entity:
            raise ValueError(f"{k} is not a {entity} id")
        if k not in want:
            want.append(k)
    found, merged, missing = {}, {}, []
    for i in range(0, len(want), PER_PAGE):
        chunk = want[i:i + PER_PAGE]
        for r in list_all(entity, filter="ids.openalex:" + "|".join(chunk), select=select):
            k = oa_key(r["id"])
            if k in chunk:
                found[k] = r
        for k in chunk:
            if k in found:
                continue
            try:
                found[k] = get(entity, k, select=select)
            except Merged as m:
                merged[k] = m.survivor
            except NotFound:
                missing.append(k)
    return found, merged, missing

def abstract(work):
    """Rebuild a work's abstract from abstract_inverted_index (None if absent)."""
    inv = work.get("abstract_inverted_index")
    if inv is None:
        return None
    pos = {}
    for word, idxs in inv.items():
        for i in idxs:
            if type(i) is not int or i < 0 or i in pos:
                raise OpenAlexError(f"bad inverted index position {i!r}")
            pos[i] = word
    if sorted(pos) != list(range(len(pos))):
        raise OpenAlexError("inverted index has gaps")
    return " ".join(pos[i] for i in range(len(pos)))

# ---- snapshot (free, quarterly, CC0) -------------------------------------------
def _fetch_bytes(url, limit):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with _open(req, timeout=120) as r:
            n = r.headers.get("Content-Length")
            if r.status != 200 or n is None or not n.isdigit() or int(n) > limit:
                raise OpenAlexError(f"{url}: status {r.status}, Content-Length {n}, limit {limit}")
            return r.read(int(n) + 1)
    except urllib.error.HTTPError as e:
        raise OpenAlexError(f"{url}: HTTP {e.code}") from None
    except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
        raise OpenAlexError(f"{url}: {e}") from None

def snapshot_manifest(entity, fmt="jsonl"):
    """(manifest, sha256 of its bytes). Each part needs an integer size and record count."""
    raw = _fetch_bytes(f"{SNAPSHOT}/data/{fmt}/{entity}/manifest.json", 50_000_000)
    m = _strict_json(raw)
    ok = (isinstance(m, dict) and m.get("entity") == entity and m.get("format") == fmt
          and re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(m.get("date")))
          and type(m.get("record_count")) is int and isinstance(m.get("files"), list) and m["files"])
    if ok:
        for f in m["files"]:
            meta = f.get("meta") if isinstance(f, dict) else None
            if not (isinstance(meta, dict) and isinstance(f.get("url"), str)
                    and f["url"].startswith(f"s3://openalex/data/{fmt}/{entity}/")
                    and type(meta.get("content_length")) is int and meta["content_length"] > 0
                    and type(meta.get("record_count")) is int and meta["record_count"] >= 0):
                ok = False
    if not ok:
        raise OpenAlexError(f"malformed {entity} manifest")
    if sum(f["meta"]["record_count"] for f in m["files"]) != m["record_count"]:
        raise OpenAlexError("manifest record counts do not add up")
    return m, hashlib.sha256(raw).hexdigest()

def snapshot_entity(entity, dest, max_bytes=100_000_000):
    """Download one small snapshot entity, verified, as dest/<entity>-<release>.jsonl.gz.

    Each part must match the manifest's byte size and record count and parse line by
    line; the records are written out again as one gzip with one record per line. The
    manifest is read again afterwards and must be byte-identical (no mixed releases).
    OpenAlex publishes no checksums, so the sidecar records the sha256 we measured.
    """
    m, msha = snapshot_manifest(entity)
    size = sum(f["meta"]["content_length"] for f in m["files"])
    if size > max_bytes:
        raise OpenAlexError(f"{entity} is {size:,} bytes, over max_bytes {max_bytes:,}")
    os.makedirs(dest, exist_ok=True)
    final = os.path.join(dest, f"{entity}-{m['date']}.jsonl.gz")
    side = final + ".json"
    if os.path.exists(final) and os.path.exists(side):
        try:
            meta = json.load(open(side))
        except ValueError:
            meta = {}
        if (meta.get("manifest_sha256") == msha and os.path.getsize(final) == meta.get("size")
                and hashlib.sha256(open(final, "rb").read()).hexdigest() == meta.get("sha256")):
            return final, meta
    fd, tmp = tempfile.mkstemp(dir=dest, prefix=f".{entity}-", suffix=".part")
    os.close(fd)
    ids, records = set(), []
    try:
        for f in m["files"]:
            url = f["url"].replace("s3://openalex/", SNAPSHOT + "/")
            raw = _fetch_bytes(url, f["meta"]["content_length"])
            if len(raw) != f["meta"]["content_length"]:
                raise OpenAlexError(f"{url}: {len(raw)} bytes, manifest says {f['meta']['content_length']}")
            try:
                text = gzip.decompress(raw).decode("utf-8")
            except (OSError, EOFError, zlib.error, UnicodeDecodeError) as e:
                raise OpenAlexError(f"{url}: not a readable gzip file ({e})") from None
            lines = [ln for ln in text.split("\n") if ln.strip()]
            if len(lines) != f["meta"]["record_count"]:
                raise OpenAlexError(f"{url}: {len(lines)} records, manifest says {f['meta']['record_count']}")
            for line in lines:
                rid = _field(_strict_json(line.encode()), "id")
                if rid in ids:
                    raise OpenAlexError(f"{rid} appears twice in the snapshot")
                ids.add(rid)
                records.append(line.strip() + "\n")
        with open(tmp, "wb") as out:      # mtime=0: the same records give the same bytes
            out.write(gzip.compress("".join(records).encode("utf-8"), mtime=0))
        m2, msha2 = snapshot_manifest(entity)
        if msha2 != msha:
            raise OpenAlexError("the snapshot manifest changed during the download; run again")
        data = open(tmp, "rb").read()
        meta = {"entity": entity, "release": m["date"], "records": len(ids), "size": len(data),
                "sha256": hashlib.sha256(data).hexdigest(), "manifest_sha256": msha,
                "source": f"{SNAPSHOT}/data/jsonl/{entity}/manifest.json"}
        os.replace(tmp, final)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise
    fd, stmp = tempfile.mkstemp(dir=dest, suffix=".json")
    with os.fdopen(fd, "w") as s:
        json.dump(meta, s, indent=1)
    os.replace(stmp, side)
    return final, meta

def read_snapshot(path):
    with gzip.open(path, "rt", encoding="utf-8") as f:
        for line in f:
            if line.strip():
                yield _strict_json(line.encode())
PYHELPER_EOF
cat > tryit.py <<'PYTEST_EOF'
import collections, gzip, io, json, os, re, shutil, sys, tempfile, urllib.error, urllib.request
import openalex_helper as oa

ok = lambda msg: print("ok  ", msg)
def must_raise(exc, fn, msg, contains=None):
    try:
        fn()
    except exc as e:
        if contains and contains not in str(e):
            sys.exit(f"FAIL {msg}: raised {type(e).__name__} without {contains!r}: {e}")
        if exc is oa.OpenAlexError and isinstance(e, oa.NotFound):
            sys.exit(f"FAIL {msg}: a failure came back as NotFound")
        ok(msg); return e
    except Exception as e:
        sys.exit(f"FAIL {msg}: raised {type(e).__name__}: {e}")
    sys.exit(f"FAIL {msg}: nothing raised")
def check(cond, msg):
    if not cond:
        sys.exit(f"FAIL {msg}")
    ok(msg)

# ---------- live (keyless; about $0.003 of the shared $0.10 daily budget) ----------
os.environ.pop("OPENALEX_API_KEY", None)
w = oa.get("works", "doi:10.7717/PEERJ.4375")
check(oa.oa_key(w["id"]) == "W2741809807" and w["publication_year"] == 2018
      and w["ids"]["pmid"].endswith("/29456894") and w["referenced_works_count"] == 42
      and w["display_name"].startswith("The state of OA"), "DOI lookup: W2741809807, 2018, PMID 29456894, 42 refs")
check(oa.abstract(w).startswith("Despite growing interest in Open Access"), "abstract rebuilt from the inverted index")
check(oa.oa_key(oa.get("works", "pmid:29456894")["id"]) == "W2741809807", "PMID lookup lands on the same work")
check(oa.oa_key(oa.get("authors", "orcid:0000-0001-6187-6610")["id"]) == "A5023888391", "ORCID lookup: A5023888391")
i = oa.get("institutions", "ror:00py81415")
check(oa.oa_key(i["id"]) == "I170897317" and i["display_name"] == "Duke University", "ROR lookup: Duke University")
must_raise(oa.NotFound, lambda: oa.get("works", "W99999999999"), "unknown work id is NotFound")
e = must_raise(oa.Merged, lambda: oa.get("works", "W10106787"), "merged id raises Merged")
check(e.survivor == "W7165222585", "merged W10106787 survives as W7165222585")
citing = oa.list_all("works", filter="cites:W2741809807", select=["publication_year"], sort="publication_date:desc")
groups, total = oa.group_by("works", "publication_year", filter="cites:W2741809807")
check(len(citing) == total == sum(groups.values()) >= 1700 and len({r["id"] for r in citing}) == len(citing),
      f"citing works: {len(citing)} listed = group_by total = sum of years")
found, merged, missing = oa.get_many("works", ["W2741809807", "W10106787", "W99999999999"])
check(list(found) == ["W2741809807"] and merged == {"W10106787": "W7165222585"} and missing == ["W99999999999"],
      "get_many sorts found, merged and missing")
cache = tempfile.mkdtemp(dir=".")
path, meta = oa.snapshot_entity("fields", cache)
fields = list(oa.read_snapshot(path))
check(meta["records"] == len(fields) == 26 and len({f["id"] for f in fields}) == 26, "snapshot: 26 fields, verified")
check({f["domain"]["display_name"] for f in fields} ==
      {"Life Sciences", "Social Sciences", "Physical Sciences", "Health Sciences"}, "four domains")

# ---------- stubbed failures ----------
class Resp(io.BytesIO):
    def __init__(self, status, body, ctype="application/json", headers=None):
        super().__init__(body if isinstance(body, bytes) else json.dumps(body).encode())
        self.status = status
        self.headers = {"Content-Type": ctype, "Content-Length": str(len(self.getvalue())), **(headers or {})}
    def __enter__(self): return self
    def __exit__(self, *a): pass
real = oa._open
def stub(routes):
    seen = []
    def fake(req, timeout=None):
        url = req.full_url if hasattr(req, "full_url") else req
        seen.append(url)
        for key, resp in routes:
            if key in url:
                r = resp(url) if callable(resp) else Resp(resp.status, resp.getvalue(), resp.headers["Content-Type"],
                                                          {k: v for k, v in resp.headers.items()
                                                           if k not in ("Content-Type", "Content-Length")})
                if r.status != 200:
                    raise urllib.error.HTTPError(url, r.status, "x", r.headers, io.BytesIO(r.getvalue()))
                return r
        sys.exit(f"FAIL stub: unexpected request {url}")
    oa._open = fake
    return seen
oa.time.sleep = lambda s: None
W = lambda wid, **kw: {"id": f"https://openalex.org/{wid}", "doi": None, "ids": {}, **kw}

stub([("works/W1", Resp(404, b"<html>Not Found</html>", "text/html"))])
must_raise(oa.OpenAlexError, lambda: oa.get("works", "W1"), "HTML 404 is a failure, not NotFound")
stub([("works/W1", Resp(404, {"error": "Not Found", "message": "Work W2 not found"}))])
must_raise(oa.OpenAlexError, lambda: oa.get("works", "W1"), "404 naming another id is a failure")
stub([("works/W1", Resp(404, {"error": "Not Found", "message": "Work W1 not found", "extra": 1}))])
must_raise(oa.OpenAlexError, lambda: oa.get("works", "W1"), "404 with extra fields is a failure")
stub([("works/W1", Resp(200, {"id": "https://openalex.org/W1", "error": "upstream", "message": "index unavailable"}))])
must_raise(oa.OpenAlexError, lambda: oa.get("works", "W1"), "200 carrying an error is a failure")
stub([("works/W1", Resp(200, b'{"id": "https://openalex.org/W1", "id": "https://openalex.org/W1"}'))])
must_raise(oa.OpenAlexError, lambda: oa.get("works", "W1"), "duplicate JSON keys refused")
stub([("works/W1", Resp(200, b'{"id": "https://openalex.org/W1"}', "text/html"))])
must_raise(oa.OpenAlexError, lambda: oa.get("works", "W1"), "non-JSON content type refused")
stub([("works/W1", Resp(200, b""))])
must_raise(oa.OpenAlexError, lambda: oa.get("works", "W1"), "empty 200 body refused")
stub([("works/W1", Resp(200, b'{"id": NaN}'))])
must_raise(oa.OpenAlexError, lambda: oa.get("works", "W1"), "NaN in a reply refused")
stub([("works/doi:10.1234/a", Resp(200, W("W5", doi="https://doi.org/10.1234/b")))])
must_raise(oa.IdentityMismatch, lambda: oa.get("works", "doi:10.1234/A"), "DOI lookup returning another DOI")
stub([("works/pmid:7", Resp(200, W("W5", ids={"pmid": "https://pubmed.ncbi.nlm.nih.gov/8"})))])
must_raise(oa.IdentityMismatch, lambda: oa.get("works", "pmid:7"), "PMID lookup returning another PMID")
stub([("authors/orcid:", Resp(200, {"id": "https://openalex.org/A5", "orcid": "https://orcid.org/0000-0000-0000-0001",
                                    "observed_orcids": []}))])
must_raise(oa.IdentityMismatch, lambda: oa.get("authors", "orcid:0000-0000-0000-0002"), "ORCID mismatch")
stub([("institutions/ror:", Resp(200, {"id": "https://openalex.org/I5", "ror": "https://ror.org/0aaaaaa11"}))])
must_raise(oa.IdentityMismatch, lambda: oa.get("institutions", "ror:0aaaaaa12"), "ROR mismatch")
stub([("works/W1", Resp(200, W("W9")))])
must_raise(oa.Merged, lambda: oa.get("works", "W1"), "a different id back is Merged")
stub([("works/W1", Resp(200, {"id": "https://openalex.org/A7"}))])
must_raise(oa.IdentityMismatch, lambda: oa.get("works", "W1"), "an author back from a works lookup is not Merged")
seen = stub([("works/doi:10.1234/abc", Resp(200, W("W5", doi="https://doi.org/10.1234/ABC")))])
for form in ["10.1234/ABC", "https://doi.org/10.1234/Abc", "DOI:10.1234/abc"]:
    check(oa.oa_key(oa.get("works", form)["id"]) == "W5", f"DOI form {form} accepted")
check(all("works/doi:10.1234/abc" in u for u in seen), "every DOI form sent lowercased with doi:")
seen = stub([("works/doi:10.1234/a%3Cb%3E", Resp(200, W("W6", doi="https://doi.org/10.1234/a%3Cb%3E")))])
check(oa.oa_key(oa.get("works", "https://doi.org/10.1234/A%3Cb%3E")["id"]) == "W6" and not any("%25" in u for u in seen),
      "a percent-encoded DOI link is decoded once, not encoded twice")
must_raise(ValueError, lambda: oa.get("authors", "doi:10.1234/abc"), "DOI lookup on authors refused")
stub([("authors/orcid:", Resp(200, {"id": "https://openalex.org/A5", "orcid": "https://orcid.org/10000-0000-0000-0002",
                                    "observed_orcids": []}))])
must_raise(oa.IdentityMismatch, lambda: oa.get("authors", "orcid:0000-0000-0000-0002"), "ORCID with an extra digit refused")
stub([("works/W1", Resp(404, {"error": "Not Found", "message": "Work W1 not found"}, "application/jsonp"))])
must_raise(oa.OpenAlexError, lambda: oa.get("works", "W1"), "404 as application/jsonp is not NotFound")
stub([("works/W1", Resp(404, {"error": "Not Found", "message": "Work W1 not found"}, "application/json; charset=utf-8"))])
must_raise(oa.NotFound, lambda: oa.get("works", "W1"), "exact JSON 404 with a charset is NotFound")
stub([("works", Resp(429, {"reason": "requests_per_second"}, headers={"Retry-After": "1"}))])
must_raise(oa.RateLimited, lambda: oa.count("works", filter="x:1"), "rate-limited on every try raises RateLimited")
os.environ["OPENALEX_API_KEY"] = "sekrit-key-12345"
stub([("works", Resp(401, {"error": "bad key", "message": "key sekrit-key-12345 is not valid"}))])
e = must_raise(oa.NeedsKey, lambda: oa.count("works", filter="x:1"), "401 with a key")
check("sekrit" not in str(e), "the key is scrubbed from error text")
os.environ["OPENALEX_API_KEY"] = "bad key with spaces"
seen = stub([("works", Resp(200, {"meta": {"count": 1}, "results": []}))])
e = must_raise(oa.OpenAlexError, lambda: oa.count("works", filter="x:1"), "malformed key refused", "not a key")
check("spaces" not in str(e) and not seen, "a malformed key is not echoed and nothing is sent")
os.environ["OPENALEX_API_KEY"] = "sekrit-key-12345"
h = oa._NoKeyOffHost()
req = urllib.request.Request("https://api.openalex.org/works/W1", headers={"Authorization": "Bearer sekrit-key-12345"})
off = h.redirect_request(req, None, 302, "Found", {}, "https://example.org/elsewhere")
on = h.redirect_request(req, None, 302, "Found", {}, "https://api.openalex.org/works/W2")
check(not off.has_header("Authorization") and on.has_header("Authorization"),
      "Authorization dropped on a redirect off api.openalex.org, kept on it")
must_raise(oa.OpenAlexError, lambda: h.redirect_request(req, None, 302, "Found", {}, "http://api.openalex.org/works/W2"),
           "a redirect down to http is refused", "refused a redirect")
must_raise(ValueError, lambda: oa.count("works", filter="x:1", api_key="sekrit-key-12345"), "api_key in a URL refused")
check(oa._scrub("GET https://api.openalex.org/works?api_key=abc123&x=1 failed") ==
      "GET https://api.openalex.org/works?api_key=***&x=1 failed", "api_key= scrubbed from URLs in messages")
def cursor_groups(u):
    c = re.search(r"cursor=([^&]+)", u).group(1)
    if c == "*":
        return Resp(200, {"meta": {"count": 5, "groups_count": 1, "next_cursor": "g2"}, "group_by": [{"key": "2020", "count": 3}]})
    return Resp(200, {"meta": {"count": 5, "groups_count": 0, "next_cursor": "g3"}, "group_by": []})
stub([("group_by", cursor_groups)])
must_raise(oa.OpenAlexError, lambda: oa.group_by("works", "publication_year"), "an empty group page while a cursor remains", "empty group page")
def cursor_route(u):
    m = re.search(r"cursor=([^&]+)", u)
    if not m:
        sys.exit(f"FAIL stub: keyed list without cursor {u}")
    c = m.group(1)
    if c == "*":
        return Resp(200, {"meta": {"count": 150, "next_cursor": "c2"}, "results": [W(f"W{i}") for i in range(1, 101)]})
    if c == "c2":
        return Resp(200, {"meta": {"count": 150, "next_cursor": None}, "results": [W(f"W{i}") for i in range(101, 151)]})
    sys.exit(f"FAIL stub: unknown cursor {c}")
seen = stub([("works", cursor_route)])
check(len(oa.list_all("works", filter="x:1")) == 150 and any("cursor=c2" in u for u in seen), "with a key: cursor paging followed")
del os.environ["OPENALEX_API_KEY"]
stub([("works", Resp(429, {"error": "Rate limit exceeded", "reason": "daily_budget"}))])
must_raise(oa.BudgetExhausted, lambda: oa.count("works", filter="x:1"), "daily budget spent")
calls = stub([("works", lambda u: Resp(429, {"reason": "requests_per_second"}, headers={"Retry-After": "1"})
               if len(calls) == 1 else Resp(200, {"meta": {"count": 3}, "results": []}))])
check(oa.count("works", filter="x:1") == 3 and len(calls) == 2, "per-second 429 waits and retries once")
stub([("works", Resp(200, {"meta": {"count": True}, "results": []}))])
must_raise(oa.OpenAlexError, lambda: oa.count("works", filter="x:1"), "boolean meta.count refused")
stub([("works", Resp(200, {"meta": {"count": 3}}))])
must_raise(oa.OpenAlexError, lambda: oa.count("works", filter="x:1"), "reply without results refused")

def pages(total, per_page_rows, count_by_page=None):
    def route(url):
        m = re.search(r"[?&]page=(\d+)", url)
        n = int(m.group(1)) if m else None
        if n is None:
            sys.exit(f"FAIL stub: list request without page= {url}")
        rows = per_page_rows.get(n, [])
        c = (count_by_page or {}).get(n, total)
        return Resp(200, {"meta": {"count": c}, "results": [W(r) for r in rows]})
    return route
big = {1: [f"W{i}" for i in range(1, 101)], 2: [f"W{i}" for i in range(101, 151)]}
seen = stub([("works", pages(150, big))])
r = oa.list_all("works", filter="x:1")
check(len(r) == 150 and any(re.search(r"[?&]page=2(&|$)", u) for u in seen), "two pages walked to exactly meta.count")
stub([("works", pages(150, {1: big[1], 2: big[1][:50]}))])
must_raise(oa.OpenAlexError, lambda: oa.list_all("works", filter="x:1"), "repeated id across pages refused", "twice")
stub([("works", pages(150, {1: big[1], 2: []}))])
must_raise(oa.OpenAlexError, lambda: oa.list_all("works", filter="x:1"), "early empty page refused", "0 rows, expected 50")
stub([("works", pages(250, {1: big[1], 2: big[2]}))])
must_raise(oa.OpenAlexError, lambda: oa.list_all("works", filter="x:1"), "short page before the total refused", "50 rows, expected 100")
stub([("works", pages(150, big, {2: 151}))])
must_raise(oa.OpenAlexError, lambda: oa.list_all("works", filter="x:1"), "count changing mid-walk refused", "count changed")
stub([("works", pages(50, {1: big[1]}))])
must_raise(oa.OpenAlexError, lambda: oa.list_all("works", filter="x:1"), "more rows than meta.count refused", "100 rows, expected 50")
stub([("works", Resp(200, {"meta": {"count": 1}, "results": [{"id": "https://openalex.org/A1"}]}))])
must_raise(oa.OpenAlexError, lambda: oa.list_all("works", filter="x:1"), "an author record in a works list refused", "in a works list")
stub([("works", pages(60, {1: big[1][:50], 2: big[2][:10]}))])
check(len(oa.list_all("works", filter="x:1", per_page=50)) == 60, "per_page=50: 50 then 10 rows accepted")
seen = stub([("works", pages(10_001, big))])
must_raise(oa.NeedsKey, lambda: oa.list_all("works", filter="x:1"), "over 10,000 without a key: NeedsKey")
check(len(seen) == 1, "NeedsKey raised before a second page is fetched")
must_raise(ValueError, lambda: oa.list_all("works", search="kelp"), "search without sort refused")
stub([("group_by", Resp(200, {"meta": {"count": 5, "groups_count": 3},
                              "group_by": [{"key": "2020", "count": 4}, {"key": "-111", "count": 1}]}))])
must_raise(oa.OpenAlexError, lambda: oa.group_by("works", "publication_year"), "groups_count disagreeing with groups refused", "groups_count")
stub([("group_by", Resp(200, {"meta": {"count": 5, "groups_count": 2, "next_cursor": "c2"},
                              "group_by": [{"key": "2020", "count": 2}, {"key": "2021", "count": 1}]}))])
must_raise(oa.NeedsKey, lambda: oa.group_by("works", "publication_year"), "more groups behind a cursor, keyless: NeedsKey")
stub([("group_by", Resp(200, {"meta": {"count": 5, "groups_count": 2},
                              "group_by": [{"key": "2020", "count": 4}, {"key": "-111", "count": 1}]}))])
g, n = oa.group_by("works", "publication_year")
check(g == {"2020": 4, "unknown": 1} and n == 5, "-111 bucket read as unknown")
stub([("group_by", Resp(200, {"meta": {"count": 5, "groups_count": 0}, "group_by": []}))])
must_raise(oa.OpenAlexError, lambda: oa.group_by("works", "publication_year"), "no groups for a positive count refused", "empty group page")
stub([("ids.openalex", Resp(200, {"meta": {"count": 1}, "results": [W("W1")]})),
      ("works/W5", Resp(200, W("W5")))])
f, mg, ms = oa.get_many("works", ["W1", "W5"])
check(set(f) == {"W1", "W5"} and not mg and not ms, "get_many keeps a work the list view omits")
must_raise(oa.OpenAlexError, lambda: oa.abstract({"abstract_inverted_index": {"a": [0], "b": [2]}}), "abstract with a gap")
check(oa.abstract({"abstract_inverted_index": None}) is None, "no abstract is None")
for bad in ["10.1/x", "Q42", "W12x"]:
    must_raise(ValueError, lambda: oa.oa_key(bad), f"oa_key refuses {bad}")
check(oa.norm_doi("https://doi.org/10.7717/PeerJ.4375") == "10.7717/peerj.4375", "DOI normalised")
must_raise(ValueError, lambda: oa.get("authors", "W1"), "a work id on authors refused")

# snapshot: corrupt part, changed manifest; a good cache survives
def man(date="2026-10-14", n=2, clen=None):
    return {"date": date, "format": "jsonl", "entity": "fields", "record_count": n,
            "content_length": clen, "files": [{"url": "s3://openalex/data/jsonl/fields/part_0000.gz",
                                               "meta": {"content_length": clen, "record_count": n}}]}
part = gzip.compress(b'{"id": "F1"}\n{"id": "F2"}\n')
good = man(clen=len(part))
stub([("manifest.json", Resp(200, good, headers={"ETag": '"e1"'})), ("part_0000", Resp(200, part))])
p1, m1 = oa.snapshot_entity("fields", "snap")
before = open(p1, "rb").read()
check(m1["records"] == 2, "stub snapshot verified and cached")
os.unlink(p1 + ".json")
seen = stub([("manifest.json", Resp(200, good, headers={"ETag": '"e1"'})),
      ("part_0000", Resp(200, part[:15] + bytes([part[15] ^ 0xFF]) + part[16:]))])
must_raise(oa.OpenAlexError, lambda: oa.snapshot_entity("fields", "snap"), "corrupt same-size part refused", "gzip")
check(any("part_0000" in u for u in seen), "the corrupt part was actually fetched")
check(open(p1, "rb").read() == before, "good cached file untouched by the failed refresh")
stub([("manifest.json", Resp(200, man(clen=len(part), n=3), headers={"ETag": '"e1"'})),
      ("part_0000", Resp(200, part))])
must_raise(oa.OpenAlexError, lambda: oa.snapshot_entity("fields", "snap"), "part with fewer records than the manifest", "records, manifest says")
stub([("manifest.json", Resp(200, good | {"record_count": 3}, headers={"ETag": '"e1"'}))])
must_raise(oa.OpenAlexError, lambda: oa.snapshot_entity("fields", "snap"), "manifest whose parts don't add up", "add up")
mans = iter([good, good | {"record_count": 2, "content_length": len(part) + 0, "extra": 1}])
stub([("manifest.json", lambda u: Resp(200, next(mans))), ("part_0000", Resp(200, part))])
must_raise(oa.OpenAlexError, lambda: oa.snapshot_entity("fields", "snap"), "manifest changed mid-download (no ETag)", "changed")
two = {"date": "2026-10-14", "format": "jsonl", "entity": "fields", "record_count": 2, "files": [
    {"url": "s3://openalex/data/jsonl/fields/part_a.gz", "meta": {"content_length": 0, "record_count": 1}},
    {"url": "s3://openalex/data/jsonl/fields/part_b.gz", "meta": {"content_length": 0, "record_count": 1}}]}
pa, pb = gzip.compress(b'{"id": "F1"}'), gzip.compress(b'{"id": "F2"}\n')
two["files"][0]["meta"]["content_length"], two["files"][1]["meta"]["content_length"] = len(pa), len(pb)
stub([("manifest.json", Resp(200, two)), ("part_a", Resp(200, pa)), ("part_b", Resp(200, pb))])
p2, m2 = oa.snapshot_entity("fields", "snap2")
check([r["id"] for r in oa.read_snapshot(p2)] == ["F1", "F2"], "a part without a final newline still reads as two records")
stub([("manifest.json", Resp(200, two))])
must_raise(oa.OpenAlexError, lambda: oa.snapshot_entity("fields", "snap3", max_bytes=len(pa)), "parts over max_bytes refused", "max_bytes")
check(not [f for f in os.listdir("snap") if f.endswith(".part")], "no partial files left behind")
oa._open = real
print("all checks passed")
PYTEST_EOF
python3 tryit.py
```

## Sources

- OpenAlex help centre, read 2026-12-15: pricing (<https://help.openalex.org/access/pricing/>),
  example costs, authentication, paging, errors, grouping, the expansion corpus and sync
  (<https://help.openalex.org/llms.txt> lists them all).
- Snapshot release notes: <https://openalex.s3.amazonaws.com/RELEASE_NOTES.txt>.
- Priem J, Piwowar H, Orr R (2022). OpenAlex: a fully-open index of scholarly works, authors,
  venues, institutions, and concepts. arXiv:2205.01833.
