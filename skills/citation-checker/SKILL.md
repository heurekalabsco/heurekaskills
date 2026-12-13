---
name: citation-checker
description: Check a manuscript's citations — each in-text citation matches a reference, each reference exists with the right DOI, authors and year (Crossref, OpenAlex, DataCite), retractions flagged. Optional capped step tests claims against open full text.
category: analysis
license: MIT
author: Stephen D. Turner (adapted by Heureka Labs)
attribution: https://github.com/UVADS/skills-agents/tree/main/skills/citation-checker
version: 1.0.0
tags: [manuscript, literature, publishing, peer-review, openalex]
covers: [citation check, reference check, bibliography, references, fabricated references, hallucinated citations, fake references, ai-generated references, wrong doi, retracted paper, retraction, expression of concern, crossref, openalex, datacite, europe pmc, bibtex, biblatex, bib file, pandoc citations, latex cite, markdown, quarto, claim support, miscitation, manuscript review, thesis, peer review, pre-submission check]
datasets: ['https://api.crossref.org/works/10.1016/S0140-6736(97)11096-0', https://api.crossref.org/works/10.1371/journal.pmed.0020124, 'https://api.openalex.org/works?search=Attention%20Is%20All%20You%20Need&per_page=5', https://api.openalex.org/works/doi:10.1111/j.2517-6161.1995.tb02031.x, https://doi.org/api/handles/10.5281/zenodo.24940333, https://api.datacite.org/dois/10.5281/zenodo.24940333, 'https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI%3A%2210.1371%2Fjournal.pmed.0020124%22&format=json&resultType=lite', https://www.ebi.ac.uk/europepmc/webservices/rest/PMC1182327/fullTextXML]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-13
  against: Crossref REST API, OpenAlex API, DOI Handle API, DataCite REST API and Europe PMC REST API as of 2026-12-13 / Python 3.14 / bibtexparser 1.4.4
  executed: 8
  unverified: 0
---
# Citation checker

Checks the citations in a manuscript in three layers, each resting on the one before:

1. **Internal consistency.** Every in-text citation has a reference entry, every entry is
   cited, and no key is defined twice.
2. **Existence and metadata.** Each reference is looked up in Crossref, OpenAlex and (for
   DataCite DOIs) DataCite. The checker confirms it is a real work, and that its DOI, its
   authors and its year match. Retractions, corrections and expressions of concern are
   flagged from every provider that reports them.
3. **Claim support (opt-in, capped).** For a cited work with open-access full text, it finds
   the passages that bear on the sentence citing it, so the agent can judge whether the
   source says what the manuscript says, and quote it.

Layers 1 and 2 run by default and are cheap: a handful of API calls per reference. Layer 3
reads full papers, so it is **off unless asked for** and capped at `max_claims` instances per
run. A reader asking "are my references real?" gets layers 1 and 2, with a report that says
claims were not checked.

## Principles

These decide whether the report can be trusted, so they come before any code.

- **A failed lookup is never evidence of fabrication.** Every reference ends in one of
  five states:
  - `verified`: found, and the metadata agrees.
  - `metadata_mismatch`: found, but the DOI, the authors or the year disagree.
  - `probable_match`: a near title that a person should look at.
  - `not_found`: every provider queried answered cleanly and none had the work.
  - `unverifiable`: a provider errored, timed out, rate-limited or sent a malformed body.

  Only `not_found` can be reported as possibly fabricated, and the finding names the
  providers actually asked.
- **"Not found" is a fact about the databases, not about the world.** Books, chapters,
  theses, reports, non-English work and very recent papers are thin in Crossref and OpenAlex.
  Escalate (see *When a reference is not found*) before calling anything fabricated.
- **Evidence over memory.** A verdict about a reference rests on a retrieved record. A
  verdict about what a paper says rests on text retrieved from that paper. Use what you
  remember about famous papers only to decide where to look.
- **The manuscript is confidential.** Only reference metadata goes to the APIs below:
  titles, author surnames, years and identifiers. Layer 3 matches the citing sentence
  against the fetched paper locally, so the sentence never leaves the machine. Never paste
  manuscript text into a web search without asking.

## Setup

Python 3.9+ and one package, `bibtexparser` 1.x, licensed "LGPLv3 or BSD". No account or key
is needed for any source.

```bash
python3 -m pip install "bibtexparser>=1.4,<2"
```

For Crossref's polite pool, export `CROSSREF_MAILTO` set to **your own** address. The checker
sends it only to Crossref, in the `mailto` parameter and the User-Agent. Nothing is
hard-coded, and with the variable unset the checker uses Crossref's public pool. OpenAlex
allows 1,000 requests a day per IP without a key. `journal-selection` explains how to get a
free key and keep it out of files; `OPENALEX_API_KEY` is read if set. A 40-reference
manuscript uses roughly 150–250 requests across all providers.

The code below is one module, `citecheck.py`, in five parts. Every part starts with the
line `# file: citecheck.py`. Write them into that file in order. *Try it* builds the file the
same way from this page, so the code tested there is the code shown here.

### Part 1: HTTP, with per-provider pacing and honest failure

```python
# file: citecheck.py — part 1: HTTP
import csv, difflib, html, json, os, re, socket, time, unicodedata
import urllib.error, urllib.parse, urllib.request

MAILTO = os.environ.get("CROSSREF_MAILTO", "").strip()      # set by the user; never hard-coded
OPENALEX_KEY = os.environ.get("OPENALEX_API_KEY", "").strip()
UA = "citation-checker/2.0 (heurekaskills.com skill; Python urllib)"
PACE = {"crossref": 0.1 if MAILTO else 0.25, "openalex": 0.15, "handle": 0.1,
        "datacite": 0.1, "europepmc": 0.2}                   # seconds between calls, per provider
MAX_WAIT = 300                                               # give up rather than wait longer
_last = {}
sleep = time.sleep                                           # replaced by the stub tests

class ProviderError(Exception):
    """A provider gave no usable answer: transport error, 429/5xx, malformed or empty body."""

def fetch(provider, url, accept="application/json", tries=4):
    """GET -> (status, text). 404/410 are answers and are returned; everything else that is
    not a 200 with a body raises ProviderError after retries."""
    ua = UA + (f"; mailto:{MAILTO}" if MAILTO and provider == "crossref" else "")
    last = "no attempt"
    for i in range(tries):
        gap = PACE.get(provider, 0.2) - (time.time() - _last.get(provider, 0))
        if gap > 0:
            sleep(gap)
        _last[provider] = time.time()
        req = urllib.request.Request(url, headers={"User-Agent": ua, "Accept": accept})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                body = r.read().decode("utf-8", "replace")
            if not body.strip():
                raise ProviderError(f"{provider}: empty body")
            return r.status, body
        except urllib.error.HTTPError as e:
            if e.code in (404, 410):
                return e.code, ""
            last = f"HTTP {e.code}"
            if e.code in (429, 500, 502, 503, 504) and i < tries - 1:
                ra = (e.headers or {}).get("Retry-After", "")
                wait = float(ra) if ra.strip().isdigit() else 2 * 2 ** i
                if wait > MAX_WAIT:
                    raise ProviderError(f"{provider}: HTTP {e.code}, Retry-After {ra}s")
                sleep(wait)
                continue
            raise ProviderError(f"{provider}: {last}")
        except (urllib.error.URLError, TimeoutError, socket.timeout, ConnectionError) as e:
            last = f"{type(e).__name__}: {e}"
            if i < tries - 1:
                sleep(2 * 2 ** i)
                continue
    raise ProviderError(f"{provider}: {last} after {tries} attempts")

def get_json(provider, url, ok):
    """-> (status, json or None). ok(json) must hold, or the body is an error envelope."""
    status, body = fetch(provider, url)
    if status in (404, 410):
        return status, None
    try:
        j = json.loads(body)
    except ValueError:
        raise ProviderError(f"{provider}: malformed JSON")
    if not ok(j):
        raise ProviderError(f"{provider}: unexpected response shape")
    return status, j

def crossref_url(path, **params):
    if MAILTO:
        params["mailto"] = MAILTO
    return "https://api.crossref.org/" + path + ("?" + urllib.parse.urlencode(params) if params else "")

def openalex_url(path, **params):
    if OPENALEX_KEY:
        params["api_key"] = OPENALEX_KEY
    return "https://api.openalex.org/" + path + ("?" + urllib.parse.urlencode(params) if params else "")
```

`Retry-After` is honoured up to five minutes. Past that the provider is reported as failed,
not waited on, because an exhausted daily budget does not clear within any wait a script
should make. A `200` with an empty body or the wrong shape (an error envelope) counts as a
failure, never as "no results".

## Step 1: extract citations and check consistency

`bibtexparser` reads the `.bib`. It handles `@type(...)` as well as `@type{...}`, `#`
concatenation, `@string` macros, nested braces, and TeX accents (`M{\"u}ller` → `Müller`). The
year comes from `year`, or from BibLaTeX `date`. A non-numeric year (`forthcoming`,
`in press`) becomes a note, not a crash.

Citations are read from Markdown, Quarto and R Markdown (`[@key]`, `[@a; @b]`, `@key` in
text) and from LaTeX (`\cite`, `\citep`, `\citet`, `\parencite`, `\textcite`, `\autocite`,
with up to two `[...]` arguments and several keys). In LaTeX input, comments are stripped
first; a `%` in Markdown is left alone. For a
Word or PDF manuscript, export the reference list to `.bib` from the reference manager, or
convert the document to Markdown first (pandoc reads `.docx`).

```python
# file: citecheck.py — part 2: parsing and consistency
import bibtexparser
from bibtexparser.bparser import BibTexParser
from bibtexparser.customization import convert_to_unicode

PARTICLES = {"de", "la", "le", "du", "des", "del", "della", "der", "den", "van", "von", "da", "dos", "di", "zu", "ter", "ten", "st"}

def norm_text(s):
    """Unicode-aware: case-folded words in any script, accents dropped, punctuation removed."""
    s = unicodedata.normalize("NFKD", html.unescape(s or ""))
    s = "".join(c for c in s if not unicodedata.combining(c)).casefold()
    s = re.sub(r"^\s*retracted\s*:?\s*", "", s)               # OpenAlex prefixes "RETRACTED:"
    return re.findall(r"\w+", s)

def split_authors(field):
    """BibTeX author field -> list of surnames as written (particles kept)."""
    out = []
    for a in re.split(r"\s+and\s+", (field or "").strip()):
        a = a.strip().strip("{}")
        if not a or a.lower() == "others":
            continue
        if "," in a:
            out.append(a.split(",")[0].strip())
        else:
            parts = a.split()
            i = next((k for k, p in enumerate(parts[:-1]) if p.lower() in PARTICLES), len(parts) - 1)
            out.append(" ".join(parts[i:]))
    return out

def surname_key(name):
    """'de la Cruz' -> 'cruz'; 'Müller' -> 'muller'. Last particle-free word, normalised."""
    words = [w for w in norm_text(name) if w not in PARTICLES]
    return words[-1] if words else ""

def parse_bib(text):
    p = BibTexParser(common_strings=True)
    p.customization = convert_to_unicode
    p.ignore_nonstandard_types = False
    entries = bibtexparser.loads(text, p).entries
    refs, seen, dups = {}, set(), []
    for e in entries:
        key = e["ID"]
        if key in seen:
            dups.append(key)
        seen.add(key)
        raw_year = (e.get("year") or e.get("date") or "").strip()
        m = re.match(r"(\d{4})", raw_year)
        refs[key] = {"type": e.get("ENTRYTYPE", ""), "title": e.get("title", ""),
                     "authors": split_authors(e.get("author", "")),
                     "et_al": "others" in (e.get("author", "").lower()),
                     "year": int(m.group(1)) if m else None, "raw_year": raw_year,
                     "journal": e.get("journal") or e.get("journaltitle") or e.get("booktitle", ""),
                     "doi": e.get("doi", ""), "url": e.get("url", "")}
    return refs, dups

CITE_TEX = re.compile(r"\\(?:cite|citep|citet|parencite|textcite|autocite|footcite)\*?"
                      r"(?:\s*\[[^\]]*\]){0,2}\s*\{([^}]+)\}")
CITE_MD = re.compile(r"(?<![\w@.])-?@([A-Za-z0-9_](?:[\w:.#$%&+?<>~/-]*\w)?)")

def find_citations(text):
    """-> [{key, sentence}] in document order, one row per key per citation. Citations are
    matched on the whole text, so an abbreviation like "Fig. S2" inside a citation's
    optional argument cannot split it; the sentence is only the evidence shown."""
    if re.search(r"\\(?:documentclass|begin|section|\w*cite\w*)\b", text):
        text = re.sub(r"(?m)(?<!\\)%.*$", "", text)            # LaTeX comments; Markdown keeps its %
    text = re.sub(r"(?s)\A---\n.*?\n---\n", "", text)          # YAML front matter
    text = re.sub(r"\s+", " ", text)
    masked = CITE_TEX.sub(lambda m: "x" * len(m.group(0)), text)   # no sentence breaks inside a citation
    bounds = [0] + [m.end() for m in re.finditer(r"(?<=[.!?])\s+(?=[A-Z\\])", masked)] + [len(text)]
    def sentence(pos):
        k = max(i for i, b in enumerate(bounds) if b <= pos)
        return text[bounds[k]:bounds[min(k + 1, len(bounds) - 1)]].strip()
    hits = []
    for m in CITE_TEX.finditer(text):
        hits += [(m.start(), k.strip()) for k in m.group(1).split(",") if k.strip()]
    hits += [(m.start(), m.group(1)) for m in CITE_MD.finditer(CITE_TEX.sub(lambda m: " " * len(m.group(0)), text))]
    return [{"key": k, "sentence": sentence(pos)} for pos, k in sorted(hits)]

def consistency(refs, dups, cites):
    cited = {c["key"] for c in cites}
    rows = [{"severity": "major", "ref": k, "issue": "cited in the text but not in the reference list",
             "evidence": next(c["sentence"] for c in cites if c["key"] == k)} for k in sorted(cited - set(refs))]
    rows += [{"severity": "minor", "ref": k, "issue": "in the reference list but never cited", "evidence": ""}
             for k in sorted(set(refs) - cited)]
    rows += [{"severity": "minor", "ref": k, "issue": "key defined more than once in the .bib", "evidence": ""}
             for k in sorted(set(dups))]
    rows += [{"severity": "info", "ref": k, "issue": f"year is not a number ('{r['raw_year']}'), so it is not checked", "evidence": ""}
             for k, r in refs.items() if r["raw_year"] and r["year"] is None]
    return rows
```

`CITE_MD` refuses an `@` preceded by a word character, so e-mail addresses in an author block
are not read as citations. With pandoc-crossref, `@fig:x` and `@tbl:x` are cross-references;
drop keys with those prefixes.

## Step 2: check that each reference exists and matches

### Part 3: provider records

Each provider's answer is turned into the same record shape. Each call is wrapped, so a
failure is recorded against that provider and the other providers' evidence is kept.

```python
# file: citecheck.py — part 3: provider records
def clean_doi(d):
    d = (d or "").strip()
    d = re.sub(r"^(https?://)?(dx\.)?doi\.org/", "", d, flags=re.I)
    d = re.sub(r"^doi:\s*", "", d, flags=re.I)
    return d.strip().lower()

def q(doi):
    return urllib.parse.quote(doi, safe="/()")

def rec_crossref(m):
    years = set()
    for k in ("published-print", "published-online", "issued"):
        dp = ((m.get(k) or {}).get("date-parts") or [[None]])[0]
        if dp and dp[0]:
            years.add(int(dp[0]))
    names = [a.get("family") or a.get("name", "") for a in m.get("author") or []]
    return {"source": "crossref", "title": (m.get("title") or [""])[0], "authors": names,
            "years": years, "doi": clean_doi(m.get("DOI")),
            "updates": sorted({u.get("type", "") for u in m.get("updated-by") or []}), "retracted": None}

def rec_openalex(w):
    names = [((a.get("author") or {}).get("display_name") or "") for a in w.get("authorships") or []]
    return {"source": "openalex", "title": w.get("title") or "", "authors": names,
            "years": {w["publication_year"]} if w.get("publication_year") else set(),
            "doi": clean_doi(w.get("doi")), "updates": [], "retracted": bool(w.get("is_retracted"))}

def rec_datacite(d):
    a = d["data"]["attributes"]
    names = [c.get("familyName") or c.get("name", "") for c in a.get("creators") or []]
    return {"source": "datacite", "title": (a.get("titles") or [{}])[0].get("title", ""), "authors": names,
            "years": {int(a["publicationYear"])} if a.get("publicationYear") else set(),
            "doi": clean_doi(a.get("doi")), "updates": [], "retracted": None}

def crossref_by_doi(doi):
    st, j = get_json("crossref", crossref_url("works/" + q(doi)), lambda j: isinstance(j.get("message"), dict))
    return rec_crossref(j["message"]) if j else None

def openalex_by_doi(doi):
    st, j = get_json("openalex", openalex_url("works/doi:" + q(doi)), lambda j: "id" in j)
    return rec_openalex(j) if j else None

def handle_registered(doi):
    """True / False from the DOI Handle API. Anything but code 1 or 100 is unverifiable."""
    st, j = get_json("handle", "https://doi.org/api/handles/" + q(doi), lambda j: "responseCode" in j)
    code = (j or {}).get("responseCode")
    if code == 1:
        return True
    if code == 100 or st == 404:
        return False
    raise ProviderError(f"handle: responseCode {code}")

def datacite_by_doi(doi):
    st, j = get_json("datacite", "https://api.datacite.org/dois/" + urllib.parse.quote(doi, safe=""),
                     lambda j: isinstance(j.get("data"), dict))
    return rec_datacite(j) if j else None

def crossref_search(ref):
    text = " ".join(x for x in (" ".join(ref["authors"][:1]), str(ref["year"] or ""), ref["title"], ref["journal"]) if x)
    st, j = get_json("crossref", crossref_url("works", rows=5, **{"query.bibliographic": text}),
                     lambda j: isinstance((j.get("message") or {}).get("items"), list))
    if j is None:
        raise ProviderError("crossref: search endpoint returned 404")
    return [rec_crossref(m) for m in j["message"]["items"]]

def openalex_search(ref):
    st, j = get_json("openalex", openalex_url("works", search=ref["title"], per_page=5),
                     lambda j: isinstance(j.get("results"), list))
    if j is None:
        raise ProviderError("openalex: search endpoint returned 404")
    return [rec_openalex(w) for w in j["results"]]
```

### Part 4: judging a reference

The title is judged first. A near-exact title (similarity ≥ 0.9 on normalised words, also
tried with any subtitle after `:` removed from either side) identifies the work. Authors and
year are then separate findings, so a missing author field or a print/online year never hides
an exact title. Between 0.75 and 0.9 is `probable_match`. A title that normalises to nothing,
for example punctuation only, is never scored as equal to another empty title.

The DOI path uses the same judgement. A DOI whose record has a different title is "a different
work". A DOI whose record has the right title still has its authors and year compared.

Retraction status comes from **every** provider that holds the matched DOI: Crossref
`updated-by` (which carries Retraction Watch data) and OpenAlex `is_retracted`. If either
says retracted, it is reported. If a provider failed on that check, the report says
"retraction status unchecked by …" instead of staying silent.

```python
# file: citecheck.py — part 4: judging a reference
def title_sim(a, b):
    x, y = norm_text(a), norm_text(b)
    if not x or not y:
        return 0.0                                     # never equate two empty titles
    def main(t):                                       # drop a subtitle after ':'
        return norm_text(re.split(r"\s*[:—]\s+", t, 1)[0])
    best = 0.0
    for p in (x, main(a)):
        for r in (y, main(b)):
            if p and r:
                best = max(best, difflib.SequenceMatcher(None, " ".join(p), " ".join(r)).ratio())
    return best

def author_findings(ref, rec):
    """Compare every cited surname with the record's surnames; the first author by position."""
    if not ref["authors"] or not rec["authors"]:
        return []
    have = [surname_key(n) for n in rec["authors"]]
    cited = [surname_key(n) for n in ref["authors"]]
    out = []
    if cited[0] and have[0] and cited[0] != have[0]:
        out.append(("major", f"first author is {rec['authors'][0]}, cited as {ref['authors'][0]}"))
    missing = [ref["authors"][i] for i, c in enumerate(cited) if c and c not in have]
    if missing and not (len(missing) == 1 and out and surname_key(missing[0]) == cited[0]):
        out.append(("major", f"cited author(s) not on the record: {', '.join(missing)}"))
    return out

def year_findings(ref, recs):
    if ref["year"] is None:
        return []
    years = set().union(*[r["years"] for r in recs]) if recs else set()
    if not years:
        return []
    if ref["year"] in years:
        near = sorted(y for y in years if 0 < abs(y - ref["year"]) <= 2)
        return [("info", f"providers also give {near} (online vs print); cited {ref['year']} matches one")] if near else []
    off = min(abs(y - ref["year"]) for y in years)
    sev = "minor" if off <= 2 and len(years) > 1 else ("minor" if off == 1 else "major")
    return [(sev, f"year is {'/'.join(map(str, sorted(years)))}, cited as {ref['year']}")]

def agreement(ref, r):
    cited = {surname_key(n) for n in ref["authors"]} - {""}
    have = {surname_key(n) for n in r["authors"]}
    return (len(cited & have) / len(cited) if cited else 0) + (1 if ref["year"] in r["years"] else 0)

def best(ref, recs):
    """Title first. Among near-exact titles (>= 0.9), prefer the one whose authors and year
    agree, so a same-titled different paper does not win on list order."""
    scored = [(title_sim(ref["title"], r["title"]), r) for r in recs]
    scored.sort(key=lambda x: (-(x[0] >= 0.9), -(agreement(ref, x[1]) if x[0] >= 0.9 else 0), -x[0]))
    return scored[0] if scored else (0.0, None)

def call(ev, provider, fn, *args):
    ev["queried"].add(provider)
    try:
        return fn(*args)
    except ProviderError as e:
        ev["errors"][provider] = str(e)
        return None

def lookup(key, ref):
    ev = {"queried": set(), "errors": {}}
    out = {"ref": key, "status": None, "matched": None, "confirmed_by": [], "problems": [], "evidence": ev}
    doi = clean_doi(ref["doi"])
    doi_recs, doi_state = [], None
    if doi:
        cr = call(ev, "crossref", crossref_by_doi, doi)
        if cr is None and "crossref" not in ev["errors"]:
            reg = call(ev, "handle", handle_registered, doi)
            if reg is False:
                doi_state = "unregistered"
            elif reg:
                dc = call(ev, "datacite", datacite_by_doi, doi)
                doi_recs += [dc] if dc else []
        doi_recs += [cr] if cr else []
        oa = call(ev, "openalex", openalex_by_doi, doi)
        doi_recs += [oa] if oa else []
    t, top = best(ref, doi_recs)
    if doi_recs and t >= 0.9:
        matched = [r for r in doi_recs if title_sim(ref["title"], r["title"]) >= 0.9]
        out["confirmed_by"] = [f"{r['source']} (DOI)" for r in matched]
    else:
        matched = []
        if doi_recs:
            out["problems"].append(("major", f"DOI {doi} resolves to a different work: \"{top['title']}\""))
        if doi_state == "unregistered":
            out["problems"].append(("major", f"DOI {doi} is not registered with any agency (Handle API code 100)"))
        cands = (call(ev, "crossref", crossref_search, ref) or []) + (call(ev, "openalex", openalex_search, ref) or [])
        t, top = best(ref, cands)
        if t >= 0.9:
            matched = [r for r in cands if title_sim(ref["title"], r["title"]) >= 0.9 and (not top["doi"] or r["doi"] == top["doi"])]
            out["confirmed_by"] = sorted({f"{r['source']} (title search)" for r in matched})
            if doi and top["doi"] and top["doi"] != doi:
                out["problems"].append(("major", f"the cited work's DOI is {top['doi']}, not {doi}"))
            elif not doi and top["doi"]:
                out["problems"].append(("info", f"DOI available but not given: {top['doi']}"))
        elif t >= 0.75:
            out.update(status="probable_match", matched=top)
            out["problems"].append(("minor", f"closest record is \"{top['title']}\" ({top['source']}); confirm by hand"))
    if matched:
        m = dict(matched[0])
        out["matched"] = m
        out["problems"] += author_findings(ref, m) + year_findings(ref, matched)
        mdoi = m["doi"]
        if mdoi:                                            # retraction: every provider holding this DOI
            have = {r["source"]: r for r in matched if r["doi"] == mdoi}
            if "crossref" not in have and "crossref" not in ev["errors"]:
                r = call(ev, "crossref", crossref_by_doi, mdoi)
                if r: have["crossref"] = r
            if "openalex" not in have and "openalex" not in ev["errors"]:
                r = call(ev, "openalex", openalex_by_doi, mdoi)
                if r: have["openalex"] = r
            ups = set().union(*[set(r["updates"]) for r in have.values()])
            if "retraction" in ups or any(r["retracted"] for r in have.values()):
                who = [s for s, r in have.items() if r["retracted"] or "retraction" in r["updates"]]
                out["problems"].append(("critical", f"the cited work has been RETRACTED (per {', '.join(who)})"))
            if "expression_of_concern" in ups:
                out["problems"].append(("major", "an expression of concern has been issued (per crossref)"))
            if "correction" in ups:
                out["problems"].append(("info", "a correction has been published (per crossref)"))
            unchecked = [p for p in ("crossref", "openalex") if p in ev["errors"]]
            if unchecked:
                out["problems"].append(("minor", f"retraction status unchecked by {', '.join(unchecked)}: provider failed"))
        major = any(s in ("major", "critical") and "RETRACTED" not in p and "concern" not in p for s, p in out["problems"])
        out["status"] = "metadata_mismatch" if major else "verified"
    elif out["status"] is None:
        asked = ", ".join(sorted(ev["queried"]))
        if ev["errors"]:
            out["status"] = "unverifiable"
            out["problems"].append(("minor", "could not be verified — provider failure: " + "; ".join(ev["errors"].values())))
        else:
            out["status"] = "not_found"
            out["problems"].append(("critical", f"not found in {asked} — possibly fabricated; escalate by hand before treating it as fabricated"))
    return out

def lookup_all(refs):
    res = {}
    for k, r in refs.items():
        try:
            res[k] = lookup(k, r)
        except Exception as e:                              # one bad reference never stops the batch
            res[k] = {"ref": k, "status": "unverifiable", "matched": None, "confirmed_by": [],
                      "problems": [("minor", f"could not be verified — {type(e).__name__}: {e}")],
                      "evidence": {"queried": set(), "errors": {"checker": str(e)}}}
    return res
```

Three traps this routes around:

- **A DOI that resolves is not a DOI that is right.** A DOI pointing at a different paper is
  the commonest signature of an AI-drafted reference list, and it passes any check that only
  asks whether the DOI exists.
- **Crossref 404 does not mean unregistered.** Zenodo, Dryad and figshare DOIs are minted by
  DataCite, so Crossref returns 404 for real ones. Only the Handle API's `responseCode` says
  whether a DOI exists at all: `1` registered, `100` not. Any other answer is unverifiable.
- **Crossref's own relevance score is not a threshold.** Its bibliographic matcher always
  returns something, including for an invented reference, so matching rests on the title.

Every cited surname is checked against the record's author list, after particles (`de la`,
`van`) and accents are normalised away. Order is checked only for the first author. Author
lists truncated with `and others` are compared as far as they go.

