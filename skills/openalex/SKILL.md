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
  variable and the helper sends it as a bearer token; it is never printed or written to disk.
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
- **DOIs** come back as `https://doi.org/10.…` in lowercase. `norm_doi` strips the resolver or
  `doi:` prefix and lowercases, so joins on DOI match. DOIs are case-insensitive by definition.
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
- **The data are as OpenAlex has them.** One of the 1,728 works citing a 2018 paper is dated
  1996; author profiles are built by a matcher and can merge two people or split one.

## Setup

The helper is standard-library Python. Every reply is checked before it is used:

- the status, a JSON content type, no duplicate keys and no `NaN`;
- a `200` that carries an `error` field is a failure;
- `NotFound` only for OpenAlex's exact 404 for the id you asked for (`{"error": "Not Found",
  "message": "Work W… not found"}`); every other failure raises `OpenAlexError`;
- identity: the record returned must have the id, DOI, PMID, ORCID or ROR you looked it up by;
- lists: exactly `meta.count` records, no id twice, no empty or short page before the end, and a
  count that doesn't change mid-walk. A search must be sorted, since relevance order can shift
  between pages.

Write it once into your working directory:

```bash
cat > openalex_helper.py <<'PYHELPER_EOF'
"""OpenAlex REST API and snapshot helper (standard library only).

Keyless by default. If OPENALEX_API_KEY is set it is sent as a bearer token
(never printed or written anywhere). Nothing here creates a key.
"""
import gzip, hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request, zlib

API = "https://api.openalex.org"
SNAPSHOT = "https://openalex.s3.amazonaws.com"
UA = "heurekaskills-openalex/1.0"
KINDS = {"W": "works", "A": "authors", "S": "sources", "I": "institutions",
         "T": "topics", "P": "publishers", "F": "funders", "G": "awards"}
BASIC_LIMIT = 10_000          # page * per_page may not exceed this without a cursor
PER_PAGE = 100                # the documented supported maximum

class OpenAlexError(Exception): pass
class NotFound(OpenAlexError): pass
class NeedsKey(OpenAlexError): pass
class BudgetExhausted(OpenAlexError): pass
class IdentityMismatch(OpenAlexError): pass
class Merged(OpenAlexError):
    def __init__(self, requested, survivor):
        super().__init__(f"{requested} was merged into {survivor}; update your key")
        self.requested, self.survivor = requested, survivor

def _key():
    return os.environ.get("OPENALEX_API_KEY") or None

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

def norm_doi(x):
    """Lowercase DOI with no resolver or 'doi:' prefix; refuses non-DOIs."""
    s = str(x).strip()
    s = re.sub(r"^(https?://(dx\.)?doi\.org/|doi:)", "", s, flags=re.I).strip()
    if not re.fullmatch(r"10\.\d{4,9}/\S+", s):
        raise ValueError(f"not a DOI: {x!r}")
    return s.lower()

# ---- HTTP -------------------------------------------------------------------
def _request(path, params=None, tries=4):
    params = dict(params or {})
    url = f"{API}/{path.lstrip('/')}"
    if params:
        url += "?" + urllib.parse.urlencode(params, safe=":|,*")
    headers = {"User-Agent": UA, "Accept": "application/json"}
    if _key():
        headers["Authorization"] = f"Bearer {_key()}"
    last = None
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=60) as r:
                status, ctype, raw = r.status, r.headers.get("Content-Type", ""), r.read(50_000_000)
        except urllib.error.HTTPError as e:
            status, ctype, raw = e.code, e.headers.get("Content-Type", ""), e.read(1_000_000)
            retry_after = e.headers.get("Retry-After")
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            last = OpenAlexError(f"network error on {url}: {e}")
            time.sleep(2 ** attempt)
            continue
        if not ctype.startswith("application/json"):
            raise OpenAlexError(f"HTTP {status} with {ctype or 'no content type'} from {url}")
        body = _strict_json(raw)
        if not isinstance(body, dict):
            raise OpenAlexError(f"HTTP {status}: reply is not a JSON object")
        if status == 200:
            if "error" in body:
                raise OpenAlexError(f"HTTP 200 carrying an error: {body.get('error')}: {body.get('message')}")
            return body
        reason = body.get("reason")
        if status == 429 and reason == "requests_per_second":
            wait = float(retry_after or 1)
            if not 0 <= wait <= 10:
                raise OpenAlexError(f"429 asks for a {wait}s wait")
            time.sleep(wait); continue
        if status == 429 and reason == "daily_budget":
            raise BudgetExhausted("today's API budget is spent (keyless: $0.10 a day shared by your network); "
                                  "wait for midnight UTC or set OPENALEX_API_KEY")
        if status == 401:
            raise NeedsKey(f"401 {body.get('message')}")
        if status in (500, 502, 503, 504):
            last = OpenAlexError(f"HTTP {status} {body.get('reason') or body.get('error')} on {url}")
            time.sleep(float(retry_after) if (status == 503 and retry_after) else 2 ** attempt)
            continue
        e = OpenAlexError(f"HTTP {status}: {body.get('error')}: {body.get('message')}")
        e.status, e.body = status, body
        raise e
    raise last

