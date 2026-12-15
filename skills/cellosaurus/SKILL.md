---
name: cellosaurus
description: Resolve cell-line names to Cellosaurus CVCL accessions and read each line's species, disease, DepMap id, parent line, STR profile (per marker, per source) and every misidentification or contamination warning. Same-named lines raise Ambiguous instead of picking one; merged and deleted accessions are reported as such. Keyless, CC BY 4.0.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, cell-lines]
covers: [cellosaurus, cell line, cell line identity, cvcl, rrid, str profile, short tandem repeat, authentication, misidentified cell line, contaminated cell line, iclac, problematic cell line, hela contamination, cell line synonym, cell line name resolution, depmap id, sib, expasy]
papers: [PMID:29805321]
access: [open]
datasets: ["https://api.cellosaurus.org/release-info?format=json", "https://api.cellosaurus.org/cell-line/CVCL_0030?format=json", "https://api.cellosaurus.org/cell-line/CVCL_1906?format=json", "https://api.cellosaurus.org/cell-line/CVCL_6659?format=json", "https://api.cellosaurus.org/search/cell-line?q=acas%3ACVCL_A596&format=json&fields=acas&rows=1000&start=0&sort=ac+asc", "https://api.cellosaurus.org/search/cell-line?q=acas%3ACVCL_0222&format=json&fields=acas&rows=1000&start=0&sort=ac+asc", "https://api.cellosaurus.org/search/cell-line?q=idsy%3A%22Hep-2%22&format=json&fields=ac%2Cidsy%2Cproblematic&rows=1000&start=0&sort=ac+asc", "https://api.cellosaurus.org/search/cell-line?q=idsy%3A%22MCF7%22&format=json&fields=ac%2Cidsy%2Cproblematic&rows=1000&start=0&sort=ac+asc", "https://api.cellosaurus.org/search/cell-line?q=idsy%3A%2210C9%22&format=json&fields=ac%2Cidsy%2Cproblematic&rows=1000&start=0&sort=ac+asc", "https://api.cellosaurus.org/search/cell-line?q=idsy%3A%22hela%22&format=json&fields=ac%2Cidsy%2Cproblematic&rows=1000&start=0&sort=ac+asc", "https://ftp.expasy.org/databases/cellosaurus/cellosaurus_deleted_ACs.txt", "https://ftp.expasy.org/databases/cellosaurus/cellosaurus.txt"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: Cellosaurus release 57.0 (2026-10-22, 169,026 cell lines) via api.cellosaurus.org and the Expasy FTP flat file (122,355,499 bytes, sha256 3b5a9fc5…) / Python 3.14 standard library only / macOS arm64, no key
  executed: 5
  unverified: 0
---

# Cellosaurus — cell-line identity, names and problem flags

Cellosaurus, from the SIB Swiss Institute of Bioinformatics, describes about 169,000 cell
lines: each one's accession (`CVCL_xxxx`, also its RRID), name and synonyms, species, disease,
parent line, STR profile, cross-references to cell banks and to DepMap, and whether the line
is known to be misidentified or contaminated. The data is CC BY 4.0, and the API and files
need no key.

Use this skill when a dataset names cell lines and you need to know which lines they are:
before joining `depmap`, `cbioportal`, `lincs-l1000`, `geo` or `cellxgene-census` data on cell
line, before trusting a result from a line with a known problem, or to compare an STR profile
against what the cell banks report.

## Terms of use

Cellosaurus states: "We have chosen to apply to Cellosaurus the Creative Commons Attribution
4.0 International License (CC BY 4.0)" (https://www.cellosaurus.org/description.html, checked
2026-12-15; the flat file's header says the same). Commercial use is allowed. When you share
Cellosaurus data, or an adaptation of it, the licence asks you to: credit Cellosaurus (cite
Bairoch 2018, below), keep any copyright and licence notices it supplies, link to the source
(https://www.cellosaurus.org) and to https://creativecommons.org/licenses/by/4.0/ where
reasonably practicable, and say whether you changed it. Using the data for your own analysis
carries no such obligation.

## The data model

| Field | What it is |
|---|---|
| `ac` | The primary accession, `CVCL_` plus four characters. This is the join key (and the RRID: `RRID:CVCL_0030`). |
| `requested`, `via_secondary` | The accession you asked for, and whether it was a secondary (merged) accession that now points to `ac`. |
| `name` | The identifier. Lines that share a name carry a bracketed qualifier: `10C9 [Human lymphoma]`. |
| `synonyms` | Other names Cellosaurus lists for the line. |
| `problematic` | Every "Problematic cell line" comment, word for word: misidentified, contaminated, or partly of another origin. Always returned, never filtered. |
| `species`, `diseases` | `(database, accession, label)`: NCBI_TaxID and NCIt. |
| `parents` | The CVCL accessions this line was derived from. |
| `depmap` | DepMap model ids (`ACH-…`) from Cellosaurus's cross-references. |
| `str` | The STR profile: per marker, `conflict` (whether sources disagree) and each allele call with the sources that report it. |
| `release` | The Cellosaurus release the record came from. |

## Traps

- **Names are not unique.** In release 57.0, Cellosaurus's own name-conflicts file lists
  985 names shared by two or more lines, which it tells apart only with a bracketed
  qualifier (`10C9` is four lines), and 1,052 names that are another line's synonym.
  `one()` raises `Ambiguous` with every candidate, whether it matched as a name or a
  synonym; it never picks one. `resolve()` returns all of them.
- **Matching is exact and case-sensitive.** `HeLa` and the synonym `HELA` match; `hela`
  doesn't, and comes back in `case_only` so you can see the near miss. The search index
  itself is fuzzy (`MCF-7` returns about 700 candidates), so the helper fetches every
  candidate and keeps only exact matches.
- **A problem flag can sit on the parent, not the line you asked for.** HEp-2 is a HeLa
  derivative; so are its daughter lines, and each carries its own warning. Check
  `problematic` on every line you use, and follow `parents` if you need the lineage.
- **STR sources disagree.** HeLa's D13S317 is `12,13.3` at ATCC but `12` at RIKEN and
  Cosmic. The helper keeps every call with its sources and the `conflict` flag; it never
  picks a consensus.
- **Merged and deleted accessions.** The record route answers 404 for a secondary accession
  (`CVCL_A596`, now `CVCL_6659`) and for a deleted one (`CVCL_0222`). The helper looks a
  404 up in the search index and the release's deleted-accession list, so you get the
  current line, `Deleted` with the reason, or `NotFound`, never a bare "missing". Evidence
  that contradicts itself (search lists the accession as current, or the line that holds
  it 404s, or the deleted list has a malformed row) raises `CellosaurusError` instead. The
  deleted list has no end marker, so it must arrive with a Content-Length, end on a full
  line and hold at least 30 rows (release 57.0 has 40); the release is checked again after
  it is read.
- **Search has no total.** The search reply doesn't say how many records match, and a page
  can hold fewer rows than asked for. So the helper pages in accession order from the number
  of records received until a page comes back empty, refuses a repeat, and stops with
  `Truncated` only when more records remain past 50,000.
- **The API serves the current release only,** and its records don't say which release they
  belong to. So the helper reads the release before and after every lookup and raises
  `ReleaseChanged` if it moved; every result names its release. For reproducible work, pin
  the flat file (see Get the files).

## Setup

Writes `cellosaurus_api.py` into the current directory: standard library only, Python 3.9 or
later. Running the block again leaves an existing file alone.

```bash
if [ -e cellosaurus_api.py ]; then echo "cellosaurus_api.py already exists; not overwriting it"; else
cat > cellosaurus_api.py <<'PYHELPER'
"""Cellosaurus helper: CVCL lookups, exact name resolution and problem flags.

Standard library only. Every lookup reports the Cellosaurus release it read.
"""
import hashlib, http.client, json, os, re, socket, tempfile, time
import urllib.error, urllib.parse, urllib.request

API = "https://api.cellosaurus.org"
FTP = "https://ftp.expasy.org/databases/cellosaurus"
UA = "heurekaskills-cellosaurus/1.0 (+https://heurekaskills.com)"
AC_RE = re.compile(r"CVCL_[A-Z0-9]{4}")
MAX_BODY = 32 * 1024 * 1024
DELETED_FLOOR = 30              # release 57.0 lists 40 deleted accessions
ROWS = 1000                      # rows asked for per search page
PROBLEMATIC = "Problematic cell line"
# Cellosaurus tells same-named lines apart with a bracketed qualifier:
# "10C9 [Human lymphoma]". The base name is the part before it.
BRACKET = re.compile(r" \[[^\]]+\]$")
# Release 57.0 (2026-10-22) bulk flat file, measured 2026-12-15.
PINNED_TXT = {"version": "57.0", "updated": "22-October-2026",
              "size": 122355499, "sha256": "3b5a9fc56b49854230ae90fb7cee57a3bf9f961df98be215a634203526f476ef"}


class CellosaurusError(Exception): pass
class NotFound(CellosaurusError): pass
class Deleted(CellosaurusError): pass
class Ambiguous(CellosaurusError):
    def __init__(self, msg, matches):
        super().__init__(msg); self.matches = matches
class Truncated(CellosaurusError): pass
class ReleaseChanged(CellosaurusError): pass

_sleep = time.sleep


def _fetch(url, tries=4, need_length=False):
    """GET url; return (status, content_type, body). Short or oversized bodies raise.

    need_length: refuse a reply without Content-Length, for files with no end marker.
    """
    last = None
    for i in range(tries):
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
        try:
            try:
                r = urllib.request.urlopen(req, timeout=60)
            except urllib.error.HTTPError as e:
                r = e
            with r:
                status = r.status if hasattr(r, "status") else r.code
                ctype = (r.headers.get("Content-Type") or "").split(";")[0].strip().lower()
                clen = r.headers.get("Content-Length")
                body = r.read(MAX_BODY + 1)
            if len(body) > MAX_BODY:
                raise CellosaurusError(f"{url}: reply larger than {MAX_BODY} bytes")
            if clen is None and need_length and status == 200:
                raise CellosaurusError(f"{url}: no Content-Length, so a cut-off file can't be detected")
            if clen is not None:
                if not clen.isdigit():
                    raise CellosaurusError(f"{url}: bad Content-Length {clen!r}")
                if int(clen) != len(body):
                    raise CellosaurusError(f"{url}: short body ({len(body)} of {clen} bytes)")
            if status >= 500 or status == 429:
                last = CellosaurusError(f"{url}: HTTP {status}")
                _sleep(2 * (i + 1)); continue
            return status, ctype, body
        except CellosaurusError as e:
            if "short body" not in str(e):
                raise
            last = e; _sleep(2 * (i + 1))
        except (urllib.error.URLError, http.client.HTTPException, OSError, socket.timeout) as e:
            last = CellosaurusError(f"{url}: {e}"); _sleep(2 * (i + 1))
    raise last


def _no_dupes(pairs):
    d = {}
    for k, v in pairs:
        if k in d:
            raise CellosaurusError(f"duplicate JSON key {k!r}")
        d[k] = v
    return d


def _bad_const(x):
    raise CellosaurusError(f"invalid JSON constant {x}")


def _json(url):
    status, ctype, body = _fetch(url)
    if ctype != "application/json":
        raise CellosaurusError(f"{url}: HTTP {status}, expected JSON, got {ctype or 'no type'}")
    try:
        data = json.loads(body.decode("utf-8"), object_pairs_hook=_no_dupes,
                          parse_constant=_bad_const)
    except (UnicodeDecodeError, ValueError) as e:
        raise CellosaurusError(f"{url}: unreadable JSON ({e})")
    return status, data


def release():
    """The live API's release: {'version', 'updated', 'cell_lines'}."""
    status, d = _json(f"{API}/release-info?format=json")
    try:
        rel = d["Cellosaurus"]["header"]["release"]
        out = {"version": rel["version"], "updated": rel["updated"],
               "cell_lines": int(rel["nb-cell-lines"])}
    except (KeyError, TypeError, ValueError):
        raise CellosaurusError("release-info: unexpected shape")
    if status != 200 or not re.fullmatch(r"\d+\.\d+", out["version"]) \
            or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", out["updated"]) or out["cell_lines"] < 100000:
        raise CellosaurusError(f"release-info: implausible {out}")
    return out


def deleted_acs(version):
    """{CVCL: reason} from the deleted-ACs file, which must be for `version`."""
    status, ctype, body = _fetch(f"{FTP}/cellosaurus_deleted_ACs.txt", need_length=True)
    if status != 200 or not ctype.startswith("text/"):
        raise CellosaurusError(f"deleted ACs: HTTP {status} {ctype}")
    text = body.decode("utf-8")
    if not text.endswith("\n"):
        raise CellosaurusError("deleted-ACs file is cut off mid-line")
    m = re.search(r"^ Version: (\S+)$", text, re.M)
    if not m or m.group(1) != version:
        raise ReleaseChanged(f"deleted-ACs file is for release {m and m.group(1)}, API is {version}")
    head, sep, rows = text.rpartition("\n" + "-" * 76 + "\n")
    if not sep:
        raise CellosaurusError("deleted-ACs file: no header rule")
    out = {}
    for line in rows.split("\n"):
        line = line.rstrip("\r")
        if not line:
            continue
        m = re.fullmatch(r"(CVCL_[A-Z0-9]{4})  (\S.*)", line)
        if not m or m.group(1) in out:
            raise CellosaurusError(f"deleted-ACs file: malformed or repeated row {line!r}")
        out[m.group(1)] = m.group(2)
    if len(out) < DELETED_FLOOR:
        raise CellosaurusError(f"deleted-ACs file has {len(out)} rows; release 57.0 had 40")
    return out


def _acs(cl):
    acs = cl.get("accession-list")
    if not isinstance(acs, list) or not acs:
        raise CellosaurusError("record without accession-list")
    prim = [a.get("value") for a in acs if isinstance(a, dict) and a.get("type") == "primary"]
    sec = [a.get("value") for a in acs if isinstance(a, dict) and a.get("type") == "secondary"]
    if len(prim) != 1 or not all(isinstance(x, str) and AC_RE.fullmatch(x) for x in prim + sec) \
            or len(prim) + len(sec) != len(acs):
        raise CellosaurusError(f"malformed accession-list {acs!r}")
    return prim[0], sec


def _names(cl):
    names = cl.get("name-list")
    if not isinstance(names, list) or not names:
        raise CellosaurusError("record without name-list")
    ident, syn = [], []
    for n in names:
        if not isinstance(n, dict) or not isinstance(n.get("value"), str) or not n["value"]:
            raise CellosaurusError(f"malformed name {n!r}")
        if n.get("type") == "identifier":
            ident.append(n["value"])
        elif n.get("type") == "synonym":
            syn.append(n["value"])
        else:
            raise CellosaurusError(f"unknown name type {n.get('type')!r}")
    if len(ident) != 1:
        raise CellosaurusError(f"expected one identifier, got {ident}")
    return ident[0], syn


def _problems(cl):
    out = []
    comments = cl.get("comment-list", [])
    if not isinstance(comments, list):
        raise CellosaurusError(f"malformed comment-list {comments!r}")
    for c in comments:
        if not isinstance(c, dict) or not isinstance(c.get("category"), str):
            raise CellosaurusError(f"malformed comment {c!r}")
        if c["category"] == PROBLEMATIC:
            if not isinstance(c.get("value"), str) or not c["value"]:
                raise CellosaurusError("empty problematic-cell-line comment")
            out.append(c["value"])
    return out


def _text(v):
    if not isinstance(v, str) or not v.strip():
        raise CellosaurusError(f"empty or non-text STR field {v!r}")
    return v


def _source(s):
    if set(s) == {"xref"}:
        return f"{_text(s['xref']['database'])}:{_text(s['xref']['accession'])}"
    if set(s) == {"reference"}:
        return _text(s["reference"]["resource-internal-ref"])
    if set(s) in ({"institution", "value"}, {"value"}):
        return _text(s["value"])
    raise CellosaurusError(f"unknown STR source {s!r}")


def _str(cl):
    s = cl.get("str-list")
    if s is None:
        return None
    try:
        markers = []
        if not s["marker-list"] or not isinstance(s["marker-list"], list):
            raise CellosaurusError("STR profile without markers")
        for m in s["marker-list"]:
            _text(m["id"])
            if m["conflict"] not in ("true", "false"):
                raise CellosaurusError(f"bad conflict flag {m['conflict']!r}")
            calls = [{"alleles": d["marker-alleles"],
                      "sources": [_source(x) for x in d.get("source-list", [])]}
                     if isinstance(d, dict) else _text(None)
                     for d in m["marker-data-list"]]
            if not calls or any(not isinstance(c["alleles"], str) or not c["alleles"] for c in calls):
                raise CellosaurusError(f"marker {m['id']} has no alleles")
            markers.append({"marker": m["id"], "conflict": m["conflict"] == "true", "calls": calls})
        return {"sources": [_source(x) for x in s["source-list"]], "markers": markers}
    except (KeyError, TypeError) as e:
        raise CellosaurusError(f"malformed STR profile ({e!r})")


def _xrefs(cl, field):
    out = []
    for x in cl.get(field) or []:
        try:
            out.append((x["database"], x["accession"], x.get("label")))
        except (KeyError, TypeError):
            raise CellosaurusError(f"malformed {field} entry {x!r}")
    return out


def cell_line(ac, rel=None):
    """One cell line by CVCL accession (primary or secondary).

    Raises NotFound or Deleted for a 404, CellosaurusError for anything else odd.
    """
    if not isinstance(ac, str) or not AC_RE.fullmatch(ac):
        raise ValueError(f"not a Cellosaurus accession: {ac!r}")
    rel = rel or release()
    status, d = _json(f"{API}/cell-line/{ac}?format=json")
    if release() != rel:
        raise ReleaseChanged(f"{ac}: Cellosaurus is no longer at release {rel['version']}; run again")
    if status == 404:
        if d != {"code": 404, "message": f"Item not found, ac: {ac}"}:
            raise CellosaurusError(f"{ac}: undocumented 404 reply {d!r}")
        # The record route knows primary accessions only; a merged (secondary)
        # accession is found through the search index.
        holders = _holders(ac)
        if len(holders) > 1:
            raise CellosaurusError(f"{ac} is a secondary accession of several lines: {holders}")
        if holders:
            try:
                out = cell_line(holders[0], rel)
            except (NotFound, Deleted) as e:
                raise CellosaurusError(f"search says {holders[0]} holds {ac}, but: {e}")
            if ac not in out["secondary"]:
                raise CellosaurusError(f"{holders[0]} does not list {ac} as secondary")
            return dict(out, requested=ac, via_secondary=True)
        gone = deleted_acs(rel["version"])
        if release() != rel:       # the search and the list must be from the same release
            raise ReleaseChanged(f"{ac}: Cellosaurus moved past {rel['version']} during the lookup; run again")
        if ac in gone:
            raise Deleted(f"{ac} was deleted: {gone[ac]}")
        raise NotFound(f"{ac} is not in Cellosaurus {rel['version']}")
    if status != 200:
        raise CellosaurusError(f"{ac}: HTTP {status}")
    try:
        lines = d["Cellosaurus"]["cell-line-list"]
    except (KeyError, TypeError):
        raise CellosaurusError(f"{ac}: unexpected reply shape")
    if not isinstance(lines, list) or len(lines) != 1 or not isinstance(lines[0], dict):
        raise CellosaurusError(f"{ac}: expected exactly one record")
    cl = lines[0]
    prim, sec = _acs(cl)
    if ac != prim and ac not in sec:
        raise CellosaurusError(f"asked for {ac}, got {prim}")
    name, syn = _names(cl)
    return {
        "ac": prim, "requested": ac, "secondary": sec, "via_secondary": ac != prim,
        "name": name, "synonyms": syn,
        "problematic": _problems(cl),
        "category": cl.get("category"), "sex": cl.get("sex"),
        "species": _xrefs(cl, "species-list"), "diseases": _xrefs(cl, "disease-list"),
        "parents": [a for db, a, _ in _xrefs(cl, "derived-from") if db == "Cellosaurus"],
        "depmap": [a for db, a, _ in _xrefs(cl, "xref-list") if db == "DepMap"],
        "str": _str(cl), "release": rel["version"],
    }


def _search(q, fields, max_pages=50):
    """All search records for q, paged in accession order.

    The search reply carries no total, and a server may return fewer rows than
    asked, so paging continues from the number of records received until a page
    comes back empty. Repeats across pages and runaway paging raise.
    """
    out, seen = [], set()
    for page in range(max_pages + 1):
        qs = urllib.parse.urlencode({"q": q, "format": "json", "fields": fields,
                                     "rows": ROWS, "start": len(out), "sort": "ac asc"})
        status, d = _json(f"{API}/search/cell-line?{qs}")
        if status != 200:
            raise CellosaurusError(f"search: HTTP {status}")
        try:
            lines = d["Cellosaurus"]["cell-line-list"]
        except (KeyError, TypeError):
            raise CellosaurusError("search: unexpected reply shape")
        if not isinstance(lines, list) or not all(isinstance(x, dict) for x in lines):
            raise CellosaurusError("search: cell-line-list is not a list of records")
        if len(lines) > ROWS:
            raise CellosaurusError(f"search: page holds {len(lines)} records, asked for {ROWS}")
        if not lines:
            return out          # an empty page past the last record: the list is complete
        if page == max_pages:
            break
        for cl in lines:
            prim, _ = _acs(cl)
            if prim in seen:
                raise CellosaurusError(f"search: {prim} appeared twice while paging")
            seen.add(prim)
            out.append(cl)
    raise Truncated(f"{q!r}: more than {len(out)} candidates; narrow the query")


def _holders(ac):
    """Primary accessions of the records that list `ac` as a secondary accession."""
    out = []
    for cl in _search(f"acas:{ac}", "acas"):
        prim, sec = _acs(cl)
        if ac in sec:
            out.append(prim)
        elif ac == prim:
            raise CellosaurusError(f"the record route 404s for {ac}, but search lists it as a primary accession")
        else:
            raise CellosaurusError(f"search for {ac} returned unrelated {prim}")
    return out


def _phrase(name):
    if not isinstance(name, str) or not name.strip() or "\n" in name:
        raise ValueError(f"bad cell-line name {name!r}")
    return '"' + name.replace("\\", "\\\\").replace('"', '\\"') + '"'


def resolve(name):
    """Every cell line whose identifier or synonym is exactly `name` (case-sensitive).

    Returns {'release', 'exact': [...], 'case_only': [...]}; each match has
    ac, name, matched_as ('identifier', 'identifier_base' or 'synonym') and
    problematic; case_only matches also give matched_name, the stored spelling.
    """
    before = release()
    lines = _search(f"idsy:{_phrase(name)}", "ac,idsy,problematic")
    exact, case_only = [], []
    for cl in lines:
        prim, _ = _acs(cl)
        ident, syn = _names(cl)
        base = BRACKET.sub("", ident)
        hit = {"ac": prim, "name": ident, "problematic": _problems(cl)}
        if name == ident:
            exact.append(dict(hit, matched_as="identifier"))
        elif name == base:
            exact.append(dict(hit, matched_as="identifier_base"))
        elif name in syn:
            exact.append(dict(hit, matched_as="synonym"))
        else:
            near = [(kind, n) for kind, n in [("identifier", ident), ("identifier_base", base)]
                    + [("synonym", x) for x in syn] if n.casefold() == name.casefold()]
            if near:
                case_only.append(dict(hit, matched_as=near[0][0], matched_name=near[0][1]))
    if release() != before:
        raise ReleaseChanged("Cellosaurus released a new version mid-lookup; run again")
    return {"release": before["version"], "exact": exact, "case_only": case_only}


def one(name):
    """The single cell line called `name`, or Ambiguous / NotFound."""
    r = resolve(name)
    if len(r["exact"]) > 1:
        raise Ambiguous(f"{name!r} names {len(r['exact'])} cell lines: "
                        + ", ".join(f"{m['ac']} ({m['name']})" for m in r["exact"]), r["exact"])
    if not r["exact"]:
        hint = "; ".join(f"{m['ac']} ({m['name']}; {m['matched_as']} {m['matched_name']!r})"
                         + "".join(f" PROBLEMATIC: {p}" for p in m["problematic"])
                         for m in r["case_only"])
        e = NotFound(f"no cell line is called exactly {name!r} in {r['release']}"
                     + (f"; differs only in case: {hint}" if hint else ""))
        e.candidates = r["case_only"]
        raise e
    return dict(r["exact"][0], release=r["release"])


def download_txt(dest="cellosaurus_data"):
    """Fetch the pinned release-57.0 flat file, verified, beside a sidecar. Slow (~120 MB)."""
    os.makedirs(dest, exist_ok=True)
    path = os.path.join(dest, "cellosaurus.txt")
    side = path + ".json"
    pin = PINNED_TXT
    if os.path.exists(path):
        try:
            if _verify(path, pin):
                _sidecar(side, path, pin)
                return path
        except CellosaurusError:
            pass
    fd, tmp = tempfile.mkstemp(dir=dest, prefix=".cellosaurus.", suffix=".part")
    try:
        req = urllib.request.Request(f"{FTP}/cellosaurus.txt", headers={"User-Agent": UA})
        with os.fdopen(fd, "wb") as out, urllib.request.urlopen(req, timeout=120) as r:
            if r.status != 200:
                raise CellosaurusError(f"flat file: HTTP {r.status}")
            got = 0
            while True:
                chunk = r.read(1 << 20)
                if not chunk:
                    break
                got += len(chunk)
                if got > pin["size"]:
                    raise CellosaurusError("flat file is larger than the pinned release")
                out.write(chunk)
        if not _verify(tmp, pin):
            raise CellosaurusError("downloaded flat file does not match the pinned release "
                                   f"{pin['version']}; Cellosaurus may have released a new version")
        os.replace(tmp, path)
    except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
        raise CellosaurusError(f"flat file download failed: {e}")
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
    _sidecar(side, path, pin)
    return path


def _verify(path, pin):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        head = f.read(4096)
        h.update(head)
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    if h.hexdigest() != pin["sha256"]:
        return False
    text = head.decode("utf-8", "replace")
    if f" Version: {pin['version']}" not in text or pin["updated"] not in text:
        raise CellosaurusError("flat file header does not name the pinned release")
    return True


def _sidecar(side, path, pin):
    meta = {"source": f"{FTP}/cellosaurus.txt", "release": pin["version"],
            "size": pin["size"], "sha256": pin["sha256"]}
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(side), prefix=".side.", suffix=".part")
    with os.fdopen(fd, "w") as f:
        json.dump(meta, f, indent=1)
    os.replace(tmp, side)
PYHELPER
echo "wrote cellosaurus_api.py"; fi
```

## Look up a cell line

By accession, primary or secondary. Each record carries its problem flags and STR profile.

```bash
cat > look.py <<'PY'
from cellosaurus_api import release, cell_line
rel = release()
print(f"Cellosaurus {rel['version']} ({rel['updated']}), {rel['cell_lines']:,} cell lines")
for ac in ["CVCL_0030", "CVCL_1906", "CVCL_A596"]:
    x = cell_line(ac, rel)
    via = f" (asked for {x['requested']}, a secondary accession)" if x["via_secondary"] else ""
    print(f"\n{x['ac']}  {x['name']}{via}")
    print("  species:", "; ".join(f"{lab} [{db}:{acc}]" for db, acc, lab in x["species"]))
    print("  disease:", "; ".join(f"{lab} [{db}:{acc}]" for db, acc, lab in x["diseases"]) or "-")
    print("  DepMap:", ", ".join(x["depmap"]) or "-", "| parents:", ", ".join(x["parents"]) or "-")
    for p in x["problematic"]:
        print("  PROBLEMATIC:", p)
    if x["str"]:
        conflicts = [m["marker"] for m in x["str"]["markers"] if m["conflict"]]
        print(f"  STR: {len(x['str']['markers'])} markers, sources disagree on {len(conflicts)}: {', '.join(conflicts)}")
PY
python3 look.py
```

Expect (release 57.0):

```text
Cellosaurus 57.0 (2026-10-22), 169,026 cell lines

CVCL_0030  HeLa
  species: Homo sapiens (Human) [NCBI_TaxID:9606]
  disease: Human papillomavirus-related endocervical adenocarcinoma [NCIt:C27677]
  DepMap: ACH-001086 | parents: -
  STR: 24 markers, sources disagree on 3: D13S317, D21S11, Penta D

CVCL_1906  HEp-2
  species: Homo sapiens (Human) [NCBI_TaxID:9606]
  disease: Human papillomavirus-related endocervical adenocarcinoma [NCIt:C27677]
  DepMap: - | parents: CVCL_0030
  PROBLEMATIC: Contaminated. Shown to be a HeLa derivative (PubMed=4864103; PubMed=5641128; PubMed=566722; PubMed=1246601; PubMed=20143388). Originally thought to originate from a 56 year old male patient with a laryngeal carcinoma.
  STR: 18 markers, sources disagree on 3: D13S317, D18S51, D21S11

CVCL_6659  11-18 (asked for CVCL_A596, a secondary accession)
  species: Homo sapiens (Human) [NCBI_TaxID:9606]
  disease: Lung adenocarcinoma [NCIt:C3512]
  DepMap: - | parents: -
  STR: 9 markers, sources disagree on 1: CSF1PO
```

## Resolve names

`one(name)` gives the single line called exactly `name`, or raises `Ambiguous` (several
lines) or `NotFound` (none; the message lists lines that differ only in case).
`resolve(name)` returns every exact match, each with `matched_as`: `identifier`,
`identifier_base` (the name before a bracketed qualifier) or `synonym`, plus near misses
in `case_only` with the stored spelling in `matched_name`. A `NotFound` from `one()` lists
those near misses with their warnings in full, and carries them as `e.candidates`. Both name the release. The
example prints every warning in full, for ambiguous candidates too.

```bash
cat > names.py <<'PY'
from cellosaurus_api import one, Ambiguous, NotFound

def warn(m):
    for p in m["problematic"]:
        print(f"    PROBLEMATIC ({m['ac']}): {p}")

for name in ["Hep-2", "MCF7", "10C9", "hela"]:
    try:
        m = one(name)
        print(f"{name!r:9} -> {m['ac']} {m['name']} (matched as {m['matched_as']}; release {m['release']})")
        warn(m)
    except Ambiguous as e:
        print(f"{name!r:9} -> AMBIGUOUS, {len(e.matches)} lines:")
        for x in e.matches:
            print(f"    {x['ac']} {x['name']}")
            warn(x)
    except NotFound as e:
        print(f"{name!r:9} -> {e}")
PY
python3 names.py
```

Expect (release 57.0):

```text
'Hep-2'   -> CVCL_1906 HEp-2 (matched as synonym; release 57.0)
    PROBLEMATIC (CVCL_1906): Contaminated. Shown to be a HeLa derivative (PubMed=4864103; PubMed=5641128; PubMed=566722; PubMed=1246601; PubMed=20143388). Originally thought to originate from a 56 year old male patient with a laryngeal carcinoma.
'MCF7'    -> CVCL_0031 MCF-7 (matched as synonym; release 57.0)
'10C9'    -> AMBIGUOUS, 4 lines:
    CVCL_A0NZ 10C9 [Mouse hybridoma against aflatoxins]
    CVCL_A6LF 10C9 [Mouse hybridoma against Drosophila lmb]
    CVCL_C4DF 10C9 [Mouse hybridoma against ciguatoxin CTX3C]
    CVCL_R704 10C9 [Human lymphoma]
'hela'    -> no cell line is called exactly 'hela' in 57.0; differs only in case: CVCL_0030 (HeLa; identifier 'HeLa')
```

## Joining to other resources

- **Join on `ac`**, never on a name. Map names to accessions once with `one()`, and keep
  `Ambiguous` and `NotFound` rows with their reason rather than dropping them.
- **DepMap:** `depmap` lists the `ACH-` ids Cellosaurus records; use them to join to the
  `depmap` skill's models. A line with no DepMap id isn't in DepMap as far as Cellosaurus
  knows.
- **Species:** `species` carries NCBI Taxonomy ids for the `ncbi-datasets` and `ncbi-gene`
  skills. **Disease:** NCIt codes, which the `ols4` skill can look up.
- **Single-cell and bulk expression:** `cellxgene-census`, `geo` and `lincs-l1000` record
  cell lines by name; resolve those names here first.

## Get the files

For reproducible work, the whole release as one flat file (about 122 MB; it took 5 minutes
here). `download_txt()` fetches release 57.0, checks it against the pinned size and SHA-256,
and only then moves it into place beside a sidecar. Cellosaurus replaces the file at each
release, so once 58.0 is out this block refuses the new file until the pins are updated.

```bash
python3 - <<'PY'
from cellosaurus_api import download_txt
p = download_txt("cellosaurus_data")
print("saved", p)
print(open(p + ".json").read())
PY
```

Expect:

```text
saved cellosaurus_data/cellosaurus.txt
{
 "source": "https://ftp.expasy.org/databases/cellosaurus/cellosaurus.txt",
 "release": "57.0",
 "size": 122355499,
 "sha256": "3b5a9fc56b49854230ae90fb7cee57a3bf9f961df98be215a634203526f476ef"
}
```

The file's format is described in its own header (one record per `ID` … `//` block; line
codes `AC`, `AS`, `SY`, `CC`, `ST`, `HI` and so on).

## Try it

**Data.** The live Cellosaurus API (release 57.0 or later) and its deleted-accession list.
Open, no key. Confirmed reachable on 2026-12-15. The block writes the helper, looks up HeLa,
HEp-2, a secondary and a deleted accession, resolves four names, checks the shipped
flat-file pin, and then feeds the helper malformed replies and bad downloads to check that
each one raises. Two of its live requests are deliberate 404s (the record routes for
CVCL_A596 and CVCL_0222), so they aren't listed in `datasets:`.

**Invariants** (a failure means the skill is wrong): HeLa is CVCL_0030, human, DepMap
ACH-001086, with its D13S317 calls kept per source; HEp-2 carries a HeLa-contamination
warning and derives from CVCL_0030; CVCL_A596 resolves to CVCL_6659; CVCL_0222 is
`Deleted`; `Hep-2` resolves to CVCL_1906 and names its release; `10C9` is ambiguous across
exactly four lines; `hela` is `NotFound` with a hint naming the stored spelling; the
shipped pin is release 57.0's size and SHA-256. HTML, odd or contradictory 404s, wrong or
duplicate records, duplicate JSON keys, short bodies, a malformed Content-Length, empty
warnings, a malformed comment list, unknown or empty STR data, over-full, repeated or
endless pages, a release change during a lookup (including after the deleted-list
fetch), a deleted list that is malformed, from another release, cut off or sent without a
length,
and a download that doesn't match its pin all raise; a server that caps its pages still
yields every record; a case-only hint carries the hinted line's warnings in full.

**Pass condition:** it prints `all 58 checks passed`. Removing any one of the helper's
47 checks makes it fail.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > cellosaurus_api.py <<'PYHELPER'
"""Cellosaurus helper: CVCL lookups, exact name resolution and problem flags.

Standard library only. Every lookup reports the Cellosaurus release it read.
"""
import hashlib, http.client, json, os, re, socket, tempfile, time
import urllib.error, urllib.parse, urllib.request

API = "https://api.cellosaurus.org"
FTP = "https://ftp.expasy.org/databases/cellosaurus"
UA = "heurekaskills-cellosaurus/1.0 (+https://heurekaskills.com)"
AC_RE = re.compile(r"CVCL_[A-Z0-9]{4}")
MAX_BODY = 32 * 1024 * 1024
DELETED_FLOOR = 30              # release 57.0 lists 40 deleted accessions
ROWS = 1000                      # rows asked for per search page
PROBLEMATIC = "Problematic cell line"
# Cellosaurus tells same-named lines apart with a bracketed qualifier:
# "10C9 [Human lymphoma]". The base name is the part before it.
BRACKET = re.compile(r" \[[^\]]+\]$")
# Release 57.0 (2026-10-22) bulk flat file, measured 2026-12-15.
PINNED_TXT = {"version": "57.0", "updated": "22-October-2026",
              "size": 122355499, "sha256": "3b5a9fc56b49854230ae90fb7cee57a3bf9f961df98be215a634203526f476ef"}


class CellosaurusError(Exception): pass
class NotFound(CellosaurusError): pass
class Deleted(CellosaurusError): pass
class Ambiguous(CellosaurusError):
    def __init__(self, msg, matches):
        super().__init__(msg); self.matches = matches
class Truncated(CellosaurusError): pass
class ReleaseChanged(CellosaurusError): pass

_sleep = time.sleep


def _fetch(url, tries=4, need_length=False):
    """GET url; return (status, content_type, body). Short or oversized bodies raise.

    need_length: refuse a reply without Content-Length, for files with no end marker.
    """
    last = None
    for i in range(tries):
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
        try:
            try:
                r = urllib.request.urlopen(req, timeout=60)
            except urllib.error.HTTPError as e:
                r = e
            with r:
                status = r.status if hasattr(r, "status") else r.code
                ctype = (r.headers.get("Content-Type") or "").split(";")[0].strip().lower()
                clen = r.headers.get("Content-Length")
                body = r.read(MAX_BODY + 1)
            if len(body) > MAX_BODY:
                raise CellosaurusError(f"{url}: reply larger than {MAX_BODY} bytes")
            if clen is None and need_length and status == 200:
                raise CellosaurusError(f"{url}: no Content-Length, so a cut-off file can't be detected")
            if clen is not None:
                if not clen.isdigit():
                    raise CellosaurusError(f"{url}: bad Content-Length {clen!r}")
                if int(clen) != len(body):
                    raise CellosaurusError(f"{url}: short body ({len(body)} of {clen} bytes)")
            if status >= 500 or status == 429:
                last = CellosaurusError(f"{url}: HTTP {status}")
                _sleep(2 * (i + 1)); continue
            return status, ctype, body
        except CellosaurusError as e:
            if "short body" not in str(e):
                raise
            last = e; _sleep(2 * (i + 1))
        except (urllib.error.URLError, http.client.HTTPException, OSError, socket.timeout) as e:
            last = CellosaurusError(f"{url}: {e}"); _sleep(2 * (i + 1))
    raise last


def _no_dupes(pairs):
    d = {}
    for k, v in pairs:
        if k in d:
            raise CellosaurusError(f"duplicate JSON key {k!r}")
        d[k] = v
    return d


def _bad_const(x):
    raise CellosaurusError(f"invalid JSON constant {x}")


def _json(url):
    status, ctype, body = _fetch(url)
    if ctype != "application/json":
        raise CellosaurusError(f"{url}: HTTP {status}, expected JSON, got {ctype or 'no type'}")
    try:
        data = json.loads(body.decode("utf-8"), object_pairs_hook=_no_dupes,
                          parse_constant=_bad_const)
    except (UnicodeDecodeError, ValueError) as e:
        raise CellosaurusError(f"{url}: unreadable JSON ({e})")
    return status, data


def release():
    """The live API's release: {'version', 'updated', 'cell_lines'}."""
    status, d = _json(f"{API}/release-info?format=json")
    try:
        rel = d["Cellosaurus"]["header"]["release"]
        out = {"version": rel["version"], "updated": rel["updated"],
               "cell_lines": int(rel["nb-cell-lines"])}
    except (KeyError, TypeError, ValueError):
        raise CellosaurusError("release-info: unexpected shape")
    if status != 200 or not re.fullmatch(r"\d+\.\d+", out["version"]) \
            or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", out["updated"]) or out["cell_lines"] < 100000:
        raise CellosaurusError(f"release-info: implausible {out}")
    return out


def deleted_acs(version):
    """{CVCL: reason} from the deleted-ACs file, which must be for `version`."""
    status, ctype, body = _fetch(f"{FTP}/cellosaurus_deleted_ACs.txt", need_length=True)
    if status != 200 or not ctype.startswith("text/"):
        raise CellosaurusError(f"deleted ACs: HTTP {status} {ctype}")
    text = body.decode("utf-8")
    if not text.endswith("\n"):
        raise CellosaurusError("deleted-ACs file is cut off mid-line")
    m = re.search(r"^ Version: (\S+)$", text, re.M)
    if not m or m.group(1) != version:
        raise ReleaseChanged(f"deleted-ACs file is for release {m and m.group(1)}, API is {version}")
    head, sep, rows = text.rpartition("\n" + "-" * 76 + "\n")
    if not sep:
        raise CellosaurusError("deleted-ACs file: no header rule")
    out = {}
    for line in rows.split("\n"):
        line = line.rstrip("\r")
        if not line:
            continue
        m = re.fullmatch(r"(CVCL_[A-Z0-9]{4})  (\S.*)", line)
        if not m or m.group(1) in out:
            raise CellosaurusError(f"deleted-ACs file: malformed or repeated row {line!r}")
        out[m.group(1)] = m.group(2)
    if len(out) < DELETED_FLOOR:
        raise CellosaurusError(f"deleted-ACs file has {len(out)} rows; release 57.0 had 40")
    return out


def _acs(cl):
    acs = cl.get("accession-list")
    if not isinstance(acs, list) or not acs:
        raise CellosaurusError("record without accession-list")
    prim = [a.get("value") for a in acs if isinstance(a, dict) and a.get("type") == "primary"]
    sec = [a.get("value") for a in acs if isinstance(a, dict) and a.get("type") == "secondary"]
    if len(prim) != 1 or not all(isinstance(x, str) and AC_RE.fullmatch(x) for x in prim + sec) \
            or len(prim) + len(sec) != len(acs):
        raise CellosaurusError(f"malformed accession-list {acs!r}")
    return prim[0], sec


def _names(cl):
    names = cl.get("name-list")
    if not isinstance(names, list) or not names:
        raise CellosaurusError("record without name-list")
    ident, syn = [], []
    for n in names:
        if not isinstance(n, dict) or not isinstance(n.get("value"), str) or not n["value"]:
            raise CellosaurusError(f"malformed name {n!r}")
        if n.get("type") == "identifier":
            ident.append(n["value"])
        elif n.get("type") == "synonym":
            syn.append(n["value"])
        else:
            raise CellosaurusError(f"unknown name type {n.get('type')!r}")
    if len(ident) != 1:
        raise CellosaurusError(f"expected one identifier, got {ident}")
    return ident[0], syn


def _problems(cl):
    out = []
    comments = cl.get("comment-list", [])
    if not isinstance(comments, list):
        raise CellosaurusError(f"malformed comment-list {comments!r}")
    for c in comments:
        if not isinstance(c, dict) or not isinstance(c.get("category"), str):
            raise CellosaurusError(f"malformed comment {c!r}")
        if c["category"] == PROBLEMATIC:
            if not isinstance(c.get("value"), str) or not c["value"]:
                raise CellosaurusError("empty problematic-cell-line comment")
            out.append(c["value"])
    return out


def _text(v):
    if not isinstance(v, str) or not v.strip():
        raise CellosaurusError(f"empty or non-text STR field {v!r}")
    return v


def _source(s):
    if set(s) == {"xref"}:
        return f"{_text(s['xref']['database'])}:{_text(s['xref']['accession'])}"
    if set(s) == {"reference"}:
        return _text(s["reference"]["resource-internal-ref"])
    if set(s) in ({"institution", "value"}, {"value"}):
        return _text(s["value"])
    raise CellosaurusError(f"unknown STR source {s!r}")


def _str(cl):
    s = cl.get("str-list")
    if s is None:
        return None
    try:
        markers = []
        if not s["marker-list"] or not isinstance(s["marker-list"], list):
            raise CellosaurusError("STR profile without markers")
        for m in s["marker-list"]:
            _text(m["id"])
            if m["conflict"] not in ("true", "false"):
                raise CellosaurusError(f"bad conflict flag {m['conflict']!r}")
            calls = [{"alleles": d["marker-alleles"],
                      "sources": [_source(x) for x in d.get("source-list", [])]}
                     if isinstance(d, dict) else _text(None)
                     for d in m["marker-data-list"]]
            if not calls or any(not isinstance(c["alleles"], str) or not c["alleles"] for c in calls):
                raise CellosaurusError(f"marker {m['id']} has no alleles")
            markers.append({"marker": m["id"], "conflict": m["conflict"] == "true", "calls": calls})
        return {"sources": [_source(x) for x in s["source-list"]], "markers": markers}
    except (KeyError, TypeError) as e:
        raise CellosaurusError(f"malformed STR profile ({e!r})")


def _xrefs(cl, field):
    out = []
    for x in cl.get(field) or []:
        try:
            out.append((x["database"], x["accession"], x.get("label")))
        except (KeyError, TypeError):
            raise CellosaurusError(f"malformed {field} entry {x!r}")
    return out


def cell_line(ac, rel=None):
    """One cell line by CVCL accession (primary or secondary).

    Raises NotFound or Deleted for a 404, CellosaurusError for anything else odd.
    """
    if not isinstance(ac, str) or not AC_RE.fullmatch(ac):
        raise ValueError(f"not a Cellosaurus accession: {ac!r}")
    rel = rel or release()
    status, d = _json(f"{API}/cell-line/{ac}?format=json")
    if release() != rel:
        raise ReleaseChanged(f"{ac}: Cellosaurus is no longer at release {rel['version']}; run again")
    if status == 404:
        if d != {"code": 404, "message": f"Item not found, ac: {ac}"}:
            raise CellosaurusError(f"{ac}: undocumented 404 reply {d!r}")
        # The record route knows primary accessions only; a merged (secondary)
        # accession is found through the search index.
        holders = _holders(ac)
        if len(holders) > 1:
            raise CellosaurusError(f"{ac} is a secondary accession of several lines: {holders}")
        if holders:
            try:
                out = cell_line(holders[0], rel)
            except (NotFound, Deleted) as e:
                raise CellosaurusError(f"search says {holders[0]} holds {ac}, but: {e}")
            if ac not in out["secondary"]:
                raise CellosaurusError(f"{holders[0]} does not list {ac} as secondary")
            return dict(out, requested=ac, via_secondary=True)
        gone = deleted_acs(rel["version"])
        if release() != rel:       # the search and the list must be from the same release
            raise ReleaseChanged(f"{ac}: Cellosaurus moved past {rel['version']} during the lookup; run again")
        if ac in gone:
            raise Deleted(f"{ac} was deleted: {gone[ac]}")
        raise NotFound(f"{ac} is not in Cellosaurus {rel['version']}")
    if status != 200:
        raise CellosaurusError(f"{ac}: HTTP {status}")
    try:
        lines = d["Cellosaurus"]["cell-line-list"]
    except (KeyError, TypeError):
        raise CellosaurusError(f"{ac}: unexpected reply shape")
    if not isinstance(lines, list) or len(lines) != 1 or not isinstance(lines[0], dict):
        raise CellosaurusError(f"{ac}: expected exactly one record")
    cl = lines[0]
    prim, sec = _acs(cl)
    if ac != prim and ac not in sec:
        raise CellosaurusError(f"asked for {ac}, got {prim}")
    name, syn = _names(cl)
    return {
        "ac": prim, "requested": ac, "secondary": sec, "via_secondary": ac != prim,
        "name": name, "synonyms": syn,
        "problematic": _problems(cl),
        "category": cl.get("category"), "sex": cl.get("sex"),
        "species": _xrefs(cl, "species-list"), "diseases": _xrefs(cl, "disease-list"),
        "parents": [a for db, a, _ in _xrefs(cl, "derived-from") if db == "Cellosaurus"],
        "depmap": [a for db, a, _ in _xrefs(cl, "xref-list") if db == "DepMap"],
        "str": _str(cl), "release": rel["version"],
    }


def _search(q, fields, max_pages=50):
    """All search records for q, paged in accession order.

    The search reply carries no total, and a server may return fewer rows than
    asked, so paging continues from the number of records received until a page
    comes back empty. Repeats across pages and runaway paging raise.
    """
    out, seen = [], set()
    for page in range(max_pages + 1):
        qs = urllib.parse.urlencode({"q": q, "format": "json", "fields": fields,
                                     "rows": ROWS, "start": len(out), "sort": "ac asc"})
        status, d = _json(f"{API}/search/cell-line?{qs}")
        if status != 200:
            raise CellosaurusError(f"search: HTTP {status}")
        try:
            lines = d["Cellosaurus"]["cell-line-list"]
        except (KeyError, TypeError):
            raise CellosaurusError("search: unexpected reply shape")
        if not isinstance(lines, list) or not all(isinstance(x, dict) for x in lines):
            raise CellosaurusError("search: cell-line-list is not a list of records")
        if len(lines) > ROWS:
            raise CellosaurusError(f"search: page holds {len(lines)} records, asked for {ROWS}")
        if not lines:
            return out          # an empty page past the last record: the list is complete
        if page == max_pages:
            break
        for cl in lines:
            prim, _ = _acs(cl)
            if prim in seen:
                raise CellosaurusError(f"search: {prim} appeared twice while paging")
            seen.add(prim)
            out.append(cl)
    raise Truncated(f"{q!r}: more than {len(out)} candidates; narrow the query")


def _holders(ac):
    """Primary accessions of the records that list `ac` as a secondary accession."""
    out = []
    for cl in _search(f"acas:{ac}", "acas"):
        prim, sec = _acs(cl)
        if ac in sec:
            out.append(prim)
        elif ac == prim:
            raise CellosaurusError(f"the record route 404s for {ac}, but search lists it as a primary accession")
        else:
            raise CellosaurusError(f"search for {ac} returned unrelated {prim}")
    return out


def _phrase(name):
    if not isinstance(name, str) or not name.strip() or "\n" in name:
        raise ValueError(f"bad cell-line name {name!r}")
    return '"' + name.replace("\\", "\\\\").replace('"', '\\"') + '"'


def resolve(name):
    """Every cell line whose identifier or synonym is exactly `name` (case-sensitive).

    Returns {'release', 'exact': [...], 'case_only': [...]}; each match has
    ac, name, matched_as ('identifier', 'identifier_base' or 'synonym') and
    problematic; case_only matches also give matched_name, the stored spelling.
    """
    before = release()
    lines = _search(f"idsy:{_phrase(name)}", "ac,idsy,problematic")
    exact, case_only = [], []
    for cl in lines:
        prim, _ = _acs(cl)
        ident, syn = _names(cl)
        base = BRACKET.sub("", ident)
        hit = {"ac": prim, "name": ident, "problematic": _problems(cl)}
        if name == ident:
            exact.append(dict(hit, matched_as="identifier"))
        elif name == base:
            exact.append(dict(hit, matched_as="identifier_base"))
        elif name in syn:
            exact.append(dict(hit, matched_as="synonym"))
        else:
            near = [(kind, n) for kind, n in [("identifier", ident), ("identifier_base", base)]
                    + [("synonym", x) for x in syn] if n.casefold() == name.casefold()]
            if near:
                case_only.append(dict(hit, matched_as=near[0][0], matched_name=near[0][1]))
    if release() != before:
        raise ReleaseChanged("Cellosaurus released a new version mid-lookup; run again")
    return {"release": before["version"], "exact": exact, "case_only": case_only}


def one(name):
    """The single cell line called `name`, or Ambiguous / NotFound."""
    r = resolve(name)
    if len(r["exact"]) > 1:
        raise Ambiguous(f"{name!r} names {len(r['exact'])} cell lines: "
                        + ", ".join(f"{m['ac']} ({m['name']})" for m in r["exact"]), r["exact"])
    if not r["exact"]:
        hint = "; ".join(f"{m['ac']} ({m['name']}; {m['matched_as']} {m['matched_name']!r})"
                         + "".join(f" PROBLEMATIC: {p}" for p in m["problematic"])
                         for m in r["case_only"])
        e = NotFound(f"no cell line is called exactly {name!r} in {r['release']}"
                     + (f"; differs only in case: {hint}" if hint else ""))
        e.candidates = r["case_only"]
        raise e
    return dict(r["exact"][0], release=r["release"])


def download_txt(dest="cellosaurus_data"):
    """Fetch the pinned release-57.0 flat file, verified, beside a sidecar. Slow (~120 MB)."""
    os.makedirs(dest, exist_ok=True)
    path = os.path.join(dest, "cellosaurus.txt")
    side = path + ".json"
    pin = PINNED_TXT
    if os.path.exists(path):
        try:
            if _verify(path, pin):
                _sidecar(side, path, pin)
                return path
        except CellosaurusError:
            pass
    fd, tmp = tempfile.mkstemp(dir=dest, prefix=".cellosaurus.", suffix=".part")
    try:
        req = urllib.request.Request(f"{FTP}/cellosaurus.txt", headers={"User-Agent": UA})
        with os.fdopen(fd, "wb") as out, urllib.request.urlopen(req, timeout=120) as r:
            if r.status != 200:
                raise CellosaurusError(f"flat file: HTTP {r.status}")
            got = 0
            while True:
                chunk = r.read(1 << 20)
                if not chunk:
                    break
                got += len(chunk)
                if got > pin["size"]:
                    raise CellosaurusError("flat file is larger than the pinned release")
                out.write(chunk)
        if not _verify(tmp, pin):
            raise CellosaurusError("downloaded flat file does not match the pinned release "
                                   f"{pin['version']}; Cellosaurus may have released a new version")
        os.replace(tmp, path)
    except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
        raise CellosaurusError(f"flat file download failed: {e}")
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
    _sidecar(side, path, pin)
    return path


def _verify(path, pin):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        head = f.read(4096)
        h.update(head)
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    if h.hexdigest() != pin["sha256"]:
        return False
    text = head.decode("utf-8", "replace")
    if f" Version: {pin['version']}" not in text or pin["updated"] not in text:
        raise CellosaurusError("flat file header does not name the pinned release")
    return True


def _sidecar(side, path, pin):
    meta = {"source": f"{FTP}/cellosaurus.txt", "release": pin["version"],
            "size": pin["size"], "sha256": pin["sha256"]}
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(side), prefix=".side.", suffix=".part")
    with os.fdopen(fd, "w") as f:
        json.dump(meta, f, indent=1)
    os.replace(tmp, side)