### When a reference is not found

Before a `not_found` "possibly fabricated" finding is acted on, escalate in this order, and
stop when the work turns up:

1. Read the raw `.bib` entry. A title merged with the next entry, or a missing word, explains
   most misses. Fix it and rerun `lookup` for that key.
2. Search the exact title, then its most distinctive half, with whatever search tool is
   available. The title is public metadata; the manuscript sentence is not.
3. For biomedical work, search Europe PMC by title. `europe-pmc` covers its query grammar.
4. For a book, use the ISBN or the publisher catalogue. For a thesis, the university
   repository. For a report, the issuing organisation's site.
5. Check whether the cited journal published anything at that volume and page range.

Say where you looked. Use "possibly fabricated" only when the pattern fits: plausible
details, a real journal, nothing anywhere. Otherwise say "could not be located". An
`unverifiable` reference is rerun once the failing provider recovers. It is never escalated
as a fabrication.

## Step 3 (opt-in): test claims against full text

Off by default. Run it when the reader asks whether sources support the claims, and keep
`max_claims` small at first, because every instance means fetching and reading a paper.

It only uses references whose status is `verified` and whose matched DOI equals the DOI the
reference itself gives, so it cannot read the wrong paper. It finds open-access full text
through Europe PMC, and the Europe PMC hit must carry the same DOI. It keeps the abstract and
body, and ranks the paper's sentences by overlap with the content words of the citing
sentence. **It decides nothing.** It hands the agent the citing sentence and the best
passages. The agent reads them, searches the paper further when the top passages miss, and
gives a verdict. Every skipped citation is counted with its reason.