# ---- single records (free) ----------------------------------------------------
_LABEL = {"works": "Work", "authors": "Author", "institutions": "Institution", "sources": "Source",
          "topics": "Topic", "publishers": "Publisher", "funders": "Funder", "awards": "Award"}

def get(entity, ident, select=None):
    """One record by OpenAlex id, or by doi:/pmid:/orcid:/ror: form. Free.

    NotFound only for OpenAlex's exact 404 naming this id. A merged id raises
    Merged with the surviving id. An external id must come back on the record.
    """
    if entity not in _LABEL:
        raise ValueError(f"unknown entity {entity!r}")
    s = str(ident).strip()
    scheme = s.split(":", 1)[0].lower() if re.match(r"^(doi|pmid|orcid|ror):", s, re.I) else None
    if scheme == "doi":
        want, path_id = norm_doi(s), "doi:" + norm_doi(s)
    elif scheme == "pmid":
        want = s.split(":", 1)[1].strip()
        if not want.isdigit():
            raise ValueError(f"not a PMID: {s!r}")
        path_id = "pmid:" + want
    elif scheme == "orcid":
        want = s.split(":", 1)[1].strip().upper()
        if not re.fullmatch(r"\d{4}-\d{4}-\d{4}-\d{3}[\dX]", want):
            raise ValueError(f"not an ORCID: {s!r}")
        path_id = "orcid:" + want
    elif scheme == "ror":
        want = s.split(":", 1)[1].strip().lower()
        if not re.fullmatch(r"0[a-z0-9]{8}", want):
            raise ValueError(f"not a ROR id: {s!r}")
        path_id = "ror:" + want
    else:
        want = path_id = oa_key(s)
        if KINDS[want[0]] != entity:
            raise ValueError(f"{want} is not a {entity} id")
    # select= trims the reply; on an external-id lookup the full record is kept so
    # the identity check can see the id it needs (single lookups are free either way)
    params = {"select": ",".join(sorted(set(select) | {"id"}))} if (select and scheme is None) else {}
    try:
        rec = _request(f"{entity}/{urllib.parse.quote(path_id, safe=':/')}", params)
    except OpenAlexError as e:
        if getattr(e, "status", None) == 404 and e.body == {
                "error": "Not Found", "message": f"{_LABEL[entity]} {path_id} not found"}:
            raise NotFound(f"no {entity[:-1]} {path_id} in OpenAlex") from None
        raise
    got = oa_key(_field(rec, "id"))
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
        seen = [rec.get("orcid") or ""] + list(rec.get("observed_orcids") or [])
        if not any(o.upper().endswith(want) for o in seen if o):
            raise IdentityMismatch(f"asked for orcid {want}, got {got}")
    elif scheme == "ror":
        if (rec.get("ror") or "").lower().rsplit("/", 1)[-1] != want:
            raise IdentityMismatch(f"asked for ror {want}, got {got} with ror {rec.get('ror')}")
    return rec

def _field(rec, name):
    if name not in rec or rec[name] in (None, ""):
        raise OpenAlexError(f"record without {name!r}")
    return rec[name]

# ---- lists -------------------------------------------------------------------
def count(entity, filter=None, search=None, **extra):
    """Exact meta.count for a query. One credit (ten for a search)."""
    p = {"per_page": 1, "select": "id", **extra}
    if filter: p["filter"] = filter
    if search: p["search"] = search
    return _meta_count(_request(entity, p))

def _meta_count(body):
    meta = body.get("meta")
    if not isinstance(meta, dict) or type(meta.get("count")) is not int or meta["count"] < 0:
        raise OpenAlexError("reply without an integer meta.count")
    if not isinstance(body.get("results"), list):
        raise OpenAlexError("reply without a results list")
    return meta["count"]