PYHELPER
cat > try_it.py <<'PYTRY'
import hashlib, json, os, sys, tempfile, urllib.request
sys.path.insert(0, os.getcwd())
import cellosaurus_api as c

n = 0
def ok(cond, what):
    global n
    if not cond:
        sys.exit(f"FAIL: {what}")
    n += 1
    print("ok  ", what)

def raises(kind, fn, what, text=None):
    try:
        fn()
    except kind as e:
        if type(e) is not kind and kind is c.CellosaurusError and isinstance(e, (c.NotFound, c.Deleted)):
            sys.exit(f"FAIL: {what}: raised {type(e).__name__}, which reads as an answer")
        if text and text not in str(e):
            sys.exit(f"FAIL: {what}: message {e!r} lacks {text!r}")
        ok(True, what)
        return
    except Exception as e:
        sys.exit(f"FAIL: {what}: raised {type(e).__name__}: {e}")
    sys.exit(f"FAIL: {what}: nothing raised")

# ---- live: Cellosaurus release 57.0 or later ---------------------------------
rel = c.release()
major, minor = map(int, rel["version"].split("."))
ok((major, minor) >= (57, 0) and rel["cell_lines"] >= 169000, f"release {rel['version']} ({rel['updated']})")

h = c.cell_line("CVCL_0030", rel)
ok(h["name"] == "HeLa" and h["ac"] == "CVCL_0030" and not h["via_secondary"], "CVCL_0030 is HeLa")
ok(("NCBI_TaxID", "9606") == h["species"][0][:2] and "ACH-001086" in h["depmap"], "HeLa: human, DepMap ACH-001086")
ok(h["problematic"] == [], "HeLa itself carries no problematic-line warning")
mk = {m["marker"]: m for m in h["str"]["markers"]}
ok(mk["Amelogenin"]["calls"] == [{"alleles": "X", "sources": []}] and not mk["Amelogenin"]["conflict"],
   "STR Amelogenin X, no conflict")