```python
# file: citecheck.py — part 5: claim support and report
STOP = set("the a an of and or in on to for with by from is are was were be been that this these those as at it its "
           "we our their which than more most can may not no into using used between".split())

def europepmc_fulltext(doi):
    query = urllib.parse.quote(f'DOI:"{doi}"')
    st, j = get_json("europepmc", "https://www.ebi.ac.uk/europepmc/webservices/rest/search?query="
                     f"{query}&format=json&resultType=lite", lambda j: "resultList" in j)
    hits = [h for h in (j or {}).get("resultList", {}).get("result", []) if clean_doi(h.get("doi")) == doi]
    hit = next((h for h in hits if h.get("pmcid") and h.get("isOpenAccess") == "Y"), None)
    if not hit:
        return None, None
    st, xml = fetch("europepmc", f"https://www.ebi.ac.uk/europepmc/webservices/rest/{hit['pmcid']}/fullTextXML",
                    accept="application/xml")
    if st != 200:
        return hit["pmcid"], None
    keep = re.findall(r"(?s)<abstract\b[^>]*>.*?</abstract>|<body\b[^>]*>.*?</body>", xml)
    text = html.unescape(re.sub(r"<[^>]+>", " ", " ".join(keep)))
    return hit["pmcid"], re.sub(r"\s+", " ", text).strip() or None

def passages(claim, text, k=3):
    claim = re.sub(r"\[[^\]]*@[^\]]*\]|\\\w*cite\w*\*?(?:\[[^\]]*\]){0,2}\{[^}]*\}", " ", claim)
    words = {w for w in norm_text(claim) if w not in STOP and len(w) > 2}
    sents = [s for s in re.split(r"(?<=[.!?])\s+", text) if 40 < len(s) < 700]
    ranked = sorted(sents, key=lambda s: -len(words & set(norm_text(s))))
    return [s for s in ranked[:k] if words & set(norm_text(s))]

def claim_check(cites, refs, lookups, max_claims=10):
    checked, skipped = [], {}
    def skip(why):
        skipped[why] = skipped.get(why, 0) + 1
    cache = {}
    for c in cites:
        ref, lk = refs.get(c["key"]), lookups.get(c["key"]) or {}
        doi = clean_doi((ref or {}).get("doi"))
        if not ref:                                           skip("not in the reference list"); continue
        if lk.get("status") != "verified":                    skip(f"status {lk.get('status')}"); continue
        if not doi:                                           skip("reference gives no DOI"); continue
        if (lk.get("matched") or {}).get("doi") != doi:       skip("matched DOI differs from the cited DOI"); continue
        if len(checked) >= max_claims:                        skip("over max_claims"); continue
        if doi not in cache:
            try:
                cache[doi] = europepmc_fulltext(doi)
            except ProviderError as e:
                cache[doi] = (None, None); skip(f"europepmc failed: {e}"); continue
        pmcid, text = cache[doi]
        if not text:                                          skip("no open-access full text in Europe PMC"); continue
        checked.append({**c, "doi": doi, "pmcid": pmcid, "passages": passages(c["sentence"], text), "verdict": None})
    return checked, skipped

RANK = {"critical": 0, "major": 1, "minor": 2, "info": 3}

def build_report(name, refs, issues, lookups, claims=None, skipped=None, outdir="."):
    rows = list(issues)
    for k, r in lookups.items():
        rows += [{"severity": s, "ref": k, "issue": p, "evidence": ""} for s, p in r["problems"]]
    rows.sort(key=lambda x: (RANK[x["severity"]], x["ref"]))
    states = {}
    for r in lookups.values():
        states[r["status"]] = states.get(r["status"], 0) + 1
    lines = [f"# Citation check: {name}", "",
             f"{len(refs)} references: " + ", ".join(f"{n} {s}" for s, n in sorted(states.items())) + ".",
             "Findings: " + ", ".join(f"{sum(1 for x in rows if x['severity'] == s)} {s}" for s in RANK) + ".", ""]
    for x in rows:
        lines.append(f"- **{x['severity']}** `{x['ref']}`: {x['issue']}")
        if x["evidence"]:
            lines.append(f"  > {x['evidence'][:300]}")
    lines.append("")
    if claims is None:
        lines.append("Claim support was **not** checked (step 3 not run).")
    else:
        eligible = len(claims) + sum((skipped or {}).values())
        lines += [f"## Claim support: {len(claims)} of {eligible} citation instances checked", ""]
        lines += [f"- skipped {n}: {why}" for why, n in sorted((skipped or {}).items())] + [""]
        for c in claims:
            lines.append(f"### `{c['key']}` ({c['pmcid']}): {c['verdict'] or 'verdict not yet given'}")
            lines.append(f"Manuscript: {c['sentence']}")
            lines += [f"> {p[:400]}" for p in c["passages"]] + [""]
    md = os.path.join(outdir, f"{name}_citation_check.md")
    with open(md, "w") as f:
        f.write("\n".join(lines) + "\n")
    with open(os.path.join(outdir, f"{name}_citation_check.csv"), "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["ref", "status", "confirmed_by", "matched_title", "matched_doi", "problems"])
        for k in refs:
            r = lookups.get(k) or {"status": "not_looked_up", "matched": None, "confirmed_by": [], "problems": []}
            m = r["matched"] or {}
            w.writerow([k, r["status"], "; ".join(r["confirmed_by"]), m.get("title", ""), m.get("doi", ""),
                        "; ".join(f"{s}: {p}" for s, p in r["problems"])])
    return md, rows
```