def list_all(entity, filter=None, search=None, select=None, sort=None, **extra):
    """Every record a query matches, exactly meta.count of them, deduplicated on id.

    Keyless, OpenAlex allows the first 10,000 results only (basic paging); past that
    this raises NeedsKey before fetching anything. With OPENALEX_API_KEY set it uses
    cursor paging. A search must be sorted (relevance order can shuffle between pages).
    """
    p = {"per_page": PER_PAGE, **extra}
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
        q = dict(p, cursor=cursor) if cursor else dict(p, page=page)
        body = _request(entity, q)
        n = _meta_count(body)
        if total is None:
            total = n
            if not _key() and total > BASIC_LIMIT:
                raise NeedsKey(f"{total:,} results; keyless paging stops at {BASIC_LIMIT:,}. "
                               "Set OPENALEX_API_KEY, narrow the query, or use the snapshot")
        elif n != total:
            raise OpenAlexError(f"count changed mid-walk: {total} then {n}")
        rows = body["results"]
        for r in rows:
            rid = oa_key(_field(r, "id"))
            if rid in seen:
                raise OpenAlexError(f"{rid} returned twice: the order shifted between pages; rerun")
            seen.add(rid); out.append(r)
        if len(out) > total:
            raise OpenAlexError(f"more records ({len(out)}) than meta.count ({total})")
        if len(out) == total:
            return out
        if not rows:
            raise OpenAlexError(f"empty page after {len(out)} of {total}")
        if cursor:
            cursor = body["meta"].get("next_cursor")
            if not cursor:
                raise OpenAlexError(f"cursor ended after {len(out)} of {total}")
        else:
            if len(rows) != PER_PAGE:
                raise OpenAlexError(f"short page {page} ({len(rows)} rows) after {len(out)} of {total}")
            page += 1

def group_by(entity, field, filter=None, **extra):
    """(counts per value of `field`, meta.count). Keyless: up to 200 groups (one page).

    The unknown bucket is always requested and keyed "unknown" (OpenAlex keys it
    -111 on numeric fields). On a single-valued field the counts sum to meta.count;
    on a multi-valued one (authorships.countries) a work counts once per value.
    """
    p = {"group_by": f"{field}:include_unknown", **extra}
    if filter: p["filter"] = filter
    body = _request(entity, p)
    groups, meta = body.get("group_by"), body.get("meta") or {}
    if not isinstance(groups, list) or type(meta.get("groups_count")) is not int \
            or type(meta.get("count")) is not int:
        raise OpenAlexError("group_by reply without groups, groups_count and count")
    if len(groups) != meta["groups_count"]:
        raise NeedsKey(f"{meta['groups_count']} groups, {len(groups)} returned: more need cursor paging")
    out = {}
    for g in groups:
        if not isinstance(g, dict) or type(g.get("count")) is not int or not isinstance(g.get("key"), str):
            raise OpenAlexError(f"malformed group {g!r}")
        k = "unknown" if g["key"] in ("-111", "-111.0") else g["key"]
        if k in out:
            raise OpenAlexError(f"group {k!r} twice")
        out[k] = g["count"]
    return out, meta["count"]