d13 = mk["D13S317"]
ok(d13["conflict"] and any(x["alleles"] == "12,13.3" and "ATCC:CCL-2" in x["sources"] for x in d13["calls"])
   and any(x["alleles"] == "12" and "RCB:RCB0007" in x["sources"] for x in d13["calls"]),
   "STR D13S317 conflict kept per source (ATCC 12,13.3; RCB 12)")

e = c.cell_line("CVCL_1906", rel)
ok(e["name"] == "HEp-2" and e["problematic"] and "HeLa" in e["problematic"][0], "HEp-2 warns it is a HeLa derivative")
ok(e["parents"] == ["CVCL_0030"], "HEp-2 derives from CVCL_0030")

s = c.cell_line("CVCL_A596", rel)
ok(s["ac"] == "CVCL_6659" and s["requested"] == "CVCL_A596" and s["via_secondary"] and s["name"] == "11-18",
   "secondary CVCL_A596 resolves to CVCL_6659 (11-18)")
raises(c.Deleted, lambda: c.cell_line("CVCL_0222", rel), "CVCL_0222 is reported deleted, not missing", "COS")

m = c.one("Hep-2")
ok(m["ac"] == "CVCL_1906" and m["matched_as"] == "synonym" and m["problematic"] and m["release"] == rel["version"],
   "'Hep-2' -> CVCL_1906 (synonym, flagged, release named)")
