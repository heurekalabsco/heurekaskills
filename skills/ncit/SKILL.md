---
name: ncit
description: Look up NCI Thesaurus (CC BY 4.0) concepts through NCI's own EVS REST API, version-pinned to one monthly release — preferred names, synonyms with their source and term type, CDISC codelists with the per-codelist submission value, and retired codes followed through their merge and split history, never by name.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, ontology, clinical-trials]
covers: [nci thesaurus, ncit, nci evs, enterprise vocabulary services, evs rest api, cancer terminology, c-code, concept code, preferred name, synonym, term type, cdisc, sdtm, send, adam, codelist, controlled terminology, submission value, value set, subset, concept history, retired concept, merged concept, split concept, oncology, clinical trial data, regulatory submission, fda, gdc, ctep]
papers: [PMID:16697710, PMID:15360769]
access: [open]
datasets: ["https://api-evsrest.nci.nih.gov/api/v1/metadata/terminologies?terminology=ncit", "https://api-evsrest.nci.nih.gov/api/v1/concept/ncit_26.11e/C3224?include=synonyms,definitions,properties", "https://api-evsrest.nci.nih.gov/api/v1/concept/ncit_26.11e/C100421/history", "https://api-evsrest.nci.nih.gov/api/v1/concept/ncit_26.11e/C158542/history", "https://api-evsrest.nci.nih.gov/api/v1/concept/ncit_26.11e/C66767?include=synonyms,properties", "https://api-evsrest.nci.nih.gov/api/v1/concept/search?terminology=ncit_26.11e&subset=C66767&include=synonyms&pageSize=1000&fromRecord=0", "https://api-evsrest.nci.nih.gov/api/v1/concept/ncit_26.11e/C66731?include=synonyms,properties", "https://api-evsrest.nci.nih.gov/api/v1/concept/search?terminology=ncit_26.11e&subset=C66731&include=synonyms&pageSize=1000&fromRecord=0"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: NCIt monthly release 26.11e (2026-11-30) through the EVS REST API (api-evsrest.nci.nih.gov, live 2026-12-15) / Python 3.14 standard library only / macOS arm64, no key
  executed: 6
  unverified: 0
---

# NCI Thesaurus through EVS REST

The NCI Thesaurus (NCIt) is the National Cancer Institute's reference terminology for cancer
research and regulatory work: diseases, drugs, genes, anatomy, procedures and findings, each
with a stable C-code, a preferred name, synonyms from many contributing sources, definitions,
and membership in value sets. The CDISC controlled terminology that clinical trial datasets
(SDTM, SEND, ADaM) must use is published as NCIt subsets.

This skill reads NCIt from NCI's own EVS REST API, pinned to one monthly release per session.
It returns preferred names and synonyms with their source and term type, CDISC codelists with
the submission value a member takes in that codelist, and the current concept(s) a retired
code now means, found by following merge and split history.

The [`ols4`](../ols4/SKILL.md) skill also serves NCIt terms, through EBI's Ontology Lookup
Service. Use this skill instead when you need what only NCI's service gives: a named monthly
release, the full concept history behind retired codes, subset membership with the CDISC
submission values, and synonyms labelled with their contributing source (CDISC, GDC, CTEP and
so on).

## Terms of use

Checked at source on 2026-12-15:
https://evs.nci.nih.gov/ftp1/NCI_Thesaurus/ThesaurusTermsofUse.htm says "The NCI Thesaurus™ is
released under the Creative Commons Attribution 4.0 International license (CC BY 4.0)" and
that "The name 'NCI Thesaurus' is trademarked. Only the NCI Thesaurus™ published by the NCI can
be released under this name." That notice covers the NCIt release. When you share NCIt
content or anything built from it, credit the NCI Thesaurus (NCI Enterprise Vocabulary Services)
and the release you used, link the licence (https://creativecommons.org/licenses/by/4.0/), and
say what you changed. Don't call a modified copy "NCI Thesaurus".

Many synonyms and definitions are contributed by other organisations (CDISC, CTEP, GDC and
others), and each carries its `source`. Contributed content may also carry its contributor's
own terms; the NCIt notice doesn't say otherwise. CDISC's controlled terminology, for example,
is governed by CDISC's terms as well. Check the contributor's terms before reusing its content
outside NCIt.

The API needs no account or key.

## The data model

| Field | Meaning |
|---|---|
| `code` | The NCIt concept code, `C` followed by digits. This is the join key. Names change; codes don't. |
| `version` | The NCIt release the reply came from, such as `26.11e`. Every call in this skill names one. |
| `name` | The preferred name in that release. |
| `active`, `conceptStatus` | `active: false` with `Retired_Concept` marks a retired code. |
| `synonyms[]` | `name`, `source` (NCI, CDISC, GDC, CTEP …), `termType` (PT preferred, SY synonym, AB abbreviation …), and for CDISC terms that differ between codelists, `code`, the codelist they apply to. |
| `definitions[]` | `definition`, `source`, `type`. |
| `properties[]` | `type` and `value`, such as `Contributing_Source` or, on subsets, `Publish_Value_Set` and `Extensible_List`. |
| `history[]` | `action` (create, modify, retire, merge, split), `date`, and for some rows `replacementCode`. |

**Releases.** NCIt is released monthly (for example `26.11e`, dated 2026-11-30), with weekly
builds in between (`26.12a`, 2026-12-07). On 2026-12-15 the API held three monthly releases
(26.09d, 26.10d, 26.11e) and one weekly build. Two entries were marked `latest`: the weekly
build and the newest monthly. A request to plain `ncit` answers from the newest monthly, so this
skill never relies on that: `current_monthly()` picks the newest monthly release, every request
names it (`ncit_26.11e`), and every reply must state it (search replies echo it in
`parameters.terminology`). Only monthly releases the API lists are accepted; a weekly build, or
a release that has left the API, raises `VersionUnavailable`. The `datasets:` URLs name 26.11e,
so the nightly dataset check fails once that release leaves the API, which is the signal to
re-verify against a newer one.

## Traps measured on 2026-12-15 (release 26.11e)

- **A "retire" row's code is not a replacement.** Of the 5,631 retired concepts, 3,291 have a
  `retire` history row carrying a `replacementCode`, but that code names a broader concept the
  retired one sat under: C12241 Branchial Cleft was retired with C13036 Stomatognathic System
  Part, and one row even reads `ROOT`. Only `merge` and `split` rows name successors. Following
  every replacement code would send a retired code to its old parent. `resolve()` follows only
  merges and splits and returns the retire rows separately, as `retire_references`.
- **The replacements endpoint and the history disagree.** `/history/ncit/{code}/replacements`
  is EVS's own shortcut for retired codes. On 16 of 94 sampled retired codes it did not list the
  same successors as the concept's full history. For C100421 it reports a plain retirement, while
  the history records a merge into C98862 on the same day. This skill reads the full history.
- **Successors can themselves be retired.** C157349 merged into C157346, which later merged
  into C157350. Of the 5,631 retired codes, 2,272 lead to one active concept (19 of them through
  two merges), 2 lead to two (C158542 Myeloid Stem Cell into C13456 and C12552), and 3,357 lead
  to none. `current()` raises `Ambiguous` for the two-way cases and an error for the dead ends. It also
  raises `Ambiguous` when one branch of a split or merge reaches an active concept and another
  ends retired, because the survivor then stands for only part of the original meaning;
  `resolve()` lists those ends in `dead_branches`.
- **A survivor's history also lists the codes merged into it**, as rows whose `code` is the old
  code, and often a row merging it into itself (C98862 has `C98862 merge C98862`, the survivor's
  side of C100421's merge). Both are allowed on an active concept and never followed. A retired
  code whose only merge row names itself is refused.
- **The CDISC submission value depends on the codelist.** C17998 Unknown is `UNKNOWN` in the
  SDTM-ACN codelist and `U` in SDTM-SEX. NCIt records these as CDISC preferred terms tagged with
  the codelist's short name (`code: SDTM-SEX`). A single untagged CDISC preferred term applies
  to every codelist the concept is in, so `submission_value()` only accepts a concept taken
  from `members()` of that codelist, which confirms membership; C49503 Dose Increased has no
  SDTM-SEX value even though its CDISC term is untagged.
- **Not-found has one exact form.** An unused code returns HTTP 404 with the JSON message
  `C9999999 not found`; an unloaded release returns 404 with `Terminology not found =
  ncit_99.99z`. Only the first is `NotFound`.
- **The API host's IPv6 addresses did not answer from the test network**, so Python's default
  connection waited about 20 seconds per request before falling back to IPv4. The helper tries
  IPv4 first, but only when no HTTPS proxy is configured; behind a proxy it uses urllib's
  normal connection, which tunnels through the proxy and may hit the slow IPv6 fallback.

## Setup

Python 3 standard library only. This writes the helper module, `ncit_api.py`, into the current
directory.

```bash
cat > ncit_api.py <<'PY'
"""NCI Thesaurus (NCIt) through NCI's EVS REST API. Standard library only.

Every call names an explicit NCIt version (for example "26.11e"), and every reply must
state that version, so results from different releases are never mixed.
"""
import csv, hashlib, io, json, os, re, socket, tempfile, ssl, time, urllib.parse, urllib.request, urllib.error, http.client

BASE = "https://api-evsrest.nci.nih.gov/api/v1"
UA = "heurekaskills-ncit/1.0 (+https://heurekaskills.com)"
MAX_BYTES = 50_000_000
CODE = re.compile(r"C[0-9]+\Z")
VERSION = re.compile(r"[0-9]{2}\.[0-9]{2}[a-z]\Z")
# History actions whose replacementCode is a successor. A "retire" row can also carry a
# replacementCode, but there it names a broader concept the retired one sat under
# (C12241 Branchial Cleft -> C13036 Stomatognathic System Part), not a replacement.
SUCCESSOR_ACTIONS = ("merge", "split")


class _IPv4FirstHTTPS(http.client.HTTPSConnection):
    """The API host publishes IPv6 addresses that did not answer from the network this skill was
    tested on (2026-12-15); the default connection waits out each one before trying IPv4.
    Try IPv4 addresses first, then the rest. Used only when no proxy is configured, because a
    proxied request must go through urllib's own CONNECT tunnel."""
    def connect(self):
        infos = socket.getaddrinfo(self.host, self.port, 0, socket.SOCK_STREAM)
        infos.sort(key=lambda a: a[0] != socket.AF_INET)
        err = OSError(f"no address for {self.host}")
        for fam, typ, proto, _, addr in infos:
            sock = socket.socket(fam, typ, proto)
            sock.settimeout(self.timeout)
            try:
                sock.connect(addr)
            except OSError as e:
                sock.close(); err = e; continue
            self.sock = self._context.wrap_socket(sock, server_hostname=self.host)
            return
        raise err


class _Handler(urllib.request.HTTPSHandler):
    def https_open(self, req):
        return self.do_open(_IPv4FirstHTTPS, req, context=ssl.create_default_context())


def _opener():
    proxies = urllib.request.getproxies()
    if proxies.get("https") or proxies.get("all"):
        return urllib.request.build_opener()      # default path: honours the proxy tunnel
    return urllib.request.build_opener(_Handler)


_OPENER = _opener()


class NcitError(Exception):
    """A reply that could not be trusted, or a request that failed."""
class NotFound(NcitError):
    """EVS's exact not-found reply for the requested code."""
class VersionUnavailable(NcitError):
    """The requested NCIt version is not loaded in the API."""
class Ambiguous(NcitError):
    """A retired code leads to more than one active concept."""
    def __init__(self, msg, endpoints):
        super().__init__(msg); self.endpoints = endpoints


def _no_dupes(pairs):
    d = {}
    for k, v in pairs:
        if k in d:
            raise NcitError(f"duplicate key {k!r} in reply")
        d[k] = v
    return d


def _bad_constant(name):
    raise NcitError(f"non-standard JSON value {name}")


def _get(path, params=None, retries=3):
    """GET a JSON reply. Returns (status, body). Raises NcitError on anything untrustworthy."""
    url = f"{BASE}/{path}" + ("?" + urllib.parse.urlencode(params) if params else "")
    req = urllib.request.Request(url, headers={"Accept": "application/json", "User-Agent": UA})
    last = None
    for attempt in range(retries):
        try:
            try:
                resp = _OPENER.open(req, timeout=90)
            except urllib.error.HTTPError as e:
                resp = e
            with resp:
                status = resp.status if hasattr(resp, "status") else resp.code
                ctype = (resp.headers.get("Content-Type") or "").split(";")[0].strip().lower()
                length = resp.headers.get("Content-Length")
                body = resp.read(MAX_BYTES + 1)
            if len(body) > MAX_BYTES:
                raise NcitError(f"reply over {MAX_BYTES} bytes: {url}")
            if length is not None:
                if not length.isdigit() or int(length) != len(body):
                    raise http.client.IncompleteRead(body)
            if status >= 500:
                last = NcitError(f"HTTP {status} from {url}")
                time.sleep(2 * (attempt + 1)); continue
            if ctype != "application/json":
                raise NcitError(f"HTTP {status} with content type {ctype!r}, not JSON: {url}")
            if body.startswith(b"\xef\xbb\xbf"):
                raise NcitError(f"reply starts with a byte-order mark: {url}")
            try:
                data = json.loads(body, object_pairs_hook=_no_dupes, parse_constant=_bad_constant)
            except ValueError as e:
                raise NcitError(f"unparseable JSON from {url}: {e}") from None
            return status, data
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            last = NcitError(f"request failed for {url}: {e}")
            time.sleep(2 * (attempt + 1))
    raise last


def _check_code(code):
    if not isinstance(code, str) or not CODE.match(code):
        raise ValueError(f"not an NCIt code (C followed by digits): {code!r}")


_MONTHLY = None   # monthly releases the API holds, read once per process from its metadata


def _check_version(version):
    """A version must look like '26.11e' AND be a monthly release the API lists. Weekly builds are refused."""
    global _MONTHLY
    if not isinstance(version, str) or not VERSION.match(version):
        raise ValueError(f"not an NCIt version like '26.11e': {version!r}")
    if _MONTHLY is None:
        _MONTHLY = {v["version"] for v in versions() if v["monthly"]}
    if version not in _MONTHLY:
        raise VersionUnavailable(f"{version} is not a monthly NCIt release the API holds ({sorted(_MONTHLY)})")


def _ok(status, data, code, path):
    """Turn a non-200 into the right error; 404 is NotFound only for the exact documented reply."""
    if status == 200:
        return data
    if status == 404 and isinstance(data, dict):
        if "version" in data or "terminology" in data:
            raise NcitError(f"a 404 for {path} declared {data.get('terminology')!r} {data.get('version')!r}")
        msg = data.get("message")
        if data.get("status") == 404 and msg == f"{code} not found" and data.get("path") == f"/api/v1/{path}":
            raise NotFound(f"{code} is not in NCIt")
        if data.get("status") == 404 and isinstance(msg, str) and msg.startswith("Terminology not found = "):
            raise VersionUnavailable(msg)
    raise NcitError(f"HTTP {status} for {path}: {str(data)[:200]}")


def versions():
    """Loaded NCIt versions: list of dicts with version, date, monthly (bool), latest (bool)."""
    status, data = _get("metadata/terminologies", {"terminology": "ncit"})
    if status != 200 or not isinstance(data, list) or not data:
        raise NcitError(f"unexpected terminology list (HTTP {status})")
    out = []
    for t in data:
        if not isinstance(t, dict) or t.get("terminology") != "ncit":
            raise NcitError(f"unexpected terminology entry: {str(t)[:120]}")
        v, tags = t.get("version"), t.get("tags")
        if not isinstance(v, str) or not VERSION.match(v) or not isinstance(tags, dict):
            raise NcitError(f"malformed version entry: {str(t)[:120]}")
        out.append({"version": v, "date": t.get("date"), "monthly": tags.get("monthly") == "true",
                    "weekly": tags.get("weekly") == "true", "latest": t.get("latest") is True})
    return out


def current_monthly():
    """The current monthly NCIt release, e.g. '26.11e'. Weekly builds are not used."""
    cur = [v for v in versions() if v["monthly"] and v["latest"]]
    if len(cur) != 1:
        raise NcitError(f"expected one current monthly release, found {[v['version'] for v in cur]}")
    return cur[0]["version"]


def _check_record(rec, code, version, what="concept"):
    if not isinstance(rec, dict):
        raise NcitError(f"{what} reply is not an object")
    if rec.get("code") != code:
        raise NcitError(f"asked for {code}, reply is for {rec.get('code')!r}")
    if rec.get("terminology") != "ncit" or rec.get("version") != version:
        raise NcitError(f"asked for ncit {version}, reply is {rec.get('terminology')!r} {rec.get('version')!r}")
    if not isinstance(rec.get("name"), str) or not isinstance(rec.get("active"), bool):
        raise NcitError(f"{code}: reply lacks a name or an active flag")
    return rec


def concept(code, version, include="synonyms,definitions,properties"):
    """One concept from the named release, checked to be that code and that version."""
    _check_code(code); _check_version(version)
    path = f"concept/ncit_{version}/{code}"
    rec = _check_record(_ok(*_get(path, {"include": include}), code, path), code, version)
    if "synonyms" in include:
        _check_synonyms(rec)
    return rec


def _check_synonyms(rec):
    syns = rec.get("synonyms", [])
    if not isinstance(syns, list):
        raise NcitError(f"{rec.get('code')}: synonyms is not a list")
    for s in syns:
        # name and type always; source and termType when present (Display_Name rows carry neither).
        if not (isinstance(s, dict) and all(isinstance(s.get(k), str) and s.get(k) for k in ("name", "type"))
                and all(isinstance(s[k], str) and s[k] for k in ("source", "termType", "code") if k in s)):
            raise NcitError(f"{rec.get('code')}: malformed synonym {str(s)[:100]}")


def history(code, version):
    """The concept's full history (create, modify, retire, merge, split ...), checked."""
    _check_code(code); _check_version(version)
    path = f"concept/ncit_{version}/{code}/history"
    rec = _check_record(_ok(*_get(path), code, path), code, version, "history")
    h = rec.get("history")
    if not isinstance(h, list):
        raise NcitError(f"{code}: history missing")
    for e in h:
        if not isinstance(e, dict) or not isinstance(e.get("action"), str) or not CODE.match(str(e.get("code"))):
            raise NcitError(f"{code}: malformed history entry {str(e)[:100]}")
        rc = e.get("replacementCode")
        if rc is not None and not isinstance(rc, str):
            raise NcitError(f"{code}: malformed replacement code {rc!r}")
        if e["action"] in SUCCESSOR_ACTIONS and not (rc and CODE.match(rc)):
            raise NcitError(f"{code}: {e['action']} row without a valid successor code: {str(e)[:100]}")
        # A survivor's history also lists the codes merged or split into it
        # (code=old, replacementCode=this, action merge or split). Nothing else about another code.
        if e["code"] != code and not (rc == code and e["action"] in SUCCESSOR_ACTIONS):
            raise NcitError(f"{code}: history entry for unrelated code {e['code']}: {str(e)[:100]}")
    return rec


def resolve(code, version, _path=()):
    """Follow a code to the active concept(s) it now means, through merge and split history.

    Returns {"code", "active", "status", "endpoints": [active codes], "path": [(from, action, to)],
    "retire_references": [(code, action, reference)]}. status is "active", "replaced" (one or
    more active successors) or "retired" (no active successor). Only merge and split rows are
    followed. Codes on "retire" rows are broader concepts, not successors; they are returned in
    "retire_references", for every code along the chain, and never followed.
    """
    if code in _path:
        raise NcitError(f"history loops back to {code} via {' -> '.join(_path)}")
    rec = history(code, version)
    refs = [(code, e["action"], e["replacementCode"]) for e in rec["history"]
            if e["code"] == code and e.get("replacementCode") and e["action"] not in SUCCESSOR_ACTIONS]
    if rec["active"]:
        return {"code": code, "active": True, "status": "active", "endpoints": [code], "path": [],
                "retire_references": refs, "dead_branches": []}
    reps, self_rows = {}, False
    for e in rec["history"]:
        if e["code"] == code and e["action"] in SUCCESSOR_ACTIONS:
            if e["replacementCode"] == code:
                # The survivor's side of a merge (C98862 lists "C98862 merge C98862"). Normal on an
                # active concept; on a retired one with no other successor it explains nothing.
                self_rows = True
                continue
            reps.setdefault(e["replacementCode"], []).append(e["action"])
    if self_rows and not reps:
        raise NcitError(f"{code} is retired, and its only merge or split row names itself")
    endpoints, path, dead = [], [], []
    for rc, actions in reps.items():
        sub = resolve(rc, version, _path + (code,))
        if not sub["endpoints"]:
            dead.append(rc)
        for x in sub.get("dead_branches", []):
            if x not in dead:
                dead.append(x)
        step = (code, "+".join(sorted(set(actions))), rc)
        if step not in path:
            path.append(step)
        for x in sub["path"]:
            if x not in path:
                path.append(x)
        for x in sub["endpoints"]:
            if x not in endpoints:
                endpoints.append(x)
        for x in sub["retire_references"]:
            if x not in refs:
                refs.append(x)
    return {"code": code, "active": False, "status": "replaced" if endpoints else "retired",
            "endpoints": endpoints, "path": path, "retire_references": refs, "dead_branches": dead}


def current(code, version):
    """The one active code a code means now.

    Ambiguous when it leads to several active concepts, or to one active concept plus branches
    that end retired (the survivor then covers only part of the original meaning). NcitError when
    it leads to no active concept at all."""
    r = resolve(code, version)
    if len(r["endpoints"]) == 1 and r["dead_branches"]:
        # Part of the concept went somewhere that is no longer active; the survivor stands for
        # only its own branch, so don't hand it back as the whole answer.
        raise Ambiguous(f"{code} leads to {r['endpoints'][0]} on one branch, and to retired dead ends "
                        f"{r['dead_branches']} on others", r["endpoints"] + r["dead_branches"])
    if len(r["endpoints"]) == 1:
        return r["endpoints"][0]
    if not r["endpoints"]:
        if r["path"]:
            raise NcitError(f"{code} was merged or split ({r['path']}) but nothing it leads to is active in {version}")
        raise NcitError(f"{code} is retired in {version} with no merge or split recorded")
    raise Ambiguous(f"{code} leads to {len(r['endpoints'])} active concepts: {r['endpoints']}", r["endpoints"])


def subset(code, version):
    """A subset (value set) record with its codelist short name and the CDISC submission value, if any."""
    rec = concept(code, version, include="synonyms,properties")
    props = {p.get("type"): p.get("value") for p in rec.get("properties", []) if isinstance(p, dict)}
    if props.get("Publish_Value_Set") != "Yes":
        raise NcitError(f"{code} is not a published subset in {version}")
    ab = [s["name"] for s in rec["synonyms"] if s.get("source") == "NCI" and s.get("termType") == "AB"]
    cdisc = [s["name"] for s in rec["synonyms"] if s.get("source") == "CDISC" and s.get("termType") == "PT"]
    return {"code": code, "name": rec["name"], "version": version,
            "codelist": ab[0] if len(ab) == 1 else None,
            "cdisc_submission_value": cdisc[0] if len(cdisc) == 1 else None,
            "extensible": props.get("Extensible_List"),
            "contributing_source": [p["value"] for p in rec.get("properties", []) if p.get("type") == "Contributing_Source"]}


def members(subset_code, version, page_size=1000):
    """Every member of a subset in the named release. Count must equal the reported total."""
    _check_code(subset_code); _check_version(version)
    if not isinstance(page_size, int) or isinstance(page_size, bool) or page_size < 1:
        raise ValueError(f"page_size must be a positive integer: {page_size!r}")
    sub = subset(subset_code, version)          # a code that is not a subset raises here, never []
    out, seen, total, frm = [], set(), None, 0
    while True:
        status, data = _get("concept/search", {"terminology": f"ncit_{version}", "subset": subset_code,
                                               "include": "synonyms", "pageSize": page_size, "fromRecord": frm})
        if status != 200 or not isinstance(data, dict) or not isinstance(data.get("total"), int) or isinstance(data.get("total"), bool):
            raise NcitError(f"subset {subset_code}: bad search reply (HTTP {status})")
        p = data.get("parameters")
        if not isinstance(p, dict) or p.get("terminology") != [f"ncit_{version}"] or p.get("subset") != [subset_code] \
                or p.get("fromRecord") != frm or p.get("pageSize") != page_size:
            raise NcitError(f"subset {subset_code}: reply does not echo the request for ncit_{version} at {frm}: {str(p)[:160]}")
        if total is None:
            total = data["total"]
        elif data["total"] != total:
            raise NcitError(f"subset {subset_code}: total changed from {total} to {data['total']}")
        concepts = data.get("concepts", [] if total == 0 else None)
        if not isinstance(concepts, list):
            raise NcitError(f"subset {subset_code}: no concept list in reply")
        expected = min(page_size, total - len(out))
        if len(concepts) != expected:
            raise NcitError(f"subset {subset_code}: page at {frm} has {len(concepts)} rows, expected {expected}")
        for c in concepts:
            if not isinstance(c, dict) or not CODE.match(str(c.get("code"))) or c.get("terminology") != "ncit" \
                    or c.get("version") != version:
                raise NcitError(f"subset {subset_code}: bad member {str(c)[:100]}")
            if c["code"] in seen:
                raise NcitError(f"subset {subset_code}: {c['code']} returned twice")
            _check_synonyms(c)
            c["member_of"] = sub["codelist"] or subset_code   # membership confirmed by this listing
            seen.add(c["code"]); out.append(c)
        if len(out) == total:
            return out
        frm += len(concepts)


def submission_value(member, codelist):
    """The CDISC submission value of a member concept within one codelist (e.g. 'SDTM-ACN').

    `member` must come from members() of that same codelist, which marks it with `member_of`;
    anything else raises, so a value is never read off a concept that isn't in the codelist.

    NCIt records one CDISC preferred term per codelist when they differ, tagged with the
    codelist in the synonym's `code` field. A single untagged CDISC preferred term applies
    to every codelist the concept is in.
    """
    if member.get("member_of") != codelist:
        raise NcitError(f"{member.get('code')} is not a confirmed member of {codelist}: take it from members() of that codelist")
    syns = [s for s in member.get("synonyms", []) if s.get("source") == "CDISC" and s.get("termType") == "PT"]
    tagged = [s["name"] for s in syns if s.get("code") == codelist]
    if len(tagged) == 1:
        return tagged[0]
    if len(tagged) > 1:
        raise Ambiguous(f"{member.get('code')}: {len(tagged)} CDISC PTs for {codelist}", tagged)
    untagged = [s["name"] for s in syns if "code" not in s]
    if len(untagged) == 1:
        return untagged[0]
    raise NcitError(f"{member.get('code')}: no single CDISC submission value for {codelist} "
                    f"({len(syns)} CDISC preferred terms, {len(untagged)} untagged)")


def export_subset(subset_code, version, path):
    """Write a subset's members to a TSV (code, preferred name, CDISC submission value) and a
    sidecar JSON recording the NCIt version, the subset, the row count and the TSV's sha256.
    Written to temporary files and renamed into place only when complete."""
    sub = subset(subset_code, version)
    cdisc = "CDISC" in sub["contributing_source"]
    if cdisc and not sub["codelist"]:
        raise NcitError(f"{subset_code}: a CDISC subset without one codelist short name; submission values would be guesses")
    rows = []
    for m in members(subset_code, version):
        sv = submission_value(m, sub["codelist"]) if cdisc else ""
        rows.append((m["code"], m["name"], sv))
    rows.sort()
    buf = io.StringIO()
    w = csv.writer(buf, delimiter="\t", lineterminator="\n")
    w.writerow(["code", "name", "cdisc_submission_value"])
    w.writerows(rows)
    data = buf.getvalue().encode("utf-8")
    meta = {"terminology": "ncit", "version": version, "subset": subset_code, "subset_name": sub["name"],
            "codelist": sub["codelist"], "rows": len(rows), "bytes": len(data),
            "sha256": hashlib.sha256(data).hexdigest(),
            "source": f"{BASE}/concept/search?terminology=ncit_{version}&subset={subset_code}",
            "licence": "CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ (NCI Thesaurus, NCI EVS)"}
    d = os.path.dirname(os.path.abspath(path))
    for target, payload in ((path, data), (path + ".json", (json.dumps(meta, indent=2) + "\n").encode())):
        fd, tmp = tempfile.mkstemp(dir=d, prefix=".ncit-")
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(payload)
            os.replace(tmp, target)
        except BaseException:
            if os.path.exists(tmp):
                os.unlink(tmp)
            raise
    return meta
PY
python3 -c "import ncit_api; print('ok')"
```

## Look up a concept

```python
import ncit_api as n

v = n.current_monthly()          # e.g. "26.11e"; weekly builds are never used
c = n.concept("C3224", v)
print(c["code"], c["name"], "| NCIt", c["version"], "| active:", c["active"])
for s in c["synonyms"]:
    if s.get("source") in ("CDISC", "GDC", "NCI"):
        print(f'  {s["source"]:5} {s["termType"]:3} {s["name"]}' + (f'  [{s["code"]}]' if "code" in s else ""))
```

```text
C3224 Melanoma | NCIt 26.11e | active: True
  CDISC SY  Malignant Melanoma
  CDISC PT  MELANOMA, MALIGNANT
  GDC   PT  Melanoma
  GDC   SY  Melanoma, NOS
  NCI   SY  Malignant Melanoma
  NCI   PT  Melanoma
```

The CDISC preferred term (`MELANOMA, MALIGNANT`) is what CDISC-conformant datasets submit;
the NCI preferred name is `Melanoma`. GDC's own labels sit alongside them.

## Follow a retired code to what it means now

```python
import ncit_api as n

v = n.current_monthly()
for code in ["C3224", "C100421", "C157349", "C12241", "C158542"]:
    r = n.resolve(code, v)
    print(code, r["status"], "->", r["endpoints"], "| path:", r["path"], "| retire refs:", r["retire_references"])
try:
    n.current("C158542", v)
except n.Ambiguous as e:
    print("C158542 needs a choice:", e.endpoints)
```

```text
C3224 active -> ['C3224'] | path: [] | retire refs: []
C100421 replaced -> ['C98862'] | path: [('C100421', 'merge', 'C98862')] | retire refs: []
C157349 replaced -> ['C157350'] | path: [('C157349', 'merge', 'C157346'), ('C157346', 'merge', 'C157350')] | retire refs: []
C12241 retired -> [] | path: [] | retire refs: [('C12241', 'retire', 'C13036')]
C158542 replaced -> ['C13456', 'C12552'] | path: [('C158542', 'merge', 'C13456'), ('C158542', 'merge', 'C12552')] | retire refs: []
C158542 needs a choice: ['C13456', 'C12552']
```

C12241 is a dead end: it was retired without a successor, and its retire reference, C13036, is
the broader concept it used to sit under. Never map data to a retire reference. For
C158542, pick between the two successors by meaning; don't take the first.

## CDISC codelists and submission values

```python
import ncit_api as n

v = n.current_monthly()
for code in ["C66767", "C66731"]:
    sub = n.subset(code, v)
    print(sub["code"], sub["codelist"], "|", sub["name"], "| extensible:", sub["extensible"])
    for m in sorted(n.members(code, v), key=lambda m: m["code"]):
        print(f'  {m["code"]:8} {n.submission_value(m, sub["codelist"]):18} {m["name"]}')
```

```text
C66767 SDTM-ACN | CDISC SDTM Action Taken with Study Treatment Terminology | extensible: No
  C150826  DOSE RATE REDUCED  Dose Rate Reduced
  C17998   UNKNOWN            Unknown
  C48660   NOT APPLICABLE     Not Applicable
  C49501   DRUG INTERRUPTED   Drug Interrupted
  C49502   DRUG WITHDRAWN     Drug Withdrawn
  C49503   DOSE INCREASED     Dose Increased
  C49504   DOSE NOT CHANGED   Dose Not Changed
  C49505   DOSE REDUCED       Dose Reduced
C66731 SDTM-SEX | CDISC SDTM Sex of Individual Terminology | extensible: No
  C16576   F                  Female
  C17998   U                  Unknown
  C20197   M                  Male
  C45908   INTERSEX           Intersex
```

`extensible: No` means sponsors may not add values to the codelist. The CDISC Library and
CDISC's own quarterly packages remain the authority for which CDISC terminology version a
submission must cite; NCIt carries the same terms with NCIt release numbers, not CDISC package
dates.

## Get the files

`export_subset()` writes a codelist's members to a TSV with a sidecar recording the NCIt
release, the subset, the row count, the TSV's sha256 and the licence. Both files are written to
temporary files and renamed into place only when complete.

```python
import ncit_api as n

v = n.current_monthly()
meta = n.export_subset("C66731", v, "sdtm_sex.tsv")
print(meta["rows"], "rows from NCIt", meta["version"], "sha256", meta["sha256"][:16])
print(open("sdtm_sex.tsv").read(), end="")
```

```text
4 rows from NCIt 26.11e sha256 bb7f1ef1cf426251
code	name	cdisc_submission_value
C16576	Female	F
C17998	Unknown	U
C20197	Male	M
C45908	Intersex	INTERSEX
```

## Joining to other resources

Join on the NCIt C-code, resolved first with `current()` so retired codes point at the concept
they now mean. `clinicaltrials-gov`, `gdc`, `cbioportal`, `civic` and `dailymed` all carry NCIt
codes or NCIt-derived names; match on the code, never on a name, because names are revised
between releases while codes stay fixed. For ontology cross-walks to MONDO, EFO and others, use
`ols4`.

## Try it

**Data:** the current monthly NCIt release through the live EVS REST API (CC BY 4.0, no key).
Runs in about 15 seconds.

**Expect:**
- *Invariants:* every reply names the requested code and release; weekly builds are refused;
  failures, HTML pages, truncated or malformed replies, wrong-release replies (empty ones
  included), unrelated history rows and short subset pages raise rather than reading as
  "nothing found" (the stubbed cases).
- *Observed values (26.11e, 2026-12-15):* C3224 is Melanoma, with CDISC preferred term
  `MELANOMA, MALIGNANT`; C100421 resolves through a merge to C98862, and C157349 through two
  merges to C157350; C12241 is retired with no successor and retire reference C13036; C158542
  merged into C12552 and C13456; codelist C66767 is SDTM-ACN with 8 members; C17998 is `UNKNOWN`
  in SDTM-ACN and `U` in SDTM-SEX; the SDTM-SEX export has 4 rows.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > ncit_api.py <<'PY'
"""NCI Thesaurus (NCIt) through NCI's EVS REST API. Standard library only.

Every call names an explicit NCIt version (for example "26.11e"), and every reply must
state that version, so results from different releases are never mixed.
"""
import csv, hashlib, io, json, os, re, socket, tempfile, ssl, time, urllib.parse, urllib.request, urllib.error, http.client

BASE = "https://api-evsrest.nci.nih.gov/api/v1"
UA = "heurekaskills-ncit/1.0 (+https://heurekaskills.com)"
MAX_BYTES = 50_000_000
CODE = re.compile(r"C[0-9]+\Z")
VERSION = re.compile(r"[0-9]{2}\.[0-9]{2}[a-z]\Z")
# History actions whose replacementCode is a successor. A "retire" row can also carry a
# replacementCode, but there it names a broader concept the retired one sat under
# (C12241 Branchial Cleft -> C13036 Stomatognathic System Part), not a replacement.
SUCCESSOR_ACTIONS = ("merge", "split")


class _IPv4FirstHTTPS(http.client.HTTPSConnection):
    """The API host publishes IPv6 addresses that did not answer from the network this skill was
    tested on (2026-12-15); the default connection waits out each one before trying IPv4.
    Try IPv4 addresses first, then the rest. Used only when no proxy is configured, because a
    proxied request must go through urllib's own CONNECT tunnel."""
    def connect(self):
        infos = socket.getaddrinfo(self.host, self.port, 0, socket.SOCK_STREAM)
        infos.sort(key=lambda a: a[0] != socket.AF_INET)
        err = OSError(f"no address for {self.host}")
        for fam, typ, proto, _, addr in infos:
            sock = socket.socket(fam, typ, proto)
            sock.settimeout(self.timeout)
            try:
                sock.connect(addr)
            except OSError as e:
                sock.close(); err = e; continue
            self.sock = self._context.wrap_socket(sock, server_hostname=self.host)
            return
        raise err


class _Handler(urllib.request.HTTPSHandler):
    def https_open(self, req):
        return self.do_open(_IPv4FirstHTTPS, req, context=ssl.create_default_context())


def _opener():
    proxies = urllib.request.getproxies()
    if proxies.get("https") or proxies.get("all"):
        return urllib.request.build_opener()      # default path: honours the proxy tunnel
    return urllib.request.build_opener(_Handler)


_OPENER = _opener()


class NcitError(Exception):
    """A reply that could not be trusted, or a request that failed."""
class NotFound(NcitError):
    """EVS's exact not-found reply for the requested code."""
class VersionUnavailable(NcitError):
    """The requested NCIt version is not loaded in the API."""
class Ambiguous(NcitError):
    """A retired code leads to more than one active concept."""
    def __init__(self, msg, endpoints):
        super().__init__(msg); self.endpoints = endpoints


def _no_dupes(pairs):
    d = {}
    for k, v in pairs:
        if k in d:
            raise NcitError(f"duplicate key {k!r} in reply")
        d[k] = v
    return d


def _bad_constant(name):
    raise NcitError(f"non-standard JSON value {name}")


def _get(path, params=None, retries=3):
    """GET a JSON reply. Returns (status, body). Raises NcitError on anything untrustworthy."""
    url = f"{BASE}/{path}" + ("?" + urllib.parse.urlencode(params) if params else "")
    req = urllib.request.Request(url, headers={"Accept": "application/json", "User-Agent": UA})
    last = None
    for attempt in range(retries):
        try:
            try:
                resp = _OPENER.open(req, timeout=90)
            except urllib.error.HTTPError as e:
                resp = e
            with resp:
                status = resp.status if hasattr(resp, "status") else resp.code
                ctype = (resp.headers.get("Content-Type") or "").split(";")[0].strip().lower()
                length = resp.headers.get("Content-Length")
                body = resp.read(MAX_BYTES + 1)
            if len(body) > MAX_BYTES:
                raise NcitError(f"reply over {MAX_BYTES} bytes: {url}")
            if length is not None:
                if not length.isdigit() or int(length) != len(body):
                    raise http.client.IncompleteRead(body)
            if status >= 500:
                last = NcitError(f"HTTP {status} from {url}")
                time.sleep(2 * (attempt + 1)); continue
            if ctype != "application/json":
                raise NcitError(f"HTTP {status} with content type {ctype!r}, not JSON: {url}")
            if body.startswith(b"\xef\xbb\xbf"):
                raise NcitError(f"reply starts with a byte-order mark: {url}")
            try:
                data = json.loads(body, object_pairs_hook=_no_dupes, parse_constant=_bad_constant)
            except ValueError as e:
                raise NcitError(f"unparseable JSON from {url}: {e}") from None
            return status, data
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            last = NcitError(f"request failed for {url}: {e}")
            time.sleep(2 * (attempt + 1))
    raise last


def _check_code(code):
    if not isinstance(code, str) or not CODE.match(code):
        raise ValueError(f"not an NCIt code (C followed by digits): {code!r}")


_MONTHLY = None   # monthly releases the API holds, read once per process from its metadata


def _check_version(version):
    """A version must look like '26.11e' AND be a monthly release the API lists. Weekly builds are refused."""
    global _MONTHLY
    if not isinstance(version, str) or not VERSION.match(version):
        raise ValueError(f"not an NCIt version like '26.11e': {version!r}")
    if _MONTHLY is None:
        _MONTHLY = {v["version"] for v in versions() if v["monthly"]}
    if version not in _MONTHLY:
        raise VersionUnavailable(f"{version} is not a monthly NCIt release the API holds ({sorted(_MONTHLY)})")


def _ok(status, data, code, path):
    """Turn a non-200 into the right error; 404 is NotFound only for the exact documented reply."""
    if status == 200:
        return data
    if status == 404 and isinstance(data, dict):
        if "version" in data or "terminology" in data:
            raise NcitError(f"a 404 for {path} declared {data.get('terminology')!r} {data.get('version')!r}")
        msg = data.get("message")
        if data.get("status") == 404 and msg == f"{code} not found" and data.get("path") == f"/api/v1/{path}":
            raise NotFound(f"{code} is not in NCIt")
        if data.get("status") == 404 and isinstance(msg, str) and msg.startswith("Terminology not found = "):
            raise VersionUnavailable(msg)
    raise NcitError(f"HTTP {status} for {path}: {str(data)[:200]}")


def versions():
    """Loaded NCIt versions: list of dicts with version, date, monthly (bool), latest (bool)."""
    status, data = _get("metadata/terminologies", {"terminology": "ncit"})
    if status != 200 or not isinstance(data, list) or not data:
        raise NcitError(f"unexpected terminology list (HTTP {status})")
    out = []
    for t in data:
        if not isinstance(t, dict) or t.get("terminology") != "ncit":
            raise NcitError(f"unexpected terminology entry: {str(t)[:120]}")
        v, tags = t.get("version"), t.get("tags")
        if not isinstance(v, str) or not VERSION.match(v) or not isinstance(tags, dict):
            raise NcitError(f"malformed version entry: {str(t)[:120]}")
        out.append({"version": v, "date": t.get("date"), "monthly": tags.get("monthly") == "true",
                    "weekly": tags.get("weekly") == "true", "latest": t.get("latest") is True})
    return out


def current_monthly():
    """The current monthly NCIt release, e.g. '26.11e'. Weekly builds are not used."""
    cur = [v for v in versions() if v["monthly"] and v["latest"]]
    if len(cur) != 1:
        raise NcitError(f"expected one current monthly release, found {[v['version'] for v in cur]}")
    return cur[0]["version"]


def _check_record(rec, code, version, what="concept"):
    if not isinstance(rec, dict):
        raise NcitError(f"{what} reply is not an object")
    if rec.get("code") != code:
        raise NcitError(f"asked for {code}, reply is for {rec.get('code')!r}")
    if rec.get("terminology") != "ncit" or rec.get("version") != version:
        raise NcitError(f"asked for ncit {version}, reply is {rec.get('terminology')!r} {rec.get('version')!r}")
    if not isinstance(rec.get("name"), str) or not isinstance(rec.get("active"), bool):
        raise NcitError(f"{code}: reply lacks a name or an active flag")
    return rec


def concept(code, version, include="synonyms,definitions,properties"):
    """One concept from the named release, checked to be that code and that version."""
    _check_code(code); _check_version(version)
    path = f"concept/ncit_{version}/{code}"
    rec = _check_record(_ok(*_get(path, {"include": include}), code, path), code, version)
    if "synonyms" in include:
        _check_synonyms(rec)
    return rec


def _check_synonyms(rec):
    syns = rec.get("synonyms", [])
    if not isinstance(syns, list):
        raise NcitError(f"{rec.get('code')}: synonyms is not a list")
    for s in syns:
        # name and type always; source and termType when present (Display_Name rows carry neither).
        if not (isinstance(s, dict) and all(isinstance(s.get(k), str) and s.get(k) for k in ("name", "type"))
                and all(isinstance(s[k], str) and s[k] for k in ("source", "termType", "code") if k in s)):
            raise NcitError(f"{rec.get('code')}: malformed synonym {str(s)[:100]}")


def history(code, version):
    """The concept's full history (create, modify, retire, merge, split ...), checked."""
    _check_code(code); _check_version(version)
    path = f"concept/ncit_{version}/{code}/history"
    rec = _check_record(_ok(*_get(path), code, path), code, version, "history")
    h = rec.get("history")
    if not isinstance(h, list):
        raise NcitError(f"{code}: history missing")
    for e in h:
        if not isinstance(e, dict) or not isinstance(e.get("action"), str) or not CODE.match(str(e.get("code"))):
            raise NcitError(f"{code}: malformed history entry {str(e)[:100]}")
        rc = e.get("replacementCode")
        if rc is not None and not isinstance(rc, str):
            raise NcitError(f"{code}: malformed replacement code {rc!r}")
        if e["action"] in SUCCESSOR_ACTIONS and not (rc and CODE.match(rc)):
            raise NcitError(f"{code}: {e['action']} row without a valid successor code: {str(e)[:100]}")
        # A survivor's history also lists the codes merged or split into it
        # (code=old, replacementCode=this, action merge or split). Nothing else about another code.
        if e["code"] != code and not (rc == code and e["action"] in SUCCESSOR_ACTIONS):
            raise NcitError(f"{code}: history entry for unrelated code {e['code']}: {str(e)[:100]}")
    return rec


def resolve(code, version, _path=()):
    """Follow a code to the active concept(s) it now means, through merge and split history.

    Returns {"code", "active", "status", "endpoints": [active codes], "path": [(from, action, to)],
    "retire_references": [(code, action, reference)]}. status is "active", "replaced" (one or
    more active successors) or "retired" (no active successor). Only merge and split rows are
    followed. Codes on "retire" rows are broader concepts, not successors; they are returned in
    "retire_references", for every code along the chain, and never followed.
    """
    if code in _path:
        raise NcitError(f"history loops back to {code} via {' -> '.join(_path)}")
    rec = history(code, version)
    refs = [(code, e["action"], e["replacementCode"]) for e in rec["history"]
            if e["code"] == code and e.get("replacementCode") and e["action"] not in SUCCESSOR_ACTIONS]
    if rec["active"]:
        return {"code": code, "active": True, "status": "active", "endpoints": [code], "path": [],
                "retire_references": refs, "dead_branches": []}
    reps, self_rows = {}, False
    for e in rec["history"]:
        if e["code"] == code and e["action"] in SUCCESSOR_ACTIONS:
            if e["replacementCode"] == code:
                # The survivor's side of a merge (C98862 lists "C98862 merge C98862"). Normal on an
                # active concept; on a retired one with no other successor it explains nothing.
                self_rows = True
                continue
            reps.setdefault(e["replacementCode"], []).append(e["action"])
    if self_rows and not reps:
        raise NcitError(f"{code} is retired, and its only merge or split row names itself")
    endpoints, path, dead = [], [], []
    for rc, actions in reps.items():
        sub = resolve(rc, version, _path + (code,))
        if not sub["endpoints"]:
            dead.append(rc)
        for x in sub.get("dead_branches", []):
            if x not in dead:
                dead.append(x)
        step = (code, "+".join(sorted(set(actions))), rc)
        if step not in path:
            path.append(step)
        for x in sub["path"]:
            if x not in path:
                path.append(x)
        for x in sub["endpoints"]:
            if x not in endpoints:
                endpoints.append(x)
        for x in sub["retire_references"]:
            if x not in refs:
                refs.append(x)
    return {"code": code, "active": False, "status": "replaced" if endpoints else "retired",
            "endpoints": endpoints, "path": path, "retire_references": refs, "dead_branches": dead}


def current(code, version):
    """The one active code a code means now.

    Ambiguous when it leads to several active concepts, or to one active concept plus branches
    that end retired (the survivor then covers only part of the original meaning). NcitError when
    it leads to no active concept at all."""
    r = resolve(code, version)
    if len(r["endpoints"]) == 1 and r["dead_branches"]:
        # Part of the concept went somewhere that is no longer active; the survivor stands for
        # only its own branch, so don't hand it back as the whole answer.
        raise Ambiguous(f"{code} leads to {r['endpoints'][0]} on one branch, and to retired dead ends "
                        f"{r['dead_branches']} on others", r["endpoints"] + r["dead_branches"])
    if len(r["endpoints"]) == 1:
        return r["endpoints"][0]
    if not r["endpoints"]:
        if r["path"]:
            raise NcitError(f"{code} was merged or split ({r['path']}) but nothing it leads to is active in {version}")
        raise NcitError(f"{code} is retired in {version} with no merge or split recorded")
    raise Ambiguous(f"{code} leads to {len(r['endpoints'])} active concepts: {r['endpoints']}", r["endpoints"])


def subset(code, version):
    """A subset (value set) record with its codelist short name and the CDISC submission value, if any."""
    rec = concept(code, version, include="synonyms,properties")
    props = {p.get("type"): p.get("value") for p in rec.get("properties", []) if isinstance(p, dict)}
    if props.get("Publish_Value_Set") != "Yes":
        raise NcitError(f"{code} is not a published subset in {version}")
    ab = [s["name"] for s in rec["synonyms"] if s.get("source") == "NCI" and s.get("termType") == "AB"]
    cdisc = [s["name"] for s in rec["synonyms"] if s.get("source") == "CDISC" and s.get("termType") == "PT"]
    return {"code": code, "name": rec["name"], "version": version,
            "codelist": ab[0] if len(ab) == 1 else None,
            "cdisc_submission_value": cdisc[0] if len(cdisc) == 1 else None,
            "extensible": props.get("Extensible_List"),
            "contributing_source": [p["value"] for p in rec.get("properties", []) if p.get("type") == "Contributing_Source"]}


def members(subset_code, version, page_size=1000):
    """Every member of a subset in the named release. Count must equal the reported total."""
    _check_code(subset_code); _check_version(version)
    if not isinstance(page_size, int) or isinstance(page_size, bool) or page_size < 1:
        raise ValueError(f"page_size must be a positive integer: {page_size!r}")
    sub = subset(subset_code, version)          # a code that is not a subset raises here, never []
    out, seen, total, frm = [], set(), None, 0
    while True:
        status, data = _get("concept/search", {"terminology": f"ncit_{version}", "subset": subset_code,
                                               "include": "synonyms", "pageSize": page_size, "fromRecord": frm})
        if status != 200 or not isinstance(data, dict) or not isinstance(data.get("total"), int) or isinstance(data.get("total"), bool):
            raise NcitError(f"subset {subset_code}: bad search reply (HTTP {status})")
        p = data.get("parameters")
        if not isinstance(p, dict) or p.get("terminology") != [f"ncit_{version}"] or p.get("subset") != [subset_code] \
                or p.get("fromRecord") != frm or p.get("pageSize") != page_size:
            raise NcitError(f"subset {subset_code}: reply does not echo the request for ncit_{version} at {frm}: {str(p)[:160]}")
        if total is None:
            total = data["total"]
        elif data["total"] != total:
            raise NcitError(f"subset {subset_code}: total changed from {total} to {data['total']}")
        concepts = data.get("concepts", [] if total == 0 else None)
        if not isinstance(concepts, list):
            raise NcitError(f"subset {subset_code}: no concept list in reply")
        expected = min(page_size, total - len(out))
        if len(concepts) != expected:
            raise NcitError(f"subset {subset_code}: page at {frm} has {len(concepts)} rows, expected {expected}")
        for c in concepts:
            if not isinstance(c, dict) or not CODE.match(str(c.get("code"))) or c.get("terminology") != "ncit" \
                    or c.get("version") != version:
                raise NcitError(f"subset {subset_code}: bad member {str(c)[:100]}")
            if c["code"] in seen:
                raise NcitError(f"subset {subset_code}: {c['code']} returned twice")
            _check_synonyms(c)
            c["member_of"] = sub["codelist"] or subset_code   # membership confirmed by this listing
            seen.add(c["code"]); out.append(c)
        if len(out) == total:
            return out
        frm += len(concepts)


def submission_value(member, codelist):
    """The CDISC submission value of a member concept within one codelist (e.g. 'SDTM-ACN').

    `member` must come from members() of that same codelist, which marks it with `member_of`;
    anything else raises, so a value is never read off a concept that isn't in the codelist.

    NCIt records one CDISC preferred term per codelist when they differ, tagged with the
    codelist in the synonym's `code` field. A single untagged CDISC preferred term applies
    to every codelist the concept is in.
    """
    if member.get("member_of") != codelist:
        raise NcitError(f"{member.get('code')} is not a confirmed member of {codelist}: take it from members() of that codelist")
    syns = [s for s in member.get("synonyms", []) if s.get("source") == "CDISC" and s.get("termType") == "PT"]
    tagged = [s["name"] for s in syns if s.get("code") == codelist]
    if len(tagged) == 1:
        return tagged[0]
    if len(tagged) > 1:
        raise Ambiguous(f"{member.get('code')}: {len(tagged)} CDISC PTs for {codelist}", tagged)
    untagged = [s["name"] for s in syns if "code" not in s]
    if len(untagged) == 1:
        return untagged[0]
    raise NcitError(f"{member.get('code')}: no single CDISC submission value for {codelist} "
                    f"({len(syns)} CDISC preferred terms, {len(untagged)} untagged)")


def export_subset(subset_code, version, path):
    """Write a subset's members to a TSV (code, preferred name, CDISC submission value) and a
    sidecar JSON recording the NCIt version, the subset, the row count and the TSV's sha256.
    Written to temporary files and renamed into place only when complete."""
    sub = subset(subset_code, version)
    cdisc = "CDISC" in sub["contributing_source"]
    if cdisc and not sub["codelist"]:
        raise NcitError(f"{subset_code}: a CDISC subset without one codelist short name; submission values would be guesses")
    rows = []
    for m in members(subset_code, version):
        sv = submission_value(m, sub["codelist"]) if cdisc else ""
        rows.append((m["code"], m["name"], sv))
    rows.sort()
    buf = io.StringIO()
    w = csv.writer(buf, delimiter="\t", lineterminator="\n")
    w.writerow(["code", "name", "cdisc_submission_value"])
    w.writerows(rows)
    data = buf.getvalue().encode("utf-8")
    meta = {"terminology": "ncit", "version": version, "subset": subset_code, "subset_name": sub["name"],
            "codelist": sub["codelist"], "rows": len(rows), "bytes": len(data),
            "sha256": hashlib.sha256(data).hexdigest(),
            "source": f"{BASE}/concept/search?terminology=ncit_{version}&subset={subset_code}",
            "licence": "CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ (NCI Thesaurus, NCI EVS)"}
    d = os.path.dirname(os.path.abspath(path))
    for target, payload in ((path, data), (path + ".json", (json.dumps(meta, indent=2) + "\n").encode())):
        fd, tmp = tempfile.mkstemp(dir=d, prefix=".ncit-")
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(payload)
            os.replace(tmp, target)
        except BaseException:
            if os.path.exists(tmp):
                os.unlink(tmp)
            raise
    return meta
PY
cat > try_it.py <<'PY'
"""Try it: live checks against the current monthly NCIt, then stubbed failure cases."""
import io, json, os, hashlib, signal, time
import ncit_api as n

passed = 0
def ok(cond, what):
    global passed
    if not cond:
        raise SystemExit(f"FAIL: {what}")
    passed += 1
    print("ok  ", what)

def raises(exc, fn, what, text=None):
    try:
        fn()
    except exc as e:
        if type(e) is not exc and not (exc is n.NcitError and type(e) is n.NcitError):
            raise SystemExit(f"FAIL: {what}: raised {type(e).__name__}, wanted {exc.__name__}: {e}")
        if text and text not in str(e):
            raise SystemExit(f"FAIL: {what}: message {str(e)!r} lacks {text!r}")
        ok(True, what)
        return e
    except Exception as e:
        raise SystemExit(f"FAIL: {what}: raised {type(e).__name__}, wanted {exc.__name__}: {e}")
    raise SystemExit(f"FAIL: {what}: nothing raised")

def value(fn, what):
    """Run fn; any exception is a named failure, not a crash."""
    try:
        return fn()
    except Exception as e:
        raise SystemExit(f"FAIL: {what}: raised {type(e).__name__}: {e}")

# ---- live -----------------------------------------------------------------
v = n.current_monthly()
ok(bool(n.VERSION.match(v)), f"current monthly release is a version string ({v})")
c = n.concept("C3224", v)
ok(c["name"] == "Melanoma" and c["version"] == v and c["active"] is True, "C3224 is Melanoma, active, from that release")
ok(any(s["source"] == "CDISC" and s["termType"] == "PT" and s["name"] == "MELANOMA, MALIGNANT" for s in c["synonyms"]),
   "C3224 carries the CDISC preferred term MELANOMA, MALIGNANT")
raises(n.NotFound, lambda: n.concept("C9999999", v), "an unused code is NotFound")
raises(n.VersionUnavailable, lambda: n.concept("C3224", "99.99z"), "an unloaded release is VersionUnavailable")
r = n.resolve("C100421", v)
ok(r["status"] == "replaced" and r["endpoints"] == ["C98862"] and r["path"] == [("C100421", "merge", "C98862")],
   "C100421 resolves through its merge to C98862")
r = n.resolve("C157349", v)
ok(r["endpoints"] == ["C157350"] and len(r["path"]) == 2, "C157349 resolves through two merges to C157350")
r = n.resolve("C12241", v)
ok(r["status"] == "retired" and r["endpoints"] == [] and ("C12241", "retire", "C13036") in r["retire_references"],
   "C12241 is retired with no successor; its retire reference C13036 is reported, not followed")
e = raises(n.Ambiguous, lambda: n.current("C158542", v), "C158542 merged into two concepts: current() is Ambiguous")
ok(sorted(e.endpoints) == ["C12552", "C13456"], "the two successors are C12552 and C13456")
s = n.subset("C66767", v)
ok(s["codelist"] == "SDTM-ACN" and s["cdisc_submission_value"] == "ACN", "C66767 is the SDTM-ACN codelist")
m = n.members("C66767", v)
ok(sorted(x["code"] for x in m) == ["C150826", "C17998", "C48660", "C49501", "C49502", "C49503", "C49504", "C49505"],
   "SDTM-ACN has its 8 members")
unk = [x for x in m if x["code"] == "C17998"][0]
ok(n.submission_value(unk, "SDTM-ACN") == "UNKNOWN", "C17998 is submitted as UNKNOWN in SDTM-ACN")
unk_sex = [x for x in n.members("C66731", v) if x["code"] == "C17998"][0]
ok(n.submission_value(unk_sex, "SDTM-SEX") == "U", "...and as U in SDTM-SEX")
inc = [x for x in m if x["code"] == "C49503"][0]
raises(n.NcitError, lambda: n.submission_value(inc, "SDTM-SEX"), "C49503 (an SDTM-ACN member) has no SDTM-SEX value", "not a confirmed member")
meta = n.export_subset("C66731", v, "sdtm_sex.tsv")
data = open("sdtm_sex.tsv", "rb").read()
ok(meta["rows"] == 4 and meta["version"] == v and hashlib.sha256(data).hexdigest() == meta["sha256"]
   and json.load(open("sdtm_sex.tsv.json"))["sha256"] == meta["sha256"], "export writes 4 rows and a matching sidecar")
ok(b"C17998\tUnknown\tU\n" in data and b"C16576\tFemale\tF\n" in data, "export carries the SDTM-SEX submission values")

# ---- stubbed failures: the HTTP boundary --------------------------------------
def _timeout(sig, frame):
    raise SystemExit("FAIL: the stubbed phase did not finish within 120 s (a loop that never ends)")
signal.signal(signal.SIGALRM, _timeout); signal.alarm(120)
real_open, real_sleep = n._OPENER.open, time.sleep
n.time.sleep = lambda s: None

class Fake:
    def __init__(self, status, body, ctype="application/json", length="auto"):
        self.status, self.code, self._b = status, status, body
        self.headers = {"Content-Type": ctype}
        if length == "auto":
            self.headers["Content-Length"] = str(len(body))
        elif length is not None:
            self.headers["Content-Length"] = length
    def read(self, k=-1): return self._b
    def __enter__(self): return self
    def __exit__(self, *a): return False

def serve(*replies):
    q = list(replies)
    def open_(req, timeout=None):
        if not q:
            raise AssertionError("unexpected extra request")
        return q.pop(0)
    n._OPENER.open = open_

serve(Fake(200, b"<html>maintenance</html>", "text/html"))
raises(n.NcitError, lambda: n._get("x"), "an HTML page is a failure, not data", "not JSON")
serve(Fake(200, b"\xef\xbb\xbf{}"))
raises(n.NcitError, lambda: n._get("x"), "a byte-order mark is refused", "byte-order")
serve(*[Fake(200, b'{"a":1}', length="99")] * 3)
raises(n.NcitError, lambda: n._get("x"), "a body shorter than Content-Length is retried, then refused", "request failed")
serve(Fake(200, b'{"a":1,"a":2}'))
raises(n.NcitError, lambda: n._get("x"), "duplicate JSON keys are refused", "duplicate")
serve(Fake(200, b'{"a":NaN}'))
raises(n.NcitError, lambda: n._get("x"), "NaN in JSON is refused", "non-standard")
serve(*[Fake(503, b'{"error":"busy"}')] * 3)
raises(n.NcitError, lambda: n._get("x"), "repeated 5xx is retried, then a failure", "HTTP 503")
serve(Fake(503, b'{"error":"busy"}'), Fake(502, b'{"error":"busy"}'), Fake(200, b'{"a":1}'))
ok(value(lambda: n._get("x"), "a 5xx is retried") == (200, {"a": 1}), "a 5xx is retried and a later 200 is used")
serve(Fake(200, b"x" * 10, length=None))
n.MAX_BYTES, keep = 5, n.MAX_BYTES
raises(n.NcitError, lambda: n._get("x"), "a reply over the byte cap is refused", "over")
n.MAX_BYTES = keep
n._OPENER.open = real_open

# ---- stubbed failures: the logic ---------------------------------------------
real_get = n._get
def routes(table):
    def get(path, params=None, retries=3):
        key = path if params is None else (path, tuple(sorted((k, str(v)) for k, v in params.items())))
        if path in table: return table[path]
        if key in table: return table[key]
        raise AssertionError(f"unexpected request {path} {params}")
    n._get = get
V = "26.11e"
n._MONTHLY = {"26.11e", "26.10d"}
def rec(code, active=True, version=V, history=None, **kw):
    d = {"code": code, "name": "N " + code, "terminology": "ncit", "version": version, "active": active}
    if history is not None: d["history"] = history
    d.update(kw); return d

routes({f"concept/ncit_{V}/C1": (200, rec("C2"))})
raises(n.NcitError, lambda: n.concept("C1", V, include="minimal"), "a reply for another code is refused", "reply is for")
routes({f"concept/ncit_{V}/C1": (200, rec("C1", version="26.10d"))})
raises(n.NcitError, lambda: n.concept("C1", V, include="minimal"), "a reply from another release is refused", "26.10d")
p = f"concept/ncit_{V}/C1"
routes({p: (404, {"status": 404, "message": "C1 not found", "path": f"/api/v1/{p}"})})
raises(n.NotFound, lambda: n.concept("C1", V, include="minimal"), "the exact not-found reply is NotFound")
routes({p: (404, {"status": 404, "message": "Not Found", "path": f"/api/v1/{p}"})})
raises(n.NcitError, lambda: n.concept("C1", V, include="minimal"), "any other 404 is a failure, not NotFound", "HTTP 404")
routes({p: (404, {"status": 404, "message": "C1 not found", "path": f"/api/v1/{p}", "version": "26.10d"})})
raises(n.NcitError, lambda: n.concept("C1", V, include="minimal"), "a 404 declaring another release is not NotFound", "declared")
routes({p: (404, {"status": 404, "message": "Terminology not found = ncit_26.11e", "path": f"/api/v1/{p}"})})
raises(n.VersionUnavailable, lambda: n.concept("C1", V, include="minimal"), "the API's unloaded-release reply is VersionUnavailable")
routes({})
raises(n.VersionUnavailable, lambda: n.concept("C1", "26.12a", include="minimal"), "a weekly build is refused before any request")
raises(ValueError, lambda: n.concept("C1", "26.11", include="minimal"), "a malformed version is refused before any request")
routes({p: (200, rec("C1", synonyms={}))})
raises(n.NcitError, lambda: n.concept("C1", V), "a synonym container that is not a list is refused", "not a list")
routes({p: (200, rec("C1", synonyms=[{"name": "X", "source": "NCI", "termType": "PT"}]))})
raises(n.NcitError, lambda: n.concept("C1", V), "a synonym without a type is refused", "malformed synonym")
routes({p: (200, rec("C1", synonyms=[{"name": "X", "type": "FULL_SYN", "source": "", "termType": "PT"}]))})
raises(n.NcitError, lambda: n.concept("C1", V), "a synonym with an empty source is refused", "malformed synonym")
routes({p: (200, rec("C1", synonyms=[{"name": None, "type": "FULL_SYN", "source": "CDISC", "termType": "PT"}]))})
raises(n.NcitError, lambda: n.concept("C1", V), "a CDISC preferred term with no name is refused", "malformed synonym")
routes({p: (404, {"status": 404, "message": "C1 not found", "path": "/api/v1/elsewhere"})})
raises(n.NcitError, lambda: n.concept("C1", V, include="minimal"), "a not-found naming another path is a failure", "HTTP 404")
raises(ValueError, lambda: n.concept("c3224", V), "a malformed code is refused before any request")

H = lambda c: f"concept/ncit_{V}/{c}/history"
routes({H("C1"): (200, rec("C1", False, history=[{"code": "C1", "action": "merge", "replacementCode": "C2"}])),
        H("C2"): (200, rec("C2", False, history=[{"code": "C2", "action": "merge", "replacementCode": "C1"}]))})
raises(n.NcitError, lambda: n.resolve("C1", V), "a merge loop is refused", "loops")
routes({H("C1"): (200, rec("C1", False, history=[{"code": "C1", "action": "split", "replacementCode": "C2"},
                                                 {"code": "C1", "action": "split", "replacementCode": "C3"}])),
        H("C2"): (200, rec("C2", history=[])), H("C3"): (200, rec("C3", history=[]))})
e = raises(n.Ambiguous, lambda: n.current("C1", V), "a split into two active concepts is Ambiguous")
ok(e.endpoints == ["C2", "C3"], "both split successors are listed")
routes({H("C1"): (200, rec("C1", False, history=[{"code": "C1", "action": "retire", "replacementCode": "C9"}]))})
r = n.resolve("C1", V)
ok(r["status"] == "retired" and r["retire_references"] == [("C1", "retire", "C9")], "a retire reference is reported, never followed")
routes({H("C1"): (200, rec("C1", False, history=[{"code": "C1", "action": "split", "replacementCode": "C2"},
                                                 {"code": "C1", "action": "split", "replacementCode": "C3"}])),
        H("C2"): (200, rec("C2", False, history=[{"code": "C2", "action": "merge", "replacementCode": "C4"}])),
        H("C3"): (200, rec("C3", False, history=[{"code": "C3", "action": "merge", "replacementCode": "C4"}])),
        H("C4"): (200, rec("C4", history=[]))})
ok(value(lambda: n.current("C1", V), "converging branches") == "C4", "a split whose branches merge back into one concept resolves to it")
routes({H("C1"): (200, rec("C1", False, history=[{"code": "C1", "action": "split", "replacementCode": "C2"},
                                                 {"code": "C1", "action": "split", "replacementCode": "C3"}])),
        H("C2"): (200, rec("C2", history=[])), H("C3"): (200, rec("C3", False, history=[]))})
e = raises(n.Ambiguous, lambda: n.current("C1", V), "a split with one live branch and one dead end is Ambiguous")
ok(e.endpoints == ["C2", "C3"], "...listing the live concept and the dead end")
routes({H("C1"): (200, rec("C1", False, history=[{"code": "C1", "action": "merge", "replacementCode": "C1"}]))})
raises(n.NcitError, lambda: n.resolve("C1", V), "a retired code whose only merge names itself is refused", "names itself")
routes({H("C5"): (200, rec("C5", True, history=[{"code": "C5", "action": "merge", "replacementCode": "C5"}]))})
ok(n.resolve("C5", V)["endpoints"] == ["C5"], "an active survivor's own merge row is allowed")
routes({H("C2"): (200, rec("C2", True, history=[{"code": "C3", "action": "retire", "replacementCode": "C2"}]))})
raises(n.NcitError, lambda: n.history("C2", V), "another code's retire row is refused", "unrelated")
routes({H("C2"): (200, rec("C2", False, history=[{"code": "C2", "action": "merge", "replacementCode": "C4"}])),
        H("C4"): (200, rec("C4", False, history=[{"code": "C4", "action": "retire", "replacementCode": "ROOT"}]))})
r = n.resolve("C2", V)
ok(r["status"] == "retired" and r["retire_references"] == [("C4", "retire", "ROOT")], "retire references along a chain are kept")
raises(n.NcitError, lambda: n.current("C2", V), "a merge into a dead end says it was merged", "merged or split")
routes({H("C1"): (200, rec("C1", False, history=[{"code": "C1", "action": "merge"}]))})
raises(n.NcitError, lambda: n.resolve("C1", V), "a merge row with no successor is refused", "without a valid successor")
routes({H("C1"): (200, rec("C1", False, history=[{"code": "C5", "action": "merge", "replacementCode": "C6"}]))})
raises(n.NcitError, lambda: n.history("C1", V), "a history row about an unrelated code is refused", "unrelated")
routes({H("C2"): (200, rec("C2", True, history=[{"code": "C1", "action": "merge", "replacementCode": "C2"}]))})
ok(n.history("C2", V)["history"][0]["code"] == "C1", "a survivor's history may list the code merged into it")

SUB7 = {(f"concept/ncit_{V}/C7", (("include", "synonyms,properties"),)): (200, rec("C7",
    synonyms=[{"name": "SDTM-X", "type": "FULL_SYN", "source": "NCI", "termType": "AB"}],
    properties=[{"type": "Publish_Value_Set", "value": "Yes"}]))}
def routes7(table): routes({**SUB7, **table})
def S(frm, page=1000):
    return ("concept/search", tuple(sorted({"terminology": f"ncit_{V}", "subset": "C7", "include": "synonyms",
                                             "pageSize": str(page), "fromRecord": str(frm)}.items())))
def m_(code, version=V, term="ncit"): return {"code": code, "name": code, "terminology": term, "version": version, "synonyms": []}
def SR(total, concepts, frm, page=2, version=V):
    d = {"total": total, "parameters": {"terminology": [f"ncit_{version}"], "subset": ["C7"], "fromRecord": frm, "pageSize": page}}
    if concepts is not None: d["concepts"] = concepts
    return (200, d)
routes7({S(0, 2): SR(3, [m_("C1"), m_("C2")], 0), S(2, 2): SR(3, [], 2)})
raises(n.NcitError, lambda: n.members("C7", V, page_size=2), "a subset that ends early is refused", "expected 1")
routes7({S(0, 2): SR(3, [m_("C1"), m_("C2")], 0), S(2, 2): SR(3, [m_("C2")], 2)})
raises(n.NcitError, lambda: n.members("C7", V, page_size=2), "a member returned twice is refused", "twice")
routes7({S(0, 2): SR(3, [m_("C1"), m_("C2")], 0), S(2, 2): SR(4, [m_("C3"), m_("C4")], 2)})
raises(n.NcitError, lambda: n.members("C7", V, page_size=2), "a total that changes mid-walk is refused", "total changed")
routes7({S(0, 2): SR(2, [m_("C1"), m_("C2", "26.10d")], 0)})
raises(n.NcitError, lambda: n.members("C7", V, page_size=2), "a member from another release is refused", "bad member")
routes7({S(0, 2): SR(2, [m_("C1"), m_("C2"), m_("C3")], 0)})
raises(n.NcitError, lambda: n.members("C7", V, page_size=2), "an over-full page is refused", "expected 2")
routes7({S(0, 2): (200, {"total": True, "concepts": [], "parameters": SR(0, None, 0)[1]["parameters"]})})
raises(n.NcitError, lambda: n.members("C7", V, page_size=2), "a non-integer total is refused", "bad search reply")
routes7({S(0, 2): SR(3, [m_("C1"), m_("C2")], 0), S(2, 2): SR(3, [m_("C3")], 2)})
ok([x["code"] for x in n.members("C7", V, page_size=2)] == ["C1", "C2", "C3"], "a two-page subset is walked to its total")
routes7({S(0, 2): SR(0, None, 0, version="26.10d")})
raises(n.NcitError, lambda: n.members("C7", V, page_size=2), "an empty reply for another release is not an empty subset", "does not echo")
routes7({S(0, 2): (200, {"total": 0})})
raises(n.NcitError, lambda: n.members("C7", V, page_size=2), "an empty reply with no echo of the request is refused", "does not echo")
routes7({S(0, 2): SR(2, [m_("C1"), m_("C2", term="go")], 0)})
raises(n.NcitError, lambda: n.members("C7", V, page_size=2), "a member from another terminology is refused", "bad member")
routes7({S(0, 2): SR(1, [dict(m_("C1"), synonyms=[{"name": "A", "type": "FULL_SYN", "source": 7}])], 0)})
raises(n.NcitError, lambda: n.members("C7", V, page_size=2), "a member with a malformed synonym is refused", "malformed synonym")
routes({})
raises(ValueError, lambda: n.members("C7", V, page_size=0), "a page size of 0 is refused before any request")
routes({(f"concept/ncit_{V}/C7", (("include", "synonyms,properties"),)): (200, rec("C7", synonyms=[], properties=[]))})
raises(n.NcitError, lambda: n.members("C7", V, page_size=2), "a code that is not a subset is refused, not listed as empty", "not a published subset")
syn2 = [{"name": "SDTM-A", "type": "FULL_SYN", "source": "NCI", "termType": "AB"}, {"name": "SDTM-B", "type": "FULL_SYN", "source": "NCI", "termType": "AB"}]
routes({(p, (("include", "synonyms,properties"),)): (200, rec("C1", synonyms=syn2, properties=[
    {"type": "Publish_Value_Set", "value": "Yes"}, {"type": "Contributing_Source", "value": "CDISC"}]))})
raises(n.NcitError, lambda: n.export_subset("C1", V, "never.tsv"), "a CDISC subset with two codelist names is not exported", "without one codelist")
ok(not os.path.exists("never.tsv"), "...and nothing is written")

routes({(p, (("include", "synonyms,properties"),)): (200, rec("C1", synonyms=[], properties=[{"type": "Publish_Value_Set", "value": "No"}]))})
raises(n.NcitError, lambda: n.subset("C1", V), "a concept that is not a published subset is refused", "not a published subset")
mem = {"code": "C9", "member_of": "L1", "synonyms": [{"name": "A", "source": "CDISC", "termType": "PT", "code": "L1"},
                                   {"name": "B", "source": "CDISC", "termType": "PT", "code": "L1"}]}
raises(n.Ambiguous, lambda: n.submission_value(mem, "L1"), "two CDISC PTs for one codelist are Ambiguous")
mem = {"code": "C9", "member_of": "L1", "synonyms": [{"name": "A", "source": "CDISC", "termType": "PT", "code": "L2"}]}
raises(n.NcitError, lambda: n.submission_value(mem, "L1"), "no CDISC PT for the codelist is a failure", "no single")
mem = {"code": "C9", "member_of": "L1", "synonyms": [{"name": "A", "source": "CDISC", "termType": "PT"}]}
ok(n.submission_value(mem, "L1") == "A", "a single untagged CDISC PT applies to every codelist")
mem = {"code": "C9", "member_of": "L1", "synonyms": [{"name": "A", "source": "CDISC", "termType": "PT"}, {"name": "B", "source": "CDISC", "termType": "PT"}]}
raises(n.NcitError, lambda: n.submission_value(mem, "L1"), "two untagged CDISC PTs are not guessed between", "no single")
mem = {"code": "C9", "member_of": "L2", "synonyms": [{"name": "A", "source": "CDISC", "termType": "PT"}]}
raises(n.NcitError, lambda: n.submission_value(mem, "L1"), "an untagged CDISC PT is not used for a codelist the concept isn't in", "not a confirmed member")

routes({("metadata/terminologies", (("terminology", "ncit"),)): (200, [
    {"terminology": "ncit", "version": "26.11e", "tags": {"monthly": "true"}, "latest": True},
    {"terminology": "ncit", "version": "26.10d", "tags": {"monthly": "true"}, "latest": True}])})
raises(n.NcitError, lambda: n.current_monthly(), "two current monthly releases are refused", "expected one")
signal.alarm(0)
n._get, n.time.sleep = real_get, real_sleep
print(f"all {passed} checks passed")
PY
python3 try_it.py
```

The last line printed is `all 76 checks passed`. Each of 44 single-check mutations of the
helper made Try it fail at a named check on 2026-12-15. A run that hangs counts as a failure of
the test, not a pass: the stubbed phase stops itself after 120 seconds. The IPv4-first
connection and the proxy switch are not covered by a mutation.

## Sources

- Sioutos N et al. NCI Thesaurus: a semantic model integrating cancer-related clinical and molecular information. J Biomed Inform 2007 (PMID 16697710).
- de Coronado S et al. NCI Thesaurus: using science-based terminology to integrate cancer research results. Stud Health Technol Inform 2004 (PMID 15360769).
- EVS REST API: https://api-evsrest.nci.nih.gov/ (OpenAPI description at /v3/api-docs)
- NCI Thesaurus terms of use: https://evs.nci.nih.gov/ftp1/NCI_Thesaurus/ThesaurusTermsofUse.htm
- CDISC terminology at NCI EVS: https://evs.nci.nih.gov/ftp1/CDISC/