def get_many(entity, keys, select=None):
    """Records for many OpenAlex ids (100 per list call).

    Returns (found, merged, missing): found maps each requested key to its record,
    merged maps a requested key to its surviving id, missing lists keys OpenAlex
    does not have. Unmatched keys are settled one by one with get() (free).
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
        recs = list_all(entity, filter="ids.openalex:" + "|".join(chunk), select=select)
        for r in recs:
            k = oa_key(r["id"])
            if k in chunk:
                found[k] = r
        for k in chunk:
            if k in found:
                continue
            try:
                get(entity, k, select=select)
                raise OpenAlexError(f"{k} exists but was not in the list reply")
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
        with urllib.request.urlopen(req, timeout=120) as r:
            n = r.headers.get("Content-Length")
            if r.status != 200 or n is None or not n.isdigit() or int(n) > limit:
                raise OpenAlexError(f"{url}: status {r.status}, Content-Length {n}")
            data = r.read(int(n) + 1)
            return data, r.headers.get("ETag", "").strip('"')
    except urllib.error.HTTPError as e:
        raise OpenAlexError(f"{url}: HTTP {e.code}") from None
    except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
        raise OpenAlexError(f"{url}: {e}") from None

def snapshot_manifest(entity, fmt="jsonl"):
    raw, etag = _fetch_bytes(f"{SNAPSHOT}/data/{fmt}/{entity}/manifest.json", 50_000_000)
    m = _strict_json(raw)
    if not (isinstance(m, dict) and m.get("entity") == entity and m.get("format") == fmt
            and re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(m.get("date")))
            and type(m.get("record_count")) is int and isinstance(m.get("files"), list) and m["files"]):
        raise OpenAlexError(f"malformed {entity} manifest")
    if sum(f["meta"]["record_count"] for f in m["files"]) != m["record_count"]:
        raise OpenAlexError("manifest record counts do not add up")
    return m, etag

def snapshot_entity(entity, dest, max_bytes=100_000_000):
    """Download one small snapshot entity, verified, into dest/<entity>-<release>.jsonl.gz.

    Each part must match the manifest's content_length and record_count and parse in full;
    the manifest is read again afterwards and must not have changed (no mixed releases).
    OpenAlex publishes no checksums, so the sidecar records the sha256 we measured.
    """
    m, etag = snapshot_manifest(entity)
    if m.get("content_length", 0) > max_bytes:
        raise OpenAlexError(f"{entity} is {m['content_length']:,} bytes, over max_bytes")
    os.makedirs(dest, exist_ok=True)
    final = os.path.join(dest, f"{entity}-{m['date']}.jsonl.gz")
    side = final + ".json"
    if os.path.exists(final) and os.path.exists(side):
        meta = json.load(open(side))
        if (meta.get("manifest_etag") == etag and os.path.getsize(final) == meta.get("size")
                and hashlib.sha256(open(final, "rb").read()).hexdigest() == meta.get("sha256")):
            return final, meta
    fd, tmp = tempfile.mkstemp(dir=dest, prefix=f".{entity}-", suffix=".part")
    n_rec, ids = 0, set()
    try:
        with os.fdopen(fd, "wb") as out:
            for f in m["files"]:
                url = f["url"].replace("s3://openalex/", SNAPSHOT + "/")
                raw, _ = _fetch_bytes(url, f["meta"]["content_length"])
                if len(raw) != f["meta"]["content_length"]:
                    raise OpenAlexError(f"{url}: {len(raw)} bytes, manifest says {f['meta']['content_length']}")
                try:
                    rows = gzip.decompress(raw).decode("utf-8").splitlines()
                except (OSError, EOFError, zlib.error, UnicodeDecodeError) as e:
                    raise OpenAlexError(f"{url}: not a readable gzip file ({e})") from None
                rows = [r for r in rows if r.strip()]
                if len(rows) != f["meta"]["record_count"]:
                    raise OpenAlexError(f"{url}: {len(rows)} records, manifest says {f['meta']['record_count']}")
                for line in rows:
                    rid = _field(_strict_json(line.encode()), "id")
                    if rid in ids:
                        raise OpenAlexError(f"{rid} appears twice in the snapshot")
                    ids.add(rid)
                out.write(raw)
                n_rec += len(rows)
        m2, etag2 = snapshot_manifest(entity)
        if etag2 != etag or m2["date"] != m["date"]:
            raise OpenAlexError("the snapshot changed during the download; run again")
        data = open(tmp, "rb").read()
        meta = {"entity": entity, "release": m["date"], "records": n_rec, "size": len(data),
                "sha256": hashlib.sha256(data).hexdigest(), "manifest_etag": etag,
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
settled with a free single lookup, so a merged id and a missing id are reported apart, never
dropped. For many DOIs, call `get("works", "doi:…")` for each; single lookups are free.

## Get the files

The snapshot is the whole database as gzipped JSON lines, one record per line in the same shape
as an API reply, in a public bucket. It is free, CC0 and released quarterly (the second
Wednesday of January, April, July and October); each release replaces the files in place, so
an old release can't be fetched again. OpenAlex publishes no checksums. `snapshot_entity`
checks each part against the manifest's byte size and record count, parses every line, refuses
a repeated id, reads the manifest again afterwards to make sure the release didn't change during
the download, and only then moves the file into place. The sidecar records the release, the
size and the SHA-256 it measured.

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
2026-10-14 4516 topics | 7130725 bytes | sha256 e53ab76d55dcf888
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

Keyless by default. If OPENALEX_API_KEY is set it is sent as a bearer token
(never printed or written anywhere). Nothing here creates a key.
"""
import gzip, hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request, zlib

API = "https://api.openalex.org"
SNAPSHOT = "https://openalex.s3.amazonaws.com"
UA = "heurekaskills-openalex/1.0"
KINDS = {"W": "works", "A": "authors", "S": "sources", "I": "institutions",
         "T": "topics", "P": "publishers", "F": "funders", "G": "awards"}
BASIC_LIMIT = 10_000          # page * per_page may not exceed this without a cursor
PER_PAGE = 100                # the documented supported maximum