ok(c.one("MCF7")["ac"] == "CVCL_0031", "'MCF7' -> CVCL_0031")
try:
    c.one("10C9"); sys.exit("FAIL: 10C9 should be ambiguous")
except c.Ambiguous as a:
    ok({x["ac"] for x in a.matches} == {"CVCL_R704", "CVCL_A0NZ", "CVCL_C4DF", "CVCL_A6LF"}
       and all(x["matched_as"] == "identifier_base" for x in a.matches), "'10C9' is ambiguous across its 4 lines")
raises(c.NotFound, lambda: c.one("hela"), "'hela' is not a name; case hint names the stored spelling", "identifier 'HeLa'")
ok(c.PINNED_TXT == {"version": "57.0", "updated": "22-October-2026", "size": 122355499,
                    "sha256": "3b5a9fc56b49854230ae90fb7cee57a3bf9f961df98be215a634203526f476ef"},
   "the shipped flat-file pin is the documented release 57.0")

# ---- stubbed failures ---------------------------------------------------------
class R:
    def __init__(self, status, body, ctype="application/json", clen=None):
        self.status, self.body = status, body if isinstance(body, bytes) else body.encode()
        L = str(len(self.body)) if clen is None else clen
        self.headers = {"Content-Type": ctype, **({"Content-Length": L} if L != "" else {})}
    def read(self, k=-1):
        b, self.body = (self.body, b"") if k < 0 else (self.body[:k], self.body[k:])
        return b
    def __enter__(self): return self
    def __exit__(self, *a): return False