For each checked instance, the agent sets `verdict` and quotes the passage it rests on, then
rebuilds the report:

| verdict | when |
|---|---|
| supported | the passage states the claim, at the scope the manuscript uses |
| partly supported | right direction, but the manuscript overstates: broader population, stronger causal language, a different number |
| not supported | nothing in the paper's full text bears on it, not just the top passages |
| contradicted | the paper says the opposite |

Look in particular for a different species or population than the claim names, a
correlational result cited as causal, a number that does not match, and a citation to the
wrong one of several similar papers by the same authors. Re-read the passage yourself for
every `not supported` and `contradicted` before it goes in the report. Those are the
findings a reader acts on.

## Severity

| severity | examples |
|---|---|
| critical | `not_found` everywhere asked (possibly fabricated); retracted work cited as evidence; source contradicts the claim |
| major | DOI unregistered or pointing at another work; year off by 2+ with no provider supporting it; wrong first author or a cited author not on the record; key missing from the reference list; expression of concern; claim not supported |
| minor | year off by one; uncited entry; duplicate key; `probable_match`; `unverifiable`; retraction status unchecked by a failed provider; claim partly supported |
| info | DOI available but not given; correction published; online and print years differ; non-numeric year |

## What to hand back

Lead with counts: references by status, then findings by severity. Give each critical and
major finding in a line or two: what, where, and the fix. Then the limits: which references
were `unverifiable` and which provider failed, whether step 3 ran and its coverage
(checked out of eligible), and which papers had no open text. Give the paths to the `.md` and
`.csv` files.