class OpenAlexError(Exception): pass
class NotFound(OpenAlexError): pass
class NeedsKey(OpenAlexError): pass
class BudgetExhausted(OpenAlexError): pass
class IdentityMismatch(OpenAlexError): pass
class Merged(OpenAlexError):
    def __init__(self, requested, survivor):
        super().__init__(f"{requested} was merged into {survivor}; update your key")
        self.requested, self.survivor = requested, survivor

def _key():
    return os.environ.get("OPENALEX_API_KEY") or None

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

def norm_doi(x):
    """Lowercase DOI with no resolver or 'doi:' prefix; refuses non-DOIs."""
    s = str(x).strip()
    s = re.sub(r"^(https?://(dx\.)?doi\.org/|doi:)", "", s, flags=re.I).strip()
    if not re.fullmatch(r"10\.\d{4,9}/\S+", s):
        raise ValueError(f"not a DOI: {x!r}")
    return s.lower()

# ---- HTTP -------------------------------------------------------------------
def _request(path, params=None, tries=4):
    params = dict(params or {})
    url = f"{API}/{path.lstrip('/')}"
    if params:
        url += "?" + urllib.parse.urlencode(params, safe=":|,*")
    headers = {"User-Agent": UA, "Accept": "application/json"}
    if _key():
        headers["Authorization"] = f"Bearer {_key()}"
    last = None
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=60) as r:
                status, ctype, raw = r.status, r.headers.get("Content-Type", ""), r.read(50_000_000)
        except urllib.error.HTTPError as e:
            status, ctype, raw = e.code, e.headers.get("Content-Type", ""), e.read(1_000_000)
            retry_after = e.headers.get("Retry-After")
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            last = OpenAlexError(f"network error on {url}: {e}")
            time.sleep(2 ** attempt)
            continue
        if not ctype.startswith("application/json"):
            raise OpenAlexError(f"HTTP {status} with {ctype or 'no content type'} from {url}")
        body = _strict_json(raw)
        if not isinstance(body, dict):
            raise OpenAlexError(f"HTTP {status}: reply is not a JSON object")
        if status == 200:
            if "error" in body:
                raise OpenAlexError(f"HTTP 200 carrying an error: {body.get('error')}: {body.get('message')}")
            return body
        reason = body.get("reason")
        if status == 429 and reason == "requests_per_second":
            wait = float(retry_after or 1)
            if not 0 <= wait <= 10:
                raise OpenAlexError(f"429 asks for a {wait}s wait")
            time.sleep(wait); continue
        if status == 429 and reason == "daily_budget":
            raise BudgetExhausted("today's API budget is spent (keyless: $0.10 a day shared by your network); "
                                  "wait for midnight UTC or set OPENALEX_API_KEY")
        if status == 401:
            raise NeedsKey(f"401 {body.get('message')}")
        if status in (500, 502, 503, 504):
            last = OpenAlexError(f"HTTP {status} {body.get('reason') or body.get('error')} on {url}")
            time.sleep(float(retry_after) if (status == 503 and retry_after) else 2 ** attempt)
            continue
        e = OpenAlexError(f"HTTP {status}: {body.get('error')}: {body.get('message')}")
        e.status, e.body = status, body
        raise e
    raise last

# ---- single records (free) ----------------------------------------------------
_LABEL = {"works": "Work", "authors": "Author", "institutions": "Institution", "sources": "Source",
          "topics": "Topic", "publishers": "Publisher", "funders": "Funder", "awards": "Award"}