real_urlopen = urllib.request.urlopen
c._sleep = lambda s: None
def stub(fn, rel_reply=None):
    rels = iter(rel_reply) if isinstance(rel_reply, list) else None
    def urlopen(req, timeout=None):
        u = req.full_url if hasattr(req, "full_url") else req
        if "release-info" in u and rel_reply is not False:
            return R(200, next(rels) if rels else (rel_reply or REL))
        return fn(u)
    urllib.request.urlopen = urlopen
REL = json.dumps({"Cellosaurus": {"header": {"release": {"nb-cell-lines": "169026", "nb-publications": "1",
                                                          "updated": "2026-10-22", "version": "57.0"}}}})
REL2 = REL.replace('"57.0"', '"58.0"')
rel57 = {"version": "57.0", "updated": "2026-10-22", "cell_lines": 169026}
def rec(ac="CVCL_0030", extra=None, accs=None, names=None):
    cl = {"accession-list": accs or [{"type": "primary", "value": ac}],
          "name-list": names or [{"type": "identifier", "value": "X"}]}
    cl.update(extra or {})
    return json.dumps({"Cellosaurus": {"cell-line-list": [cl]}})

stub(lambda u: R(200, "<html>busy</html>", "text/html"))
raises(c.CellosaurusError, lambda: c.cell_line("CVCL_0030", rel57), "HTML 200 is an error, not a record", "expected JSON")
stub(lambda u: R(404, '{"code": 404, "message": "Item not found, ac: CVCL_0031"}'))
raises(c.CellosaurusError, lambda: c.cell_line("CVCL_0030", rel57), "404 naming another ac is not NotFound", "undocumented 404")
stub(lambda u: R(200, rec().replace("]}}", ", " + json.loads(rec())["Cellosaurus"]["cell-line-list"][0].__repr__().replace("'", '"') + "]}}")))
raises(c.CellosaurusError, lambda: c.cell_line("CVCL_0030", rel57), "two records for one ac are refused", "exactly one")
stub(lambda u: R(200, REL.replace('"169026"', '"5"')), rel_reply=False)
raises(c.CellosaurusError, lambda: c.release(), "an implausible release header is refused", "implausible")
stub(lambda u: R(200, rec("CVCL_0031")))
raises(c.CellosaurusError, lambda: c.cell_line("CVCL_0030", rel57), "a record for another ac is refused", "got CVCL_0031")
stub(lambda u: R(200, rec(accs=[{"type": "primary", "value": "CVCL_0030"}, {"type": "primary", "value": "CVCL_0031"}])))
raises(c.CellosaurusError, lambda: c.cell_line("CVCL_0030", rel57), "two primary accessions are refused")
stub(lambda u: R(200, '{"Cellosaurus": {"cell-line-list": [], "cell-line-list": []}}'))
raises(c.CellosaurusError, lambda: c.cell_line("CVCL_0030", rel57), "duplicate JSON keys are refused", "duplicate")
stub(lambda u: R(200, rec(), clen="99999"))
raises(c.CellosaurusError, lambda: c.cell_line("CVCL_0030", rel57), "a short body is refused", "short body")
stub(lambda u: R(200, rec(extra={"comment-list": [{"category": "Problematic cell line", "value": ""}]})))
raises(c.CellosaurusError, lambda: c.cell_line("CVCL_0030", rel57), "an empty problem warning is refused")
stub(lambda u: R(200, rec(extra={"str-list": {"source-list": [{"odd": 1}], "marker-list": []}})))
raises(c.CellosaurusError, lambda: c.cell_line("CVCL_0030", rel57), "an unknown STR source shape is refused")
stub(lambda u: R(200, rec(extra={"str-list": {"source-list": [], "marker-list": [
    {"conflict": "maybe", "id": "TH01", "marker-data-list": [{"marker-alleles": "7"}]}]}})))