Offer the obvious follow-ups: correcting the `.bib`, rerunning step 2 for keys the reader
has fixed or that were `unverifiable`, or running step 3 on papers the reader can supply as
PDFs.

## Limits

- Coverage is Crossref, OpenAlex, DataCite and Europe PMC. Books, chapters, theses, reports
  and much non-English work are thin there; a `not_found` must be escalated by hand.
- Title matching is string similarity on normalised words. A translated or heavily
  abbreviated title can fall below 0.9; that is what `probable_match` and the escalation
  steps are for.
- Author order is checked for the first author only.
- Step 3 sees only open-access papers in Europe PMC, and ranks passages by shared words. A
  claim paraphrased with none of the source's vocabulary can rank its best passage low.
- Word and PDF manuscripts are handled by conversion, not parsed directly.

## Try it

A self-contained check that the skill still catches what it exists to catch. It runs from a
fresh shell in a fresh directory. It builds `citecheck.py` from this page's `# file:
citecheck.py` blocks, writes a fixture, and runs the checks in a fresh interpreter. Set
`SKILL_MD` to this file's path. No account or key is needed. Crossref, OpenAlex and DataCite
metadata is CC0.

The manuscript is a fixture with **planted errors**, because an unpublished manuscript is the
real input and a fixture is the only way to know the answer in advance:

| key | what is wrong | expected finding |
|---|---|---|
| `henderson2021` | invented paper in a real journal, no DOI | critical, not found, with the providers named |
| `altschul1990` | real BLAST paper, but its DOI is the HISAT paper's | major, DOI resolves to a different work; real DOI recovered |
| `ioannidis2005` | real paper, cited as 2007 | major, year |
| `wakefield1998` | real paper, retracted 2010 | critical, retracted per Crossref and OpenAlex |
| `fakedoi2020` | real-looking DOI that no agency registered, invented title | major, unregistered (Handle API code 100); critical, not found |
| `eqtl2026` | correct Zenodo/DataCite DOI | verified by DataCite after the Handle check |
| `vaswani2017` | correct, no DOI, arXiv | verified by OpenAlex title search |
| `love2014` | real DESeq2 paper, never cited | minor, never cited |
| `smith2020` | cited, no entry in the `.bib` | major, not in the reference list |
| `benjamini1995` | correct (control) | no finding of any severity |

**Run.**

```bash
SKILL_MD="${SKILL_MD:-$HOME/.claude/skills/citation-checker/SKILL.md}"
WORK=$(mktemp -d) && cd "$WORK"
python3 - "$SKILL_MD" <<'EOF'
import re, sys
blocks = re.findall(r"`{3}python\n(# file: citecheck\.py.*?)`{3}", open(sys.argv[1]).read(), re.S)
assert len(blocks) == 5, f"expected 5 citecheck.py parts, found {len(blocks)}"
open("citecheck.py", "w").write("\n".join(blocks))
EOF
cat > refs.bib <<'EOF'
@article{benjamini1995, author = {Benjamini, Yoav and Hochberg, Yosef}, year = {1995},
  title = {Controlling the False Discovery Rate: A Practical and Powerful Approach to Multiple Testing},
  journal = {Journal of the Royal Statistical Society: Series B (Methodological)}, doi = {10.1111/j.2517-6161.1995.tb02031.x}}