def get(entity, ident, select=None):
    """One record by OpenAlex id, or by doi:/pmid:/orcid:/ror: form. Free.

    NotFound only for OpenAlex's exact 404 naming this id. A merged id raises
    Merged with the surviving id. An external id must come back on the record.
    """
    if entity not in _LABEL:
        raise ValueError(f"unknown entity {entity!r}")
    s = str(ident).strip()
    scheme = s.split(":", 1)[0].lower() if re.match(r"^(doi|pmid|orcid|ror):", s, re.I) else None
    if scheme == "doi":
        want, path_id = norm_doi(s), "doi:" + norm_doi(s)
    elif scheme == "pmid":
        want = s.split(":", 1)[1].strip()
        if not want.isdigit():
            raise ValueError(f"not a PMID: {s!r}")
        path_id = "pmid:" + want
    elif scheme == "orcid":
        want = s.split(":", 1)[1].strip().upper()
        if not re.fullmatch(r"\d{4}-\d{4}-\d{4}-\d{3}[\dX]", want):
            raise ValueError(f"not an ORCID: {s!r}")
        path_id = "orcid:" + want
    elif scheme == "ror":
        want = s.split(":", 1)[1].strip().lower()
        if not re.fullmatch(r"0[a-z0-9]{8}", want):
            raise ValueError(f"not a ROR id: {s!r}")
        path_id = "ror:" + want
    else:
        want = path_id = oa_key(s)
        if KINDS[want[0]] != entity:
            raise ValueError(f"{want} is not a {entity} id")
    # select= trims the reply; on an external-id lookup the full record is kept so
    # the identity check can see the id it needs (single lookups are free either way)
    params = {"select": ",".join(sorted(set(select) | {"id"}))} if (select and scheme is None) else {}
    try:
        rec = _request(f"{entity}/{urllib.parse.quote(path_id, safe=':/')}", params)
    except OpenAlexError as e:
        if getattr(e, "status", None) == 404 and e.body == {
                "error": "Not Found", "message": f"{_LABEL[entity]} {path_id} not found"}:
            raise NotFound(f"no {entity[:-1]} {path_id} in OpenAlex") from None
        raise
    got = oa_key(_field(rec, "id"))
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
        seen = [rec.get("orcid") or ""] + list(rec.get("observed_orcids") or [])
        if not any(o.upper().endswith(want) for o in seen if o):
            raise IdentityMismatch(f"asked for orcid {want}, got {got}")
    elif scheme == "ror":
        if (rec.get("ror") or "").lower().rsplit("/", 1)[-1] != want:
            raise IdentityMismatch(f"asked for ror {want}, got {got} with ror {rec.get('ror')}")
    return rec

def _field(rec, name):
    if name not in rec or rec[name] in (None, ""):
        raise OpenAlexError(f"record without {name!r}")
    return rec[name]

# ---- lists -------------------------------------------------------------------
def count(entity, filter=None, search=None, **extra):
    """Exact meta.count for a query. One credit (ten for a search)."""
    p = {"per_page": 1, "select": "id", **extra}
    if filter: p["filter"] = filter
    if search: p["search"] = search
    return _meta_count(_request(entity, p))

def _meta_count(body):
    meta = body.get("meta")
    if not isinstance(meta, dict) or type(meta.get("count")) is not int or meta["count"] < 0:
        raise OpenAlexError("reply without an integer meta.count")
    if not isinstance(body.get("results"), list):
        raise OpenAlexError("reply without a results list")
    return meta["count"]

def list_all(entity, filter=None, search=None, select=None, sort=None, **extra):
    """Every record a query matches, exactly meta.count of them, deduplicated on id.

    Keyless, OpenAlex allows the first 10,000 results only (basic paging); past that
    this raises NeedsKey before fetching anything. With OPENALEX_API_KEY set it uses
    cursor paging. A search must be sorted (relevance order can shuffle between pages).
    """
    p = {"per_page": PER_PAGE, **extra}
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
        q = dict(p, cursor=cursor) if cursor else dict(p, page=page)
        body = _request(entity, q)
        n = _meta_count(body)
        if total is None:
            total = n
            if not _key() and total > BASIC_LIMIT:
                raise NeedsKey(f"{total:,} results; keyless paging stops at {BASIC_LIMIT:,}. "
                               "Set OPENALEX_API_KEY, narrow the query, or use the snapshot")
        elif n != total:
            raise OpenAlexError(f"count changed mid-walk: {total} then {n}")
        rows = body["results"]
        for r in rows:
            rid = oa_key(_field(r, "id"))
            if rid in seen:
                raise OpenAlexError(f"{rid} returned twice: the order shifted between pages; rerun")
            seen.add(rid); out.append(r)
        if len(out) > total:
            raise OpenAlexError(f"more records ({len(out)}) than meta.count ({total})")
        if len(out) == total:
            return out
        if not rows:
            raise OpenAlexError(f"empty page after {len(out)} of {total}")
        if cursor:
            cursor = body["meta"].get("next_cursor")
            if not cursor:
                raise OpenAlexError(f"cursor ended after {len(out)} of {total}")
        else:
            if len(rows) != PER_PAGE:
                raise OpenAlexError(f"short page {page} ({len(rows)} rows) after {len(out)} of {total}")
            page += 1