raises(c.CellosaurusError, lambda: c.cell_line("CVCL_0030", rel57), "an unknown conflict flag is refused")
stub(lambda u: R(200, rec(names=[{"type": "identifier", "value": "A"}, {"type": "identifier", "value": "B"}])))
raises(c.CellosaurusError, lambda: c.cell_line("CVCL_0030", rel57), "two identifiers are refused")

NF = '{"code": 404, "message": "Item not found, ac: CVCL_ZZZZ"}'
EMPTY = '{"Cellosaurus": {"cell-line-list": []}}'
DEL = (" Version: 57.0\n\n" + "-" * 76 + "\n\nCVCL_0048  Was never publicly available\n"
       + "".join(f"CVCL_0{i:03d}  gone\n" for i in range(100, 135)))
def route(u):
    if "/cell-line/" in u: return R(404, NF)
    if "/search/" in u: return R(200, EMPTY)
    if "deleted" in u: return R(200, DEL, "text/plain")
    raise AssertionError(u)
stub(route)
raises(c.NotFound, lambda: c.cell_line("CVCL_ZZZZ", rel57), "an unknown ac with no holder and no deletion is NotFound")
stub(lambda u: route(u) if "deleted" not in u else R(200, DEL.replace("57.0", "56.0"), "text/plain"))
raises(c.ReleaseChanged, lambda: c.cell_line("CVCL_ZZZZ", rel57), "a deleted-ACs file from another release is refused")
stub(lambda u: route(u) if "deleted" not in u else R(200, DEL.replace("CVCL_0048  Was", "CVCL_0048 Was"), "text/plain"))
raises(c.CellosaurusError, lambda: c.cell_line("CVCL_ZZZZ", rel57), "a malformed row in the deleted list is refused", "malformed")
stub(lambda u: route(u) if "deleted" not in u else R(200, DEL, "text/plain", clen=""))
raises(c.CellosaurusError, lambda: c.cell_line("CVCL_ZZZZ", rel57), "a deleted list without Content-Length is refused", "no Content-Length")
stub(lambda u: route(u) if "deleted" not in u else R(200, DEL[:-6], "text/plain"))
raises(c.CellosaurusError, lambda: c.cell_line("CVCL_ZZZZ", rel57), "a deleted list cut mid-line is refused", "cut off")
stub(lambda u: route(u) if "deleted" not in u else R(200, DEL.split("CVCL_0110")[0], "text/plain"))
raises(c.CellosaurusError, lambda: c.cell_line("CVCL_ZZZZ", rel57), "a deleted list cut between rows is refused", "rows")
stub(route, rel_reply=[REL, REL2])
raises(c.ReleaseChanged, lambda: c.cell_line("CVCL_ZZZZ", rel57), "a release change after the deleted-list fetch is refused")
SELF = json.dumps({"Cellosaurus": {"cell-line-list": [{"accession-list": [{"type": "primary", "value": "CVCL_ZZZZ"}]}]}})
srch = iter([SELF, EMPTY])
stub(lambda u: route(u) if "/search/" not in u else R(200, next(srch)))
raises(c.CellosaurusError, lambda: c.cell_line("CVCL_ZZZZ", rel57), "a 404 for an ac search lists as primary is a contradiction", "primary")
HOLD = json.dumps({"Cellosaurus": {"cell-line-list": [{"accession-list": [{"type": "primary", "value": "CVCL_0001"},
                                                                         {"type": "secondary", "value": "CVCL_ZZZZ"}]}]}})