@article{ioannidis2005, author = {Ioannidis, John P. A.}, year = {2007},
  title = {Why Most Published Research Findings Are False}, journal = {PLoS Medicine},
  doi = {https://doi.org/10.1371/journal.pmed.0020124}}
@article{altschul1990, author = {Altschul, Stephen F. and Gish, Warren and Miller, Webb and Myers, Eugene W. and Lipman, David J.},
  year = {1990}, title = {Basic local alignment search tool}, journal = {Journal of Molecular Biology}, doi = {10.1038/nmeth.3317}}
@article{wakefield1998, author = {Wakefield, A. J. and others}, year = {1998},
  title = {Ileal-lymphoid-nodular hyperplasia, non-specific colitis, and pervasive developmental disorder in children},
  journal = {The Lancet}, doi = {10.1016/S0140-6736(97)11096-0}}
@article{henderson2021, author = {Henderson, Kathryn L. and Osei, Daniel}, year = {2021},
  title = {Mitochondrial lactate shuttling predicts chemotherapy response in triple-negative breast cancer},
  journal = {Cell Metabolism}, volume = {33}, pages = {1123--1135}}
@article(fakedoi2020, author = {Okafor, Ngozi}, year = {2020}, journal = {Cell Reports},
  title = {Serine synthesis buffers redox stress in hypoxic hepatocytes}, doi = {10.9999/cellrep.2020.04.017})
@misc{eqtl2026, author = {Alasoo, Kaur}, date = {2026},
  title = {eQTL Catalogue release 8 fine mapped credible sets (merged by quantification method)}, doi = {10.5281/zenodo.24940333}}
@inproceedings{vaswani2017, author = {Vaswani, Ashish and Shazeer, Noam and Parmar, Niki and others}, year = {2017},
  title = {Attention Is All You Need}, booktitle = {Advances in Neural Information Processing Systems}}
@article{love2014, author = {Love, Michael I. and Huber, Wolfgang and Anders, Simon}, year = {2014},
  title = {Moderated estimation of fold change and dispersion for {RNA-seq} data with {DESeq2}},
  journal = {Genome Biology}, doi = {10.1186/s13059-014-0550-8}}
EOF
cat > paper.tex <<'EOF'
Most published findings may be false~\citep[see][p.~2]{ioannidis2005}. We controlled the false
discovery rate across all tests \citep{benjamini1995}. Sequences were aligned with BLAST \cite{altschul1990}.
Lactate shuttling predicts response to chemotherapy \parencite{henderson2021,fakedoi2020}. % \cite{commented}
An early report linked vaccination to developmental disorder \citet{wakefield1998, smith2020}.
Credible sets came from the eQTL Catalogue \cite{eqtl2026} and the model was a transformer \cite{vaswani2017}.
EOF
python3 - <<'EOF'
from citecheck import *
refs, dups = parse_bib(open("refs.bib").read())
cites = find_citations(open("paper.tex").read())
issues = consistency(refs, dups, cites)
lk = lookup_all(refs)
md, rows = build_report("paper", refs, issues, lk)
print(open(md).read())
for k, r in lk.items():
    print(f"{k:14s} {r['status']:18s} {r['confirmed_by']} errors={r['evidence']['errors']}")

def has(key, sev, words):
    return any(r["ref"] == key and r["severity"] == sev and words in r["issue"] for r in rows)
assert not any(r["evidence"]["errors"] for r in lk.values()), "a provider failed; rerun before reading the result"
assert len(refs) == 9 and "commented" not in {c["key"] for c in cites}
assert has("smith2020", "major", "not in the reference list")
assert has("love2014", "minor", "never cited")
assert lk["henderson2021"]["status"] == "not_found"
assert has("henderson2021", "critical", "not found in crossref, openalex")
assert has("altschul1990", "major", "different work")
assert lk["altschul1990"]["matched"]["doi"] == "10.1016/s0022-2836(05)80360-2"
assert has("ioannidis2005", "major", "cited as 2007")
assert any(s == "crossref (DOI)" for s in lk["ioannidis2005"]["confirmed_by"])  # doi.org prefix stripped
assert has("wakefield1998", "critical", "RETRACTED (per crossref, openalex)")
assert has("fakedoi2020", "major", "not registered with any agency")
assert "handle" in lk["fakedoi2020"]["evidence"]["queried"]
assert lk["eqtl2026"]["status"] == "verified" and lk["eqtl2026"]["confirmed_by"][0] == "datacite (DOI)"
assert lk["vaswani2017"]["status"] == "verified" and "openalex (title search)" in lk["vaswani2017"]["confirmed_by"]
assert lk["benjamini1995"]["status"] == "verified" and not lk["benjamini1995"]["problems"]
assert not [r for r in rows if r["ref"] == "benjamini1995"]
print("planted errors caught at their severities; control clean")

claim = [{"key": "ioannidis2005", "sentence": "Research findings are less likely to be true when "
          "the studies are small and the effect sizes are small \\citep{ioannidis2005}."}]
refs["ioannidis2005"]["year"] = 2005                      # make it a clean, verified reference
lk2 = {"ioannidis2005": lookup("ioannidis2005", refs["ioannidis2005"])}
checked, skipped = claim_check(claim, refs, lk2, max_claims=1)
assert checked, f"claim step skipped {skipped}; a Europe PMC failure means rerun, not a result"
print(checked[0]["pmcid"]); [print("  >", p[:200]) for p in checked[0]["passages"]]
assert checked[0]["pmcid"] == "PMC1182327" and not skipped
assert any("smaller" in p.lower() or "small" in p.lower().split() for p in checked[0]["passages"])
assert any("effect size" in p.lower() for p in checked[0]["passages"])
md, _ = build_report("claims", refs, [], lk2, claims=checked, skipped=skipped)
assert "1 of 1 citation instances checked" in open(md).read()
print("claim step: right paper, relevant passage quoted, coverage reported")
EOF
```

**Expect.**

- *Invariants* (a failure means the skill is wrong): every assertion. Each planted error is
  caught at its stated severity, and the control draws no finding. The invented reference is
  `not_found` with the providers asked named, and its status is never `unverifiable` on a
  clean run. The `https://doi.org/` prefix is stripped before lookup. The DataCite DOI passes
  through the Handle check. The arXiv paper is found by OpenAlex title search. The commented
  `\cite` is ignored. For the claim check, the right paper's text comes back and a quoted
  passage contains the claim's key terms.
- **The first assertion fails on purpose if any provider errored.** A run during an outage
  must not be read as a result; rerun it.
- *Observed 2026-12-13* (drift to investigate, not a bug): 9 references, with 5 `verified`,
  2 `metadata_mismatch` (`altschul1990`, `ioannidis2005`) and 2 `not_found` (`henderson2021`,
  `fakedoi2020`). Findings: 3 critical, 5 major, 1 minor, 3 info. The info findings are
  corrections Crossref records against `ioannidis2005` and `wakefield1998`, and the arXiv DOI
  OpenAlex holds for `vaswani2017`. The claim check's top passage is the paper's summary
  sentence on smaller studies and smaller effect sizes.

**Stubbed failures.** The error-to-verdict mapping, run with no network. Every failure mode
must give `unverifiable`, never `not_found`. A retraction one provider reports survives
another provider's failure, and `Retry-After` is honoured.

```bash
cd "$WORK" && python3 - <<'EOF'
import io, json, socket, urllib.error, citecheck as cc
waits = []; cc.sleep = waits.append; cc.PACE = {}
def plan(*responses):                               # each: int status, "timeout", or (200, body)
    it = iter(responses)
    def fake(req, timeout=60):
        r = next(it)
        if r == "timeout": raise socket.timeout("timed out")
        if isinstance(r, int):
            hdrs = {"Retry-After": "120"} if r == 429 else {}
            raise urllib.error.HTTPError(req.full_url, r, "x", hdrs, io.BytesIO(b""))
        class R(io.BytesIO): status = 200
        return R(r[1].encode())
    cc.urllib.request.urlopen = fake
ref = {"title": "Serine synthesis buffers redox stress", "authors": ["Okafor"], "year": 2020,
       "journal": "Cell Reports", "doi": "", "et_al": False}
empty_oa = (200, json.dumps({"results": []}))
for name, crossref in [("404 on search", [404]), ("429 x4", [429] * 4), ("503 x4", [503] * 4),
                       ("timeout x4", ["timeout"] * 4), ("error envelope", [(200, '{"status":"error"}')]),
                       ("empty body", [(200, "")])]:
    plan(*crossref, empty_oa)
    r = cc.lookup("x", ref)
    assert r["status"] == "unverifiable", (name, r["status"], r["problems"])
    assert not any(s == "critical" for s, _ in r["problems"]), name
    print(f"{name:15s} -> {r['status']}")
assert 120.0 in waits, "Retry-After was not honoured"
# Crossref holds the DOI and says retracted; OpenAlex is rate-limited throughout.
work = {"title": ["Serine synthesis buffers redox stress"], "author": [{"family": "Okafor"}],
        "issued": {"date-parts": [[2020]]}, "DOI": "10.1/x", "updated-by": [{"type": "retraction"}]}
plan((200, json.dumps({"message": work})), 429, 429, 429, 429)
r = cc.lookup("x", dict(ref, doi="10.1/x"))
probs = " | ".join(p for _, p in r["problems"])
assert "RETRACTED (per crossref)" in probs and "retraction status unchecked by openalex" in probs, probs
print("retraction kept despite OpenAlex 429; unchecked provider named")
print("stub tests passed")
EOF
```

## Sources

- Stephen D. Turner, "Agent Skill: Citation Checker", *Paired Ends*, 2026-12-06,
  https://blog.stephenturner.us/p/citation-checker-skill. The three-layer design, the
  severity scheme, the escalation order and the confidentiality rules are adapted from it.
- Crossref REST API, https://api.crossref.org: `works/{doi}`, `query.bibliographic`, and
  `updated-by` (Retraction Watch data); polite pool via `mailto`.
- OpenAlex API, https://docs.openalex.org: work search and `is_retracted`.
- DOI Handle API, https://doi.org/api/handles/: `responseCode` 1 (registered) or 100 (not).
- DataCite REST API, https://support.datacite.org/docs/api: metadata for DataCite DOIs.
- Europe PMC REST API, https://europepmc.org/RestfulWebService: open-access full text.
- bibtexparser 1.x, https://github.com/sciunto-org/python-bibtexparser (LGPLv3 or BSD).

Adapted under the MIT licence; the licence text ships beside this file as `LICENSE.txt`.