def group_by(entity, field, filter=None, **extra):
    """(counts per value of `field`, meta.count). Keyless: up to 200 groups (one page).

    The unknown bucket is always requested and keyed "unknown" (OpenAlex keys it
    -111 on numeric fields). On a single-valued field the counts sum to meta.count;
    on a multi-valued one (authorships.countries) a work counts once per value.
    """
    p = {"group_by": f"{field}:include_unknown", **extra}
    if filter: p["filter"] = filter
    body = _request(entity, p)
    groups, meta = body.get("group_by"), body.get("meta") or {}
    if not isinstance(groups, list) or type(meta.get("groups_count")) is not int \
            or type(meta.get("count")) is not int:
        raise OpenAlexError("group_by reply without groups, groups_count and count")
    if len(groups) != meta["groups_count"]:
        raise NeedsKey(f"{meta['groups_count']} groups, {len(groups)} returned: more need cursor paging")
    out = {}
    for g in groups:
        if not isinstance(g, dict) or type(g.get("count")) is not int or not isinstance(g.get("key"), str):
            raise OpenAlexError(f"malformed group {g!r}")
        k = "unknown" if g["key"] in ("-111", "-111.0") else g["key"]
        if k in out:
            raise OpenAlexError(f"group {k!r} twice")
        out[k] = g["count"]
    return out, meta["count"]