srch2 = iter([HOLD, EMPTY, EMPTY])
stub(lambda u: (R(404, NF.replace("CVCL_ZZZZ", "CVCL_0001")) if "CVCL_0001" in u else route(u)) if "/search/" not in u else R(200, next(srch2)))
raises(c.CellosaurusError, lambda: c.cell_line("CVCL_ZZZZ", rel57), "a holder that 404s is a contradiction, not NotFound", "holds")
stub(lambda u: R(200, rec()), rel_reply=REL2)
raises(c.ReleaseChanged, lambda: c.cell_line("CVCL_0030", rel57), "a release change during a lookup is refused")
stub(lambda u: R(200, rec(extra={"comment-list": False})))
raises(c.CellosaurusError, lambda: c.cell_line("CVCL_0030", rel57), "a malformed comment-list is refused", "comment-list")
for what, strl in [("a null STR source", {"source-list": [], "marker-list": [{"conflict": "true", "id": "TH01",
                        "marker-data-list": [{"marker-alleles": "7", "source-list": [None]}]}]}),
                   ("an empty STR marker", {"source-list": [], "marker-list": [{}]}),
                   ("an empty STR source", {"source-list": [{}], "marker-list": [{"conflict": "false", "id": "TH01",
                        "marker-data-list": [{"marker-alleles": "7"}]}]}),
                   ("an STR profile with no markers", {"source-list": [], "marker-list": []})]:
    stub(lambda u, strl=strl: R(200, rec(extra={"str-list": strl})))
    raises(c.CellosaurusError, lambda: c.cell_line("CVCL_0030", rel57), f"{what} is refused")
stub(lambda u: R(200, rec(extra={"str-list": {"source-list": [{"xref": {"database": "ATCC", "accession": " "}}],
                                              "marker-list": [{"conflict": "false", "id": "TH01",
                                                               "marker-data-list": [{"marker-alleles": "7"}]}]}})))
raises(c.CellosaurusError, lambda: c.cell_line("CVCL_0030", rel57), "a blank STR source accession is refused", "empty")
ALIAS = json.dumps({"Cellosaurus": {"cell-line-list": [{"accession-list": [{"type": "primary", "value": "CVCL_0007"}],
    "name-list": [{"type": "identifier", "value": "Canon"}, {"type": "synonym", "value": "ALIAS"}],
    "comment-list": [{"category": "Problematic cell line", "value": "Misidentified. Is in fact X."}]}]}})
seq0 = iter([ALIAS, '{"Cellosaurus": {"cell-line-list": []}}'])
stub(lambda u: R(200, next(seq0)))
raises(c.NotFound, lambda: c.one("alias"), "a case-only hint names the stored synonym", "synonym 'ALIAS'")
seq1 = iter([ALIAS, '{"Cellosaurus": {"cell-line-list": []}}'])
stub(lambda u: R(200, next(seq1)))
try:
    c.one("alias"); sys.exit("FAIL: alias should be NotFound")
except c.NotFound as e:
    ok("PROBLEMATIC: Misidentified. Is in fact X." in str(e) and e.candidates[0]["problematic"] == ["Misidentified. Is in fact X."],
       "a case-only hint carries the hinted line's warnings in full")
stub(lambda u: R(200, rec(), clen="abc"))
raises(c.CellosaurusError, lambda: c.cell_line("CVCL_0030", rel57), "a malformed Content-Length is refused", "bad Content-Length")
TWO = json.dumps({"Cellosaurus": {"cell-line-list": [
    {"accession-list": [{"type": "primary", "value": "CVCL_0001"}, {"type": "secondary", "value": "CVCL_ZZZZ"}]},
    {"accession-list": [{"type": "primary", "value": "CVCL_0002"}, {"type": "secondary", "value": "CVCL_ZZZZ"}]}]}})
srch3 = iter([TWO, EMPTY])
stub(lambda u: route(u) if "/search/" not in u else R(200, next(srch3)))
raises(c.CellosaurusError, lambda: c.cell_line("CVCL_ZZZZ", rel57), "a secondary ac held by two lines is refused", "several")

def page(start, n_rows, base=0):
    return json.dumps({"Cellosaurus": {"cell-line-list": [
        {"accession-list": [{"type": "primary", "value": f"CVCL_{base + start + i:04d}"}],
         "name-list": [{"type": "identifier", "value": f"N{base + start + i}"}]} for i in range(n_rows)]}})
calls = []
def start_of(u): return int(u.split("start=")[1].split("&")[0])
def paged(u):
    calls.append(u)
    st = start_of(u)
    return R(200, page(st, max(0, min(1000, 1005 - st))))
stub(paged)
got = c._search("idsy:x", "ac,idsy")
ok(len(got) == 1005 and len(calls) == 3 and "sort=ac+asc" in calls[0], "paging runs to an empty page, sorted by ac")
stub(lambda u: R(200, page(start_of(u), max(0, min(100, 250 - start_of(u))))))
ok(len(c._search("idsy:x", "ac")) == 250, "a server that caps pages at 100 still yields all 250")
stub(lambda u: R(200, page(start_of(u), max(0, min(1000, 2000 - start_of(u))))))
ok(len(c._search("idsy:x", "ac", max_pages=2)) == 2000, "exactly the page limit is complete, not truncated")
stub(lambda u: R(200, page(0, 1000)))
raises(c.CellosaurusError, lambda: c._search("idsy:x", "ac"), "a repeat across pages is refused", "twice")
stub(lambda u: R(200, page(0, 1001)))
raises(c.CellosaurusError, lambda: c._search("idsy:x", "ac"), "an over-full page is refused", "asked for")
stub(lambda u: R(200, page(start_of(u), 1000)))
raises(c.Truncated, lambda: c._search("idsy:x", "ac", max_pages=2), "endless full pages stop as Truncated")
seq = iter([REL, page(0, 3), '{"Cellosaurus": {"cell-line-list": []}}', REL2])
stub(lambda u: R(200, next(seq)), rel_reply=False)
raises(c.ReleaseChanged, lambda: c.resolve("N1"), "a release change mid-lookup is refused")

# download: a bad file never replaces a good one
urllib.request.urlopen = real_urlopen
d = tempfile.mkdtemp()
good = b" Version: 57.0\n Last update: 22-October-2026\n" + b"x" * 100
c.PINNED_TXT = {"version": "57.0", "updated": "22-October-2026", "size": len(good),
                "sha256": hashlib.sha256(good).hexdigest()}
stub(lambda u: R(200, good, "text/plain"))
p = c.download_txt(d)
ok(open(p, "rb").read() == good and json.load(open(p + ".json"))["sha256"] == c.PINNED_TXT["sha256"],
   "a verified flat file is saved with its sidecar")
bad = good[:-1] + b"y"
stub(lambda u: R(200, bad, "text/plain"))
with open(p, "wb") as f: f.write(b"corrupt")
raises(c.CellosaurusError, lambda: c.download_txt(d), "a same-size file with the wrong hash is refused", "does not match")
ok(open(p, "rb").read() == b"corrupt" and not [x for x in os.listdir(d) if x.endswith(".part")],
   "a refused download leaves the old file and no temp file")
stub(lambda u: R(200, good + b"more", "text/plain"))
raises(c.CellosaurusError, lambda: c.download_txt(d), "a larger-than-pinned download is refused", "larger")
urllib.request.urlopen = real_urlopen
print(f"all {n} checks passed")
PYTRY
python3 try_it.py
```

## Sources

- Cellosaurus: https://www.cellosaurus.org, API at https://api.cellosaurus.org, files at
  https://ftp.expasy.org/databases/cellosaurus/
- Bairoch A. The Cellosaurus, a Cell-Line Knowledge Resource. J Biomol Tech 2018.
  PMID:29805321
- Licence: https://www.cellosaurus.org/description.html (CC BY 4.0)