def get_many(entity, keys, select=None):
    """Records for many OpenAlex ids (100 per list call).

    Returns (found, merged, missing): found maps each requested key to its record,
    merged maps a requested key to its surviving id, missing lists keys OpenAlex
    does not have. Unmatched keys are settled one by one with get() (free).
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
        recs = list_all(entity, filter="ids.openalex:" + "|".join(chunk), select=select)
        for r in recs:
            k = oa_key(r["id"])
            if k in chunk:
                found[k] = r
        for k in chunk:
            if k in found:
                continue
            try:
                get(entity, k, select=select)
                raise OpenAlexError(f"{k} exists but was not in the list reply")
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
        with urllib.request.urlopen(req, timeout=120) as r:
            n = r.headers.get("Content-Length")
            if r.status != 200 or n is None or not n.isdigit() or int(n) > limit:
                raise OpenAlexError(f"{url}: status {r.status}, Content-Length {n}")
            data = r.read(int(n) + 1)
            return data, r.headers.get("ETag", "").strip('"')
    except urllib.error.HTTPError as e:
        raise OpenAlexError(f"{url}: HTTP {e.code}") from None
    except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
        raise OpenAlexError(f"{url}: {e}") from None

def snapshot_manifest(entity, fmt="jsonl"):
    raw, etag = _fetch_bytes(f"{SNAPSHOT}/data/{fmt}/{entity}/manifest.json", 50_000_000)
    m = _strict_json(raw)
    if not (isinstance(m, dict) and m.get("entity") == entity and m.get("format") == fmt
            and re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(m.get("date")))
            and type(m.get("record_count")) is int and isinstance(m.get("files"), list) and m["files"]):
        raise OpenAlexError(f"malformed {entity} manifest")
    if sum(f["meta"]["record_count"] for f in m["files"]) != m["record_count"]:
        raise OpenAlexError("manifest record counts do not add up")
    return m, etag

def snapshot_entity(entity, dest, max_bytes=100_000_000):
    """Download one small snapshot entity, verified, into dest/<entity>-<release>.jsonl.gz.

    Each part must match the manifest's content_length and record_count and parse in full;
    the manifest is read again afterwards and must not have changed (no mixed releases).
    OpenAlex publishes no checksums, so the sidecar records the sha256 we measured.
    """
    m, etag = snapshot_manifest(entity)
    if m.get("content_length", 0) > max_bytes:
        raise OpenAlexError(f"{entity} is {m['content_length']:,} bytes, over max_bytes")
    os.makedirs(dest, exist_ok=True)
    final = os.path.join(dest, f"{entity}-{m['date']}.jsonl.gz")
    side = final + ".json"
    if os.path.exists(final) and os.path.exists(side):
        meta = json.load(open(side))
        if (meta.get("manifest_etag") == etag and os.path.getsize(final) == meta.get("size")
                and hashlib.sha256(open(final, "rb").read()).hexdigest() == meta.get("sha256")):
            return final, meta
    fd, tmp = tempfile.mkstemp(dir=dest, prefix=f".{entity}-", suffix=".part")
    n_rec, ids = 0, set()
    try:
        with os.fdopen(fd, "wb") as out:
            for f in m["files"]:
                url = f["url"].replace("s3://openalex/", SNAPSHOT + "/")
                raw, _ = _fetch_bytes(url, f["meta"]["content_length"])
                if len(raw) != f["meta"]["content_length"]:
                    raise OpenAlexError(f"{url}: {len(raw)} bytes, manifest says {f['meta']['content_length']}")
                try:
                    rows = gzip.decompress(raw).decode("utf-8").splitlines()
                except (OSError, EOFError, zlib.error, UnicodeDecodeError) as e:
                    raise OpenAlexError(f"{url}: not a readable gzip file ({e})") from None
                rows = [r for r in rows if r.strip()]
                if len(rows) != f["meta"]["record_count"]:
                    raise OpenAlexError(f"{url}: {len(rows)} records, manifest says {f['meta']['record_count']}")
                for line in rows:
                    rid = _field(_strict_json(line.encode()), "id")
                    if rid in ids:
                        raise OpenAlexError(f"{rid} appears twice in the snapshot")
                    ids.add(rid)
                out.write(raw)
                n_rec += len(rows)
        m2, etag2 = snapshot_manifest(entity)
        if etag2 != etag or m2["date"] != m["date"]:
            raise OpenAlexError("the snapshot changed during the download; run again")
        data = open(tmp, "rb").read()
        meta = {"entity": entity, "release": m["date"], "records": n_rec, "size": len(data),
                "sha256": hashlib.sha256(data).hexdigest(), "manifest_etag": etag,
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
real = urllib.request.urlopen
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
    oa.urllib.request.urlopen = fake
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
stub([("institutions/ror:", Resp(200, {"id": "https://openalex.org/I5", "ror": "https://ror.org/0aaaaaaa1"}))])
must_raise(oa.IdentityMismatch, lambda: oa.get("institutions", "ror:0aaaaaaa2"), "ROR mismatch")
stub([("works/W1", Resp(200, W("W9")))])
must_raise(oa.Merged, lambda: oa.get("works", "W1"), "a different id back is Merged")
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
must_raise(oa.OpenAlexError, lambda: oa.list_all("works", filter="x:1"), "early empty page refused", "empty page")
stub([("works", pages(250, {1: big[1], 2: big[2]}))])
must_raise(oa.OpenAlexError, lambda: oa.list_all("works", filter="x:1"), "short page before the total refused", "short page")
stub([("works", pages(150, big, {2: 151}))])
must_raise(oa.OpenAlexError, lambda: oa.list_all("works", filter="x:1"), "count changing mid-walk refused", "count changed")
stub([("works", pages(50, {1: big[1]}))])
must_raise(oa.OpenAlexError, lambda: oa.list_all("works", filter="x:1"), "more rows than meta.count refused", "more records")
seen = stub([("works", pages(10_001, big))])
must_raise(oa.NeedsKey, lambda: oa.list_all("works", filter="x:1"), "over 10,000 without a key: NeedsKey")
check(len(seen) == 1, "NeedsKey raised before a second page is fetched")
must_raise(ValueError, lambda: oa.list_all("works", search="kelp"), "search without sort refused")
stub([("group_by", Resp(200, {"meta": {"count": 5, "groups_count": 3},
                              "group_by": [{"key": "2020", "count": 4}, {"key": "-111", "count": 1}]}))])
must_raise(oa.NeedsKey, lambda: oa.group_by("works", "publication_year"), "missing groups: NeedsKey")
stub([("group_by", Resp(200, {"meta": {"count": 5, "groups_count": 2},
                              "group_by": [{"key": "2020", "count": 4}, {"key": "-111", "count": 1}]}))])
g, n = oa.group_by("works", "publication_year")
check(g == {"2020": 4, "unknown": 1} and n == 5, "-111 bucket read as unknown")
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
stub([("manifest.json", Resp(200, good, headers={"ETag": '"e1"'})),
      ("part_0000", Resp(200, part[:15] + bytes([part[15] ^ 0xFF]) + part[16:]))])
must_raise(oa.OpenAlexError, lambda: oa.snapshot_entity("fields", "snap"), "corrupt same-size part refused")
check(open(p1, "rb").read() == before, "good cached file untouched by the failed refresh")
stub([("manifest.json", Resp(200, man(clen=len(part), n=3), headers={"ETag": '"e1"'})),
      ("part_0000", Resp(200, part))])
must_raise(oa.OpenAlexError, lambda: oa.snapshot_entity("fields", "snap"), "part with fewer records than the manifest", "records, manifest says")
stub([("manifest.json", Resp(200, good | {"record_count": 3}, headers={"ETag": '"e1"'}))])
must_raise(oa.OpenAlexError, lambda: oa.snapshot_entity("fields", "snap"), "manifest whose parts don't add up", "add up")
etags = iter(['"e1"', '"e2"'])
stub([("manifest.json", lambda u: Resp(200, good, headers={"ETag": next(etags)})), ("part_0000", Resp(200, part))])
must_raise(oa.OpenAlexError, lambda: oa.snapshot_entity("fields", "snap"), "snapshot changed mid-download", "changed")
check(not [f for f in os.listdir("snap") if f.endswith(".part")], "no partial files left behind")
oa.urllib.request.urlopen = real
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
