---
name: citation-checker
description: Check a manuscript's citations — each in-text citation matches a reference, each reference exists with the right DOI, authors and year (Crossref, OpenAlex, DataCite), retractions flagged. Optional capped step tests claims against open full text.
category: analysis
license: MIT
author: Stephen D. Turner (adapted by Heureka Labs)
attribution: https://github.com/UVADS/skills-agents/tree/main/skills/citation-checker
version: 1.0.1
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
  - `probable_match`: a near title, or a cited DOI no DOI endpoint confirmed; a person
    should look.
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
import csv, difflib, email.utils, html, json, os, re, socket, time, unicodedata
import urllib.error, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

MAILTO = os.environ.get("CROSSREF_MAILTO", "").strip()      # set by the user; never hard-coded
OPENALEX_KEY = os.environ.get("OPENALEX_API_KEY", "").strip()
UA = "citation-checker/2.1 (heurekaskills.com skill; Python urllib)"
PACE = {"crossref": 0.1 if MAILTO else 0.25, "openalex": 0.15, "handle": 0.1,
        "datacite": 0.1, "europepmc": 0.2}                   # seconds between calls, per provider
MAX_WAIT = 300                                               # give up rather than wait longer
_last = {}
sleep = time.sleep                                           # replaced by the stub tests

class ProviderError(Exception):
    """A provider gave no usable answer. Never evidence that a work does not exist."""

def retry_after(value, attempt):
    v = (value or "").strip()
    if v.isdigit():
        return float(v)
    try:                                                     # HTTP-date form
        return max(0.0, email.utils.parsedate_to_datetime(v).timestamp() - time.time())
    except (TypeError, ValueError, IndexError):
        return 2.0 * 2 ** attempt

def fetch(provider, url, accept="application/json", tries=4):
    """GET -> (status, body). Returns 200 with a body, or 404/410 (an answer). Anything else
    (202 and other 2xx, 429/5xx after retries, transport errors, empty body) raises."""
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
                status, body = r.status, r.read().decode("utf-8", "replace")
            if status != 200:
                raise ProviderError(f"{provider}: HTTP {status}")
            if not body.strip():
                raise ProviderError(f"{provider}: empty body")
            return status, body
        except urllib.error.HTTPError as e:
            if e.code in (404, 410):
                return e.code, e.read().decode("utf-8", "replace") if e.fp else ""
            last = f"HTTP {e.code}"
            if e.code in (429, 500, 502, 503, 504) and i < tries - 1:
                wait = retry_after((e.headers or {}).get("Retry-After"), i)
                if wait > MAX_WAIT:
                    raise ProviderError(f"{provider}: HTTP {e.code}, asked to wait {wait:.0f}s")
                sleep(wait)
                continue
            raise ProviderError(f"{provider}: {last}")
        except (urllib.error.URLError, TimeoutError, socket.timeout, ConnectionError) as e:
            last = f"{type(e).__name__}: {e}"
            if i < tries - 1:
                sleep(2.0 * 2 ** i)
                continue
    raise ProviderError(f"{provider}: {last} after {tries} attempts")

def parse_json(provider, status, body):
    try:
        return json.loads(body)
    except ValueError:
        raise ProviderError(f"{provider}: HTTP {status} body is not JSON")

def get_json(provider, url, json_404=False):
    """-> (status, parsed JSON). A 404/410 body is parsed only when json_404 (the Handle API
    answers 'not found' in JSON); otherwise it is just 'no such record'."""
    status, body = fetch(provider, url)
    if status in (404, 410) and not json_404:
        return status, None
    return status, parse_json(provider, status, body)

def with_params(base, params):
    return base + ("?" + urllib.parse.urlencode(params) if params else "")

def crossref_url(path, **params):
    if MAILTO:
        params["mailto"] = MAILTO
    return with_params("https://api.crossref.org/" + path, params)

def openalex_url(path, **params):
    if OPENALEX_KEY:
        params["api_key"] = OPENALEX_KEY
    return with_params("https://api.openalex.org/" + path, params)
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
first; a `%` in Markdown is left alone. Call `find_citations(text, latex=True)` for `.tex` files only. In Markdown and Quarto a `%`
is text, even when the file also holds raw LaTeX. Pandoc keys follow the Pandoc rules: letters
in any script, digits and `_`, internal punctuation, and braced `@{key}`. The natbib and
biblatex families are covered, including `\citeauthor`, `\citealp`, `\citet*` and the
multi-cite `\parencites[..][..]{a}{b}`. For a
Word or PDF manuscript, export the reference list to `.bib` from the reference manager, or
convert the document to Markdown first (pandoc reads `.docx`).

```python
# file: citecheck.py — part 2: parsing and consistency
import bibtexparser
from bibtexparser.bparser import BibTexParser
from bibtexparser.customization import convert_to_unicode

PARTICLES = {"de", "la", "le", "du", "des", "del", "della", "der", "den", "van", "von", "da", "dos", "di", "zu", "ter", "ten"}
SUFFIXES = {"jr", "sr", "ii", "iii", "iv"}

def norm_text(s):
    """Unicode-aware: case-folded words in any script, accents dropped, punctuation removed."""
    s = unicodedata.normalize("NFKD", html.unescape(s or ""))
    s = "".join(c for c in s if not unicodedata.combining(c)).casefold()
    s = re.sub(r"^\s*retracted\s*:?\s*", "", s)               # OpenAlex prefixes "RETRACTED:"
    return re.findall(r"\w+", s)

def name_words(name):
    """Normalised words of a name with particles and generational suffixes removed."""
    return [w for w in norm_text(name) if w not in PARTICLES and w not in SUFFIXES]

def split_authors(field):
    """BibTeX author field -> surnames as written ('de la Cruz', 'García Márquez')."""
    out = []
    for a in re.split(r"\s+and\s+", (field or "").strip()):
        a = a.strip().strip("{}")
        if not a or a.lower() == "others":
            continue
        if "," in a:
            out.append(a.split(",")[0].strip())               # 'Last, Jr., First' keeps 'Last'
        else:
            parts = [p for p in a.split() if p.strip(".,").lower() not in SUFFIXES]
            i = next((k for k, p in enumerate(parts[:-1]) if p.lower() in PARTICLES), len(parts) - 1)
            out.append(" ".join(parts[i:]))
    return out

def parse_bib(text):
    p = BibTexParser(common_strings=True)
    p.customization = convert_to_unicode
    p.ignore_nonstandard_types = False
    refs, seen, dups = {}, set(), []
    for e in bibtexparser.loads(text, p).entries:
        key = e["ID"]
        if key in seen:
            dups.append(key)
        seen.add(key)
        raw_year = (e.get("year") or e.get("date") or "").strip()
        m = re.match(r"(\d{4})", raw_year)
        refs[key] = {"title": e.get("title", ""), "authors": split_authors(e.get("author", "")),
                     "year": int(m.group(1)) if m else None, "raw_year": raw_year,
                     "journal": e.get("journal") or e.get("journaltitle") or e.get("booktitle", ""),
                     "doi": e.get("doi", "")}
    return refs, dups

# natbib and biblatex families: \cite, \citep, \citet*, \citeauthor, \citealp, \citeyear,
# \parencite, \textcite, \autocite, \footcite, \smartcite, \supercite, and multicite forms
# such as \parencites[see][]{a}{b}. Optional [..] or (..) arguments may precede each {keys}.
CITE_TEX = re.compile(r"\\(?:[Cc]ite[a-zA-Z]*|[Pp]arencites?|[Tt]extcites?|[Aa]utocites?|[Ff]ootcites?"
                      r"|[Ss]martcites?|[Ss]upercites?)\*?((?:\s*(?:\[[^\]]*\]|\([^)]*\)))*\s*\{[^}]*\}"
                      r"(?:(?:\s*(?:\[[^\]]*\]|\([^)]*\)))*\s*\{[^}]*\})*)")
# Pandoc: @key (letters in any script, digits, _; internal :.#$%&-+?<>~/ followed by a word
# character) or a braced @{key with any characters}.
CITE_MD = re.compile(r"(?<![\w@.])-?@(?:\{([^{}]+)\}|(\w(?:\w|[:.#$%&+?<>~/-](?=\w))*))")

def tex_keys(arg):
    return [k.strip() for g in re.findall(r"\{([^}]*)\}", re.sub(r"\[[^\]]*\]|\([^)]*\)", "", arg))
            for k in g.split(",") if k.strip() and k.strip() != "*"]

def find_citations(text, latex=False):
    """-> [{key, sentence}] in document order, one row per key per citation. Pass latex=True
    for .tex input only: then % starts a comment. In Markdown and Quarto, % is text, even
    when the file also holds raw LaTeX. Citations are matched on the whole text, so "Fig. S2"
    inside an optional argument cannot split one."""
    if latex:   # a % after an even number of backslashes is a comment (\\% is a line break, then a comment)
        text = re.sub(r"(?m)((?:^|[^\\])(?:\\\\)*)%.*$", r"\1", text)
    else:
        text = re.sub(r"(?s)\A---\n.*?\n---\n", "", text)        # YAML front matter
    text = re.sub(r"\s+", " ", text)
    masked = CITE_TEX.sub(lambda m: "x" * len(m.group(0)), text)
    bounds = [0] + [m.end() for m in re.finditer(r"(?<=[.!?])\s+(?=[A-Z\\])", masked)] + [len(text)]
    def sentence(pos):
        k = max(i for i, b in enumerate(bounds) if b <= pos)
        return text[bounds[k]:bounds[min(k + 1, len(bounds) - 1)]].strip()
    hits = [(m.start(), k) for m in CITE_TEX.finditer(text) for k in tex_keys(m.group(1))]
    hits += [(m.start(), m.group(1) or m.group(2))
             for m in CITE_MD.finditer(CITE_TEX.sub(lambda m: " " * len(m.group(0)), text))]
    return [{"key": k, "sentence": sentence(pos)} for pos, k in sorted(hits, key=lambda h: h[0])]

def finding(severity, code, msg, ref=""):
    return {"severity": severity, "code": code, "issue": msg, "ref": ref}

def consistency(refs, dups, cites):
    cited = {c["key"] for c in cites}
    rows = [dict(finding("major", "missing_entry", "cited in the text but not in the reference list", k),
                 evidence=next(c["sentence"] for c in cites if c["key"] == k)) for k in sorted(cited - set(refs))]
    rows += [finding("minor", "uncited", "in the reference list but never cited", k) for k in sorted(set(refs) - cited)]
    rows += [finding("minor", "duplicate_key", "key defined more than once in the .bib", k) for k in sorted(set(dups))]
    rows += [finding("info", "year_text", f"year is not a number ('{r['raw_year']}'), so it is not checked", k)
             for k, r in refs.items() if r["raw_year"] and r["year"] is None]
    return rows
```

`CITE_MD` refuses an `@` preceded by a word character, so e-mail addresses in an author block
are not read as citations. With pandoc-crossref, `@fig:x` and `@tbl:x` are cross-references;
drop keys with those prefixes.

## Step 2: check that each reference exists and matches

### Part 3: provider records

One function per provider turns a response into normalised records or raises
`ProviderError`. These all raise:
- any status but 200 (a 202 included);
- an error envelope, even one with an empty item list;
- a record missing its title or identifier, or an item that is `{}`;
- a mistyped field;
- an HTML or other non-JSON body.

Only a well-formed empty result counts toward `not_found`. On the Crossref DOI route, a clean
miss must carry Crossref's own plain-text `Resource not found.` body; any other 404 is a
failure. A DOI that the Handle API reports as registered exists, so a reference citing it is
never "possibly fabricated". Each provider that failed adds an info `provider_unavailable`
finding to the report. OpenAlex's `is_retracted` must be
a real boolean. A missing value means "unknown", never `False`. Each call is wrapped
separately, so one provider's malformed answer is recorded against that provider alone, and
evidence already gathered from the others is kept.

```python
# file: citecheck.py — part 3: provider records, validated at the boundary
def clean_doi(d):
    d = re.sub(r"^\s*(https?://)?(dx\.)?doi\.org/", "", d or "", flags=re.I)
    return re.sub(r"^doi:\s*", "", d.strip(), flags=re.I).strip().lower()

def q(doi):
    return urllib.parse.quote(doi, safe="/()")

def strict(provider, build, raw):
    """Run a record builder; any missing or mistyped field becomes a ProviderError."""
    try:
        return build(raw)
    except ProviderError:
        raise
    except (KeyError, TypeError, ValueError, AttributeError, IndexError) as e:
        raise ProviderError(f"{provider}: malformed record ({type(e).__name__}: {e})")

def need(cond, what):
    if not cond:
        raise ValueError(what)

def crossref_record(m, via):
    need(isinstance(m, dict) and isinstance(m["DOI"], str) and m["DOI"], "DOI")
    need(isinstance(m["title"], list) and m["title"] and isinstance(m["title"][0], str) and m["title"][0].strip(), "title")
    years = {int(((m.get(k) or {}).get("date-parts") or [[None]])[0][0])
             for k in ("published-print", "published-online", "issued")
             if (((m.get(k) or {}).get("date-parts") or [[None]])[0] or [None])[0]}
    ups = m.get("updated-by", [])                       # Crossref omits the key when there are none
    need(isinstance(ups, list), "updated-by")
    subs = [x for x in m.get("subtitle") or [] if isinstance(x, str) and x.strip()]
    titles = [t for t in m["title"] if isinstance(t, str) and t.strip()]
    titles += [f"{titles[0]}: {s}" for s in subs]
    titles += [t for k in ("original-title", "translated-title") for t in m.get(k) or [] if isinstance(t, str) and t.strip()]
    return {"source": "crossref", "via": via, "title": m["title"][0], "titles": titles,
            "doi": clean_doi(m["DOI"]), "years": years,
            "authors": [(a.get("family") or a.get("name", ""), True) for a in m.get("author") or []],
            "updates": sorted({u["type"] for u in ups}), "retracted": "retraction" in {u["type"] for u in ups}}

def openalex_record(w, via):
    need(isinstance(w, dict) and isinstance(w["id"], str), "id")
    need(isinstance(w["title"], str) and w["title"].strip(), "title")
    flag = w.get("is_retracted")                        # missing -> unknown, never False
    need(flag is None or isinstance(flag, bool), "is_retracted")
    py = w.get("publication_year")
    need(py is None or isinstance(py, int), "publication_year")
    return {"source": "openalex", "via": via, "title": w["title"], "titles": [w["title"]], "doi": clean_doi(w.get("doi")),
            "years": {py} if py else set(), "updates": None, "retracted": flag,
            "authors": [((a.get("author") or {})["display_name"], False) for a in w.get("authorships") or []]}

def datacite_record(d, via):
    a = d["data"]["attributes"]
    need(isinstance(a["doi"], str) and a["doi"], "doi")
    need(a["titles"] and isinstance(a["titles"][0]["title"], str) and a["titles"][0]["title"].strip(), "title")
    py = a.get("publicationYear")
    return {"source": "datacite", "via": via, "title": a["titles"][0]["title"], "doi": clean_doi(a["doi"]),
            "titles": [t["title"] for t in a["titles"] if isinstance(t.get("title"), str) and t["title"].strip()],
            "years": {int(py)} if py else set(), "updates": None, "retracted": None,
            "authors": [(c.get("familyName") or c["name"], bool(c.get("familyName"))) for c in a.get("creators") or []]}

def crossref_by_doi(doi):
    st, body = fetch("crossref", crossref_url("works/" + q(doi)))
    if st in (404, 410):                                # a clean miss has Crossref's own plain-text body
        if body.strip() == "Resource not found.":
            return None
        raise ProviderError(f"crossref: HTTP {st} without Crossref's not-found body")
    j = parse_json("crossref", st, body)
    return strict("crossref", lambda j: (need(j["status"] == "ok", "status"), crossref_record(j["message"], "doi"))[1], j)

def openalex_by_doi(doi):
    st, j = get_json("openalex", openalex_url("works/doi:" + q(doi)))
    return None if st == 404 else strict("openalex", lambda w: openalex_record(w, "doi"), j)

def datacite_by_doi(doi):
    st, j = get_json("datacite", "https://api.datacite.org/dois/" + urllib.parse.quote(doi, safe=""))
    return None if st == 404 else strict("datacite", lambda d: datacite_record(d, "doi"), j)

def handle_registered(doi):
    """True for responseCode 1, False for 100. Anything else, or a non-JSON body, raises."""
    st, j = get_json("handle", "https://doi.org/api/handles/" + q(doi), json_404=True)
    code = j.get("responseCode") if isinstance(j, dict) else None
    if code == 1 and st == 200:
        return True
    if code == 100:
        return False
    raise ProviderError(f"handle: HTTP {st}, responseCode {code!r}")

def crossref_search(ref):
    text = " ".join(x for x in (" ".join(ref["authors"][:1]), str(ref["year"] or ""), ref["title"], ref["journal"]) if x)
    st, j = get_json("crossref", crossref_url("works", rows=5, **{"query.bibliographic": text}))
    def build(j):
        need(st == 200 and j["status"] == "ok" and isinstance(j["message"]["items"], list), "envelope")
        return [crossref_record(m, "search") for m in j["message"]["items"]]
    return strict("crossref", build, j)

def openalex_search(ref):
    st, j = get_json("openalex", openalex_url("works", search=ref["title"], per_page=5))
    def build(j):
        need(st == 200 and isinstance(j["results"], list) and "error" not in j, "envelope")
        return [openalex_record(w, "search") for w in j["results"]]
    return strict("openalex", build, j)
```

### Part 4: judging a reference

The title is judged first. Each candidate title falls into one class:
- **exact**: the same normalised words.
- **near**: similarity ≥ 0.9, with no words only added or dropped.
- **main**: the same main title, but words only added or dropped (a subtitle left off, or a
  trailing " 2"). This is at most `probable_match`, with a `subtitle` finding.
- **diffsub**: the same main title with two different subtitles, as with companion papers.
  This counts as a different work.

Every title a Crossref record carries is tried, including `subtitle`, `original-title` and
`translated-title`. Candidates are ranked by class, then by how well authors and year agree.
When a DOI endpoint returns the exact cited DOI and the authors and year agree, but the title
matches in no class, the checker cannot tell a translated title from another paper by the
same group in the same year. That is common, and the second case is a wrong DOI. The result is
a minor `title_language` finding that caps the status at `probable_match`. It is never
`verified`, never a different work, and never `not_found`.

The ranked winner is the record reported. Authors and year are then separate findings, so a
missing author field never hides an exact title. Between 0.75 and 0.9 is `probable_match`. A
title that normalises to nothing is never scored as equal to another.

**A cited DOI must be confirmed for `verified`.** A DOI endpoint (Crossref, DataCite after
the Handle check, or OpenAlex) has to return that same DOI with the cited title. A DOI
endpoint that answers with a different DOI is noted (`doi_alias`) and does not count. When
the work is found only by title search, the reference is at best `probable_match`, with a
`doi_unconfirmed` finding. Years are compared only across records for the winning
identifier. A cited year no provider gives is major. If no provider gives any year, the
finding is `year_unchecked`, so a missing date is never silently accepted. A reference that cites a DOI but no
title is verified on the DOI alone.

**Status comes from finding codes, never from text.** Every finding has a `severity` and a
`code`. Any major or critical finding blocks `verified` and gives `metadata_mismatch`, except
`retracted` and `concern`, which describe the work rather than the citation's accuracy. Those
two stay in the report at their own severity.

Retraction status comes from **every** provider that holds the matched DOI: Crossref
`updated-by` (which carries Retraction Watch data) and OpenAlex `is_retracted`. If either
says retracted, it is reported. That includes a record filed under a canonical or alias DOI,
if its title and first author match. A provider that failed is named in a
`retraction_unchecked` finding. When no provider holding the work reports a status, the
finding is `retraction_unknown`.

```python
# file: citecheck.py — part 4: judging a reference
def tkey(t):
    return " ".join(norm_text(t))

def ratio(a, b):
    return difflib.SequenceMatcher(None, a, b).ratio()

CLASS = {"exact": 3, "near": 2, "main": 1, "other": 0, "diffsub": -1}

def title_class(cited, found):
    """'exact' (same normalised words), 'near' (>= 0.9), 'main' (same main title, one side has
    no subtitle: at most probable), 'diffsub' (same main title, two different subtitles: a
    different work, such as a companion paper), or 'other'."""
    x, y = tkey(cited), tkey(found)
    if not x or not y:
        return "other", 0.0                             # never equate two empty titles
    if x == y:
        return "exact", 1.0
    r = ratio(x, y)
    (ma, *sa), (mb, *sb) = (re.split(r"\s*[:—]\s+", t, maxsplit=1) for t in (cited, found))
    same_main = bool(tkey(ma) and tkey(mb)) and ratio(tkey(ma), tkey(mb)) >= 0.9
    if same_main and sa and sb and ratio(tkey(sa[0]), tkey(sb[0])) < 0.9:
        return "diffsub", r                             # e.g. companion papers "...: part A" / "...: part B"
    if set(x.split()) < set(y.split()) or set(y.split()) < set(x.split()):
        return "main", r                                # words only added or dropped ("... 2", a subtitle)
    if r >= 0.9:
        return "near", r
    return ("main" if same_main else "other"), r

def tmatch(ref, rec):
    """Best class of the cited title against every title the record carries (translations too)."""
    return max((title_class(ref["title"], t) for t in rec.get("titles") or [rec["title"]]),
               key=lambda c: (CLASS[c[0]], c[1]))

def author_match(cited, name, is_family):
    ck, words = name_words(cited), name_words(name)
    if not ck or not words:
        return True                                     # nothing comparable; not a finding
    return words == ck if is_family else words[-len(ck):] == ck   # display names: surname at the end

def author_findings(key, ref, rec):
    if not ref["authors"] or not rec["authors"]:
        return []
    out = []
    if not author_match(ref["authors"][0], *rec["authors"][0]):
        out.append(finding("major", "author_first", f"first author is {rec['authors'][0][0]}, cited as {ref['authors'][0]}", key))
    missing = [c for c in ref["authors"][1:] if not any(author_match(c, *a) for a in rec["authors"])]
    if missing:
        out.append(finding("major", "author_missing", f"cited author(s) not on the record: {', '.join(missing)}", key))
    return out

def same_people_and_year(ref, rec):
    return bool(ref["authors"] and rec["authors"] and ref["year"] in rec["years"]) and not author_findings("", ref, rec)

def year_findings(key, ref, group):
    """group: records for one identifier only. A cited year no provider gives is major."""
    years = set().union(*[r["years"] for r in group])
    if ref["year"] is None:
        return []
    if not years:
        return [finding("minor", "year_unchecked", f"no provider gave a year, so {ref['year']} is unchecked", key)]
    if ref["year"] in years:
        near = sorted(y for y in years if 0 < abs(y - ref["year"]) <= 2)
        return [finding("info", "year_versions", f"providers also give {near} (online vs print)", key)] if near else []
    return [finding("major", "year", f"year is {'/'.join(map(str, sorted(years)))}, cited as {ref['year']}", key)]

def rank(ref, recs):
    """Title class first (exact, near, main), then author/year agreement, then similarity."""
    def agree(r):
        a = sum(any(author_match(c, *x) for x in r["authors"]) for c in ref["authors"]) / max(1, len(ref["authors"]))
        return a + (ref["year"] in r["years"])
    def k(r):
        cls, s = tmatch(ref, r)
        return (CLASS[cls], agree(r) if CLASS[cls] > 0 else 0, s)
    return sorted(recs, key=k, reverse=True)

def call(ev, provider, fn, *args):
    ev["queried"].add(provider)
    try:
        return fn(*args)
    except ProviderError as e:
        ev["errors"][provider] = str(e)
        return None

NOT_METADATA = {"retracted", "concern"}                 # about the work, not the citation's accuracy

def lookup(key, ref):
    ev = {"queried": set(), "errors": {}, "handle": None, "missed": set()}
    out = {"ref": key, "status": None, "matched": None, "confirmed_by": [], "problems": [], "evidence": ev}
    add = lambda sev, code, msg: out["problems"].append(finding(sev, code, msg, key))
    doi, titled = clean_doi(ref["doi"]), bool(tkey(ref["title"]))
    confirmed, pool, seen, probable_only = [], [], [], False
    if doi:
        cr = call(ev, "crossref", crossref_by_doi, doi)
        if cr is None and "crossref" not in ev["errors"]:
            ev["missed"].add("crossref")
        dc = None
        if cr is None and "crossref" not in ev["errors"]:
            ev["handle"] = call(ev, "handle", handle_registered, doi)
            if ev["handle"] is False:
                add("major", "doi_unregistered", f"DOI {doi} is not registered with any agency (Handle API code 100)")
            elif ev["handle"]:
                dc = call(ev, "datacite", datacite_by_doi, doi)
        oa = call(ev, "openalex", openalex_by_doi, doi)
        if oa is None and "openalex" not in ev["errors"]:
            ev["missed"].add("openalex")
        got = [x for x in (cr, dc, oa) if x]
        seen += got
        for r in (x for x in got if x["doi"] != doi):
            add("minor", "doi_alias", f"{r['source']} returned DOI {r['doi']} for {doi}")
        same = [x for x in got if x["doi"] == doi]
        confirmed = [r for r in same if not titled or CLASS[tmatch(ref, r)[0]] >= 2]
        if same and not confirmed:
            lang = [r for r in same if tmatch(ref, r)[0] == "other" and same_people_and_year(ref, r)]
            main = [r for r in same if tmatch(ref, r)[0] == "main"]
            if main:
                confirmed, probable_only = main, True
                add("minor", "subtitle", f"title matches \"{main[0]['title']}\" only without a subtitle; confirm by hand")
            elif lang:
                confirmed, probable_only = lang, True
                add("minor", "title_language", "title differs: possibly a translation or a different paper by the "
                    f"same authors; check by hand (record title: \"{lang[0]['title']}\")")
            else:
                add("major", "doi_other_work", f"DOI {doi} resolves to a different work: \"{same[0]['title']}\"")
        pool = confirmed
    if not confirmed and titled:
        pool = []
        for p, fn in (("crossref", crossref_search), ("openalex", openalex_search)):
            found = call(ev, p, fn, ref)
            if found is not None:
                pool += found
                ev["missed"].add(p)
        seen += pool
    ranked = rank(ref, pool)
    top = ranked[0] if ranked else None
    cls, t = (("exact", 1.0) if (top and not titled) else (tmatch(ref, top) if top else ("other", 0.0)))
    if top and (CLASS[cls] >= 1 or top in confirmed):
        probable_only = probable_only or (CLASS[cls] == 1 and top not in confirmed)
        if probable_only and top not in confirmed:
            add("minor", "subtitle", f"title matches \"{top['title']}\" only without a subtitle; confirm by hand")
        group = [r for r in ranked if r is top or (top["doi"] and r["doi"] == top["doi"] and CLASS[tmatch(ref, r)[0]] >= 1)]
        out["matched"] = top
        out["confirmed_by"] = sorted({f"{r['source']} ({r['via']})" for r in group})
        out["problems"] += author_findings(key, ref, top) + year_findings(key, ref, group)
        if doi and not confirmed:
            if top["doi"] and top["doi"] != doi:
                add("major", "doi_wrong", f"the cited work's DOI is {top['doi']}, not {doi}")
            else:
                add("minor", "doi_unconfirmed", f"DOI {doi} was not confirmed by a DOI endpoint; matched by title search only")
        elif not doi and top["doi"]:
            add("info", "doi_missing", f"DOI available but not given: {top['doi']}")
        # Retraction and concern: every record that is the same work (title class >= near, or the
        # confirmed DOI records, and the same first author), whatever DOI it is filed under.
        holders = [r for r in seen + group if (r in confirmed or r in group or CLASS[tmatch(ref, r)[0]] >= 2)
                   and (not ref["authors"] or not r["authors"] or author_match(ref["authors"][0], *r["authors"][0]))]
        for p, fn in (("crossref", crossref_by_doi), ("openalex", openalex_by_doi)):
            if (top["doi"] and top["doi"] != doi and p not in ev["errors"]       # the cited DOI was asked already
                    and not any(r["source"] == p and r["doi"] == top["doi"] for r in holders)):
                r = call(ev, p, fn, top["doi"])
                if r and r["doi"] == top["doi"]:
                    holders.append(r)
        said = sorted({f"{r['source']}" + ("" if r["doi"] in (top["doi"], doi) else f" via {r['doi']}")
                       for r in holders if r["retracted"] is True})
        failed = [p for p in ("crossref", "openalex") if p in ev["errors"]]
        if said:
            add("critical", "retracted", f"the cited work has been RETRACTED (per {', '.join(said)})")
        if failed:
            add("minor", "retraction_unchecked", f"retraction status unchecked by {', '.join(failed)}: provider failed")
        elif not said and not any(r["retracted"] is not None for r in holders):
            add("minor", "retraction_unknown", "retraction status unknown: no provider holding this work reports it")
        ups = set().union(*[set(r["updates"] or []) for r in holders]) if holders else set()
        if "expression_of_concern" in ups:
            add("major", "concern", "an expression of concern has been issued (per crossref)")
        if "correction" in ups:
            add("info", "correction", "a correction has been published (per crossref)")
        blocking = [p for p in out["problems"] if p["severity"] in ("major", "critical") and p["code"] not in NOT_METADATA]
        out["status"] = ("metadata_mismatch" if blocking else
                         "probable_match" if probable_only or (doi and not confirmed) else "verified")
    elif top and t >= 0.75 and cls != "diffsub":
        out.update(status="probable_match", matched=top)
        add("minor", "probable", f"closest record is \"{top['title']}\" ({top['source']}); confirm by hand")
    elif any(p["code"] == "doi_other_work" for p in out["problems"]):
        out["status"] = "metadata_mismatch"                # the DOI is real but names another work
    elif ev["errors"] or ev["handle"]:
        out["status"] = "unverifiable"
        why = "; ".join(ev["errors"].values()) or f"DOI {doi} is registered, but no provider returned its metadata"
        add("minor", "provider_failed", "could not be verified — " + why)
    else:
        out["status"] = "not_found"
        add("critical", "not_found", f"not found in {', '.join(sorted(ev['missed']))} — possibly fabricated; "
            "escalate by hand before treating it as fabricated")
    for p, msg in sorted(ev["errors"].items()):
        add("info", "provider_unavailable", f"{p} was unavailable for this reference: {msg}")
    return out

def lookup_all(refs):
    res = {}
    for k, r in refs.items():
        try:
            res[k] = lookup(k, r)
        except Exception as e:                          # a bug in one reference never stops the batch
            res[k] = {"ref": k, "status": "unverifiable", "matched": None, "confirmed_by": [],
                      "problems": [finding("minor", "checker_error", f"{type(e).__name__}: {e}", k)],
                      "evidence": {"queried": set(), "errors": {"checker": str(e)}, "handle": None, "missed": set()}}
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

Every cited surname is checked against the record's author list, with particles (`de la`,
`van`), generational suffixes (Jr., Sr., II, III) and accents normalised away.
- A compound surname is compared whole. Against a family-name field (Crossref, DataCite) it
  must match exactly. Against a display name (OpenAlex) it must be the name's final words.
- Order is checked only for the first author.
- Author lists truncated with `and others` are compared as far as they go.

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
through Europe PMC, and the Europe PMC hit must carry the same DOI. The full text is parsed
as JATS XML and accepted only if the article's own `article-id` DOI is the cited one, so an
HTML error page or a different paper fails. It keeps the abstract and body, and ranks the paper's sentences by overlap with the content words of the citing
sentence. **It decides nothing.** It hands the agent the citing sentence and the best
passages. The agent reads them, searches the paper further when the top passages miss, and
gives a verdict. Every skipped citation is counted with its reason. Outcomes are cached per DOI,
so a second citation of the same paper reuses the first one's result and reason. A Europe
PMC failure is recorded against those citations without stopping the pass.

```python
# file: citecheck.py — part 5: claim support and report
STOP = set("the a an of and or in on to for with by from is are was were be been that this these those as at it its "
           "we our their which than more most can may not no into using used between".split())
EPMC = "https://www.ebi.ac.uk/europepmc/webservices/rest/"

def europepmc_fulltext(doi):
    """-> (pmcid, text, reason). text is None with a reason when there is nothing to read.
    Raises ProviderError when Europe PMC gives no usable answer."""
    st, j = get_json("europepmc", EPMC + "search?format=json&resultType=lite&query=" + urllib.parse.quote(f'DOI:"{doi}"'))
    hits = strict("europepmc", lambda j: [h for h in j["resultList"]["result"] if clean_doi(h.get("doi")) == doi], j)
    hit = next((h for h in hits if h.get("pmcid") and h.get("isOpenAccess") == "Y"), None)
    if not hit:
        return None, None, "no open-access full text in Europe PMC"
    st, xml = fetch("europepmc", EPMC + hit["pmcid"] + "/fullTextXML", accept="application/xml")
    if st != 200:
        return hit["pmcid"], None, f"full text HTTP {st}"
    try:
        root = ET.fromstring(xml)
    except ET.ParseError:
        raise ProviderError("europepmc: full text is not XML")
    ids = {clean_doi(e.text) for e in root.iter("article-id") if e.get("pub-id-type") == "doi"}
    if root.tag != "article" or doi not in ids:
        raise ProviderError(f"europepmc: {hit['pmcid']} is not a JATS article with DOI {doi}")
    parts = [e for e in root.iter() if e.tag in ("abstract", "body")]
    text = re.sub(r"\s+", " ", " ".join(" ".join(e.itertext()) for e in parts)).strip()
    return hit["pmcid"], text or None, None if text else "article has no abstract or body text"

def key_terms(claim):
    claim = re.sub(r"\[[^\]]*@[^\]]*\]|\\\w*cite\w*\*?(?:\[[^\]]*\]){0,2}\{[^}]*\}", " ", claim)
    return {w for w in norm_text(claim) if w not in STOP and len(w) > 2}

def passages(claim, text, k=3):
    words = key_terms(claim)
    sents = [s for s in re.split(r"(?<=[.!?])\s+", text) if 40 < len(s) < 700]
    ranked = sorted(sents, key=lambda s: -len(words & set(norm_text(s))))
    return [s for s in ranked[:k] if words & set(norm_text(s))]

def claim_check(cites, refs, lookups, max_claims=10):
    checked, skipped, cache = [], {}, {}
    def skip(why):
        skipped[why] = skipped.get(why, 0) + 1
    for c in cites:
        ref, lk = refs.get(c["key"]), lookups.get(c["key"]) or {}
        doi = clean_doi((ref or {}).get("doi"))
        if not ref:                                       skip("not in the reference list"); continue
        if lk.get("status") != "verified":                skip(f"status {lk.get('status')}"); continue
        if not doi:                                       skip("reference gives no DOI"); continue
        if (lk.get("matched") or {}).get("doi") != doi:   skip("matched DOI differs from the cited DOI"); continue
        if len(checked) >= max_claims:                    skip("over max_claims"); continue
        if doi not in cache:
            try:
                cache[doi] = europepmc_fulltext(doi)
            except ProviderError as e:
                cache[doi] = (None, None, f"europepmc failed: {e}")
        pmcid, text, reason = cache[doi]
        if not text:                                      skip(reason); continue
        checked.append({**c, "doi": doi, "pmcid": pmcid, "passages": passages(c["sentence"], text), "verdict": None})
    return checked, skipped

RANK = {"critical": 0, "major": 1, "minor": 2, "info": 3}

def build_report(name, refs, issues, lookups, claims=None, skipped=None, outdir="."):
    rows = list(issues) + [p for r in lookups.values() for p in r["problems"]]
    rows.sort(key=lambda x: (RANK[x["severity"]], x["ref"]))
    states = {}
    for r in lookups.values():
        states[r["status"]] = states.get(r["status"], 0) + 1
    lines = [f"# Citation check: {name}", "",
             f"{len(refs)} references: " + ", ".join(f"{n} {s}" for s, n in sorted(states.items())) + ".",
             "Findings: " + ", ".join(f"{sum(1 for x in rows if x['severity'] == s)} {s}" for s in RANK) + ".", ""]
    for x in rows:
        lines.append(f"- **{x['severity']}** `{x['ref']}`: {x['issue']}")
        if x.get("evidence"):
            lines.append(f"  > {x['evidence'][:300]}")
    lines.append("")
    if claims is None:
        lines.append("Claim support was **not** checked (step 3 not run).")
    else:
        eligible = len(claims) + sum((skipped or {}).values())
        lines += [f"## Claim support: {len(claims)} of {eligible} citation instances checked", ""]
        lines += [f"- skipped {n}: {why}" for why, n in sorted((skipped or {}).items())] + [""]
        for c in claims:
            lines += [f"### `{c['key']}` ({c['pmcid']}): {c['verdict'] or 'verdict not yet given'}",
                      f"Manuscript: {c['sentence']}"] + [f"> {p[:400]}" for p in c["passages"]] + [""]
    md = os.path.join(outdir, f"{name}_citation_check.md")
    with open(md, "w") as f:
        f.write("\n".join(lines) + "\n")
    with open(os.path.join(outdir, f"{name}_citation_check.csv"), "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["ref", "status", "confirmed_by", "matched_title", "matched_doi", "findings"])
        for k in refs:
            r = lookups.get(k) or {"status": "not_looked_up", "matched": None, "confirmed_by": [], "problems": []}
            m = r["matched"] or {}
            w.writerow([k, r["status"], "; ".join(r["confirmed_by"]), m.get("title", ""), m.get("doi", ""),
                        "; ".join(f"{p['severity']} {p['code']}: {p['issue']}" for p in r["problems"])])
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

| severity | codes |
|---|---|
| critical | `not_found` (possibly fabricated, everywhere asked); `retracted`; claim contradicted |
| major | `doi_unregistered`, `doi_other_work`, `doi_wrong`, `year` (no provider gives the cited year), `author_first`, `author_missing`, `missing_entry`, `concern`; claim not supported |
| minor | `doi_unconfirmed`, `doi_alias`, `subtitle`, `title_language`, `year_unchecked`, `probable`, `provider_failed` (status `unverifiable`), `retraction_unchecked`, `retraction_unknown`, `uncited`, `duplicate_key`; claim partly supported |
| info | `provider_unavailable`, `doi_missing`, `correction`, `year_versions` (online and print years differ), `year_text` (non-numeric year) |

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

### Known limits

- **Title language** is not detected. A translated title and a different paper by the same
  authors in the same year look identical to the checker, so both end `probable_match` with a
  `title_language` finding. A person settles which.
- **Subtitles** are split at `:` and `—` only. A subtitle introduced by a full stop or by
  parentheses is compared as part of the title.
- **Author order** is checked for the first author only. Authors cited past an `and others`
  truncation are not checked.
- **Retraction coverage** is Crossref (with Retraction Watch data) and OpenAlex. A
  retraction neither has recorded is not seen.
- **Citation syntax** outside Pandoc, natbib and biblatex is not read: numeric `[1]` styles in
  converted Word files, `\nocite`, and custom citation macros.
- **Step 3** finds open-access papers in Europe PMC only, and its passage ranking is
  word overlap. It can miss a paraphrased claim.

## Try it

A self-contained check that the skill still catches what it exists to catch. It runs from a
fresh shell in a fresh directory. It builds `citecheck.py` from this page's `# file:
citecheck.py` blocks, writes a fixture, and runs the checks in a fresh interpreter. Set
`SKILL_MD` to this file's path; a relative path is resolved before the directory changes. No
account or key is needed. Crossref, OpenAlex and DataCite metadata is CC0.

The manuscript is a fixture with **planted errors**, because an unpublished manuscript is the
real input and a fixture is the only way to know the answer in advance. The expected result
is an exact table, not a loose check:

| key | what is wrong | status | findings (severity, code) |
|---|---|---|---|
| `henderson2021` | invented paper in a real journal, no DOI | `not_found` | critical `not_found` |
| `fakedoi2020` | DOI no agency registered, invented title | `not_found` | major `doi_unregistered`, critical `not_found` |
| `altschul1990` | real BLAST paper with the HISAT paper's DOI | `metadata_mismatch` | major `doi_other_work`, major `doi_wrong` |
| `ioannidis2005` | real paper cited as 2007; DOI written as a `doi.org` URL | `metadata_mismatch` | major `year`, info `correction` |
| `wakefield1998` | real paper, retracted 2010 | `verified` | critical `retracted`, info `correction` |
| `eqtl2026` | correct DataCite (Zenodo) DOI | `verified` | none major or critical; Handle confirmed it |
| `vaswani2017` | correct, no DOI (arXiv) | `verified` | info `doi_missing`; found by OpenAlex title search |
| `love2014` | correct, never cited | `verified` | none (consistency: minor `uncited`) |
| `smith2020` | cited, no entry in the `.bib` | — | consistency: major `missing_entry` |
| `benjamini1995` | correct (control) | `verified` | none at all |

**Run.**

```bash
SKILL_MD="${SKILL_MD:-$HOME/.claude/skills/citation-checker/SKILL.md}"
SKILL_MD="$(cd "$(dirname "$SKILL_MD")" && pwd)/$(basename "$SKILL_MD")"
WORK=$(mktemp -d) && cd "$WORK"
python3 - "$SKILL_MD" <<'EOF'
import re, sys
blocks = re.findall(r"`{3}python\n(# file: citecheck\.py.*?)`{3}", open(sys.argv[1]).read(), re.S)
if not (len(blocks) == 5): raise AssertionError(f"expected 5 citecheck.py parts, found {len(blocks)}")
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
discovery rate across all tests \citep[Fig.~S2]{benjamini1995}. Sequences were aligned with BLAST \cite{altschul1990}.
Lactate shuttling predicts response to chemotherapy \parencite{henderson2021,fakedoi2020}. % \cite{commented}
An early report linked vaccination to developmental disorder \citet{wakefield1998, smith2020}.\\ % \cite{alsocommented}
Credible sets came from the eQTL Catalogue \cite{eqtl2026} and the model was a transformer \cite{vaswani2017}.
As \citeauthor{eqtl2026} note \citealp[p.~3]{benjamini1995}; see \parencites[see][]{altschul1990}{ioannidis2005} and \citet*{vaswani2017}.
EOF
cat > notes.qmd <<'EOF'
---
title: "Quarto notes"
---
$$\frac{a}{b} \quad \text{raw LaTeX}$$ About 50% activity [@vaswani2017]. Braced @{love2014} and
Unicode keys [@müller2020; @çelik_2019]. Mail lab@uni.edu, then @benjamini1995 says so.
EOF
python3 - <<'EOF'
from citecheck import *
refs, dups = parse_bib(open("refs.bib").read())
cites = find_citations(open("paper.tex").read(), latex=True)
qmd = [c["key"] for c in find_citations(open("notes.qmd").read())]
if not (qmd == ["vaswani2017", "love2014", "müller2020", "çelik_2019", "benjamini1995"]):
    raise AssertionError(qmd)
issues = consistency(refs, dups, cites)
lk = lookup_all(refs)
md, rows = build_report("paper", refs, issues, lk)
print(open(md).read())
if not (not any(r["evidence"]["errors"] for r in lk.values())):
    raise AssertionError(f"a provider failed; rerun before reading the result: {[r['evidence']['errors'] for r in lk.values()]}")

if not ([c["key"] for c in cites] == ["ioannidis2005", "benjamini1995", "altschul1990", "henderson2021",
    "fakedoi2020", "wakefield1998", "smith2020", "eqtl2026", "vaswani2017", "eqtl2026", "benjamini1995",
    "altschul1990", "ioannidis2005", "vaswani2017"]):
    raise AssertionError([c["key"] for c in cites])
if not ({(x["ref"], x["code"], x["severity"]) for x in issues} == {("smith2020", "missing_entry", "major"),
                                                                    ("love2014", "uncited", "minor")}):
    raise AssertionError
EXPECT = {
    "benjamini1995": ("verified", set()),
    "ioannidis2005": ("metadata_mismatch", {("major", "year"), ("info", "correction")}),
    "altschul1990":  ("metadata_mismatch", {("major", "doi_other_work"), ("major", "doi_wrong")}),
    "wakefield1998": ("verified", {("critical", "retracted"), ("info", "correction")}),
    "henderson2021": ("not_found", {("critical", "not_found")}),
    "fakedoi2020":   ("not_found", {("major", "doi_unregistered"), ("critical", "not_found")}),
    "vaswani2017":   ("verified", {("info", "doi_missing")}),
    "love2014":      ("verified", set()),
}
for k, (status, codes) in EXPECT.items():
    got = (lk[k]["status"], {(p["severity"], p["code"]) for p in lk[k]["problems"]})
    if not (got == (status, codes)): raise AssertionError((k, got))
e = lk["eqtl2026"]
if not (e["status"] == "verified" and "datacite (doi)" in e["confirmed_by"]): raise AssertionError
if not ("handle" in e["evidence"]["queried"] and e["evidence"]["handle"] is True): raise AssertionError   # Handle actually asked
if not (not [p for p in e["problems"] if p["severity"] in ("major", "critical")]): raise AssertionError
if not ("crossref (doi)" in lk["ioannidis2005"]["confirmed_by"]): raise AssertionError                 # doi.org prefix stripped
if not ("RETRACTED (per crossref, openalex)" in next(p["issue"] for p in lk["wakefield1998"]["problems"] if p["code"] == "retracted")):
    raise AssertionError
if not (lk["vaswani2017"]["confirmed_by"] == ["openalex (search)"]): raise AssertionError
if not (lk["altschul1990"]["matched"]["doi"] == "10.1016/s0022-2836(05)80360-2"): raise AssertionError
if not ("not found in crossref, openalex" in next(p["issue"] for p in lk["henderson2021"]["problems"])):
    raise AssertionError
print("exact expected table matched")

doi = "10.1371/journal.pmed.0020124"
refs["ioannidis2005"]["year"] = 2005                       # a clean, verified reference for the claim step
lk2 = {"ioannidis2005": lookup("ioannidis2005", refs["ioannidis2005"])}
claim = [{"key": "ioannidis2005", "sentence": "Research findings are less likely to be true when the "
          "effect sizes are small \\citep{ioannidis2005}."}]
checked, skipped = claim_check(claim, refs, lk2, max_claims=1)
if not (checked):
    raise AssertionError(f"claim step skipped {skipped}; a Europe PMC failure means rerun, not a result")
c = checked[0]
print(c["pmcid"], "|", c["passages"][0][:200])
if not ((c["doi"], c["pmcid"], skipped) == (doi, "PMC1182327", {})): raise AssertionError
if not (any("small" in p.lower() and "effect size" in p.lower() for p in c["passages"])):
    raise AssertionError(c["passages"])
md, _ = build_report("claims", refs, [], lk2, claims=checked, skipped=skipped)
if not ("1 of 1 citation instances checked" in open(md).read()): raise AssertionError
print("claim step: the cited DOI's own JATS article, one passage with both key terms, coverage reported")
EOF
```

**Expect.**

- *Invariants* (a failure means the skill is wrong): every assertion. The citation list is
  exact, so it includes the `\citep` calls with optional arguments and excludes both commented
  `\cite`s, including the one after a `\\` line break. Each reference's status and findings
  match the table exactly. The DataCite DOI is confirmed through the Handle API. For the claim
  check, the text comes from the JATS article whose own DOI is the cited one, and a single
  quoted passage contains both key terms.
- **The first assertion fails on purpose if any provider errored.** A run during an outage is
  not a result. Rerun it.
- *Observed 2026-12-13* (drift to investigate, not a bug):
  - Counts: 9 references; 3 critical, 5 major, 2 minor and 3 info findings.
  - `eqtl2026` draws one of the minors: OpenAlex files the Zenodo record under another version
    DOI (`doi_alias`).
  - The claim check's top passage is the paper's summary sentence on smaller studies and
    smaller effect sizes.

**Stubbed failures.** The boundary rules, run with no network. Each must hold:
- Every unusable answer gives `unverifiable`, never `not_found`: a 404 on search, 202, 429,
  503, timeouts, an error envelope with empty items, `{}` items, an HTML body, an empty body,
  a non-JSON Handle 404, an HTML 404 on the Crossref DOI route, and a registered DOI whose
  DataCite record is unavailable.
- Retractions survive: one from Crossref despite a malformed OpenAlex record, and one OpenAlex
  files under an alias DOI.
- A companion paper with a different subtitle is a different work. A dropped subtitle is
  `probable_match`. A title that matches in no class, with DOI, authors and year agreeing, is
  `probable_match` with a `title_language` finding. That holds for a translation and for an
  unrelated English title by the same authors.
- A missing year gives `year_unchecked`, and each failed provider gives `provider_unavailable`.
- `Retry-After` is honoured as seconds and as an HTTP-date.

```bash
cd "$WORK" && python3 - <<'EOF'
import email.utils, io, json, socket, time, urllib.error, citecheck as cc
waits = []; cc.sleep = waits.append
cc.PACE = dict.fromkeys(["crossref", "openalex", "handle", "datacite", "europepmc"], 0)
def plan(*responses):           # each: int status, "timeout", (int status, headers), or (200|202, body)
    it = iter(responses)
    def fake(req, timeout=60):
        r = next(it)
        if r == "timeout": raise socket.timeout("timed out")
        if isinstance(r, int): r = (r, {})
        code, x = r
        if code >= 400:
            raise urllib.error.HTTPError(req.full_url, code, "x", x if isinstance(x, dict) else {}, io.BytesIO(
                x.encode() if isinstance(x, str) else b""))
        class R(io.BytesIO): status = code
        return R(x.encode())
    cc.urllib.request.urlopen = fake
ref = {"title": "Serine synthesis buffers redox stress", "authors": ["Okafor"], "year": 2020,
       "journal": "Cell Reports", "doi": ""}
ok_oa = (200, json.dumps({"results": []}))
cases = {"404 on search": [404], "202": [(202, '{"status":"ok","message":{"items":[]}}')],
         "429 x4": [429] * 4, "503 x4": [503] * 4, "timeout x4": ["timeout"] * 4,
         "error envelope": [(200, '{"status":"error","message":{"items":[]}}')],
         "{} items": [(200, '{"status":"ok","message":{"items":[{}]}}')],
         "HTML body": [(200, "<html><body>Service Unavailable</body></html>")], "empty body": [(200, "")]}
for name, crossref in cases.items():
    plan(*crossref, ok_oa)
    r = cc.lookup("x", ref)
    if not (r["status"] == "unverifiable" and not [p for p in r["problems"] if p["severity"] == "critical"]):
        raise AssertionError((name, r))
    print(f"{name:15s} -> unverifiable")
NF = (404, "Resource not found.")                   # Crossref's own clean miss
EMPTY_CR = (200, '{"status":"ok","message":{"items":[]}}')
def cr_work(title, doi="10.1/x", year=2020, **extra):
    m = {"title": [title], "author": [{"family": "Okafor"}], "DOI": doi, **extra}
    if year: m["issued"] = {"date-parts": [[year]]}
    return (200, json.dumps({"status": "ok", "message": m}))
def oa_work(title, doi="10.1/x", retracted=False):
    return (200, json.dumps({"id": "W1", "title": title, "doi": f"https://doi.org/{doi}", "publication_year": 2020,
                             "is_retracted": retracted, "authorships": [{"author": {"display_name": "Ngozi Okafor"}}]}))
def check(name, cited, responses, status, must=(), must_not=()):
    plan(*responses)
    r = cc.lookup("x", dict(ref, **cited))
    codes = {p["code"] for p in r["problems"]}
    if not (r["status"] == status and set(must) <= codes and not codes & set(must_not)):
        raise AssertionError((name, r["status"], r["problems"]))
    print(f"{name:34s} -> {status} {sorted(set(must))}")
T = "Serine synthesis buffers redox stress"
check("Handle HTML 404", {"doi": "10.1/abc"}, [NF, (404, "<html>Not Found</html>"), 404, EMPTY_CR, ok_oa],
      "unverifiable", must_not={"doi_unregistered", "not_found"})
check("Crossref DOI route HTML 404", {"doi": "10.1/abc"}, [(404, "<html>gateway</html>"), 404, EMPTY_CR, ok_oa],
      "unverifiable", must={"provider_unavailable"}, must_not={"not_found"})
check("Handle registered, DataCite down", {"doi": "10.1/abc"}, [NF, (200, '{"responseCode":1}'), *[503] * 4, 404, EMPTY_CR, ok_oa],
      "unverifiable", must={"provider_unavailable"}, must_not={"not_found"})
check("retraction via Crossref; OpenAlex malformed", {"doi": "10.1/x"},
      [cr_work(T, **{"updated-by": [{"type": "retraction"}]}), (200, json.dumps({"id": "W1", "title": T, "is_retracted": "false"}))],
      "verified", must={"retracted", "retraction_unchecked", "provider_unavailable"})
check("retraction from an OpenAlex alias DOI", {"doi": "10.1/x"}, [cr_work(T), oa_work(T, doi="10.1/canonical", retracted=True)],
      "verified", must={"retracted", "doi_alias"})
check("companion paper: different subtitle", {"doi": "10.1/x", "title": T + ": part A"},
      [cr_work(T + ": part B"), 404, (200, json.dumps({"status": "ok", "message": {"items": [
          json.loads(cr_work(T + ": part B")[1])["message"]]}})), ok_oa],
      "metadata_mismatch", must={"doi_other_work"}, must_not={"not_found"})
check("subtitle dropped in the citation", {"doi": "10.1/x"}, [cr_work(T + ": a cohort study"), 404],
      "probable_match", must={"subtitle"})
check("title in another language", {"doi": "10.1/x"}, [cr_work("La synthese de la serine tamponne le stress"), 404],
      "probable_match", must={"title_language"}, must_not={"doi_other_work", "not_found"})
check("same authors and year, unrelated title", {"doi": "10.1/x"}, [cr_work("Glycogen turnover in the fasting kidney"), 404],
      "probable_match", must={"title_language"}, must_not={"doi_other_work", "not_found"})
check("no year from any provider", {"doi": "10.1/x"}, [cr_work(T, year=None), *[503] * 4],
      "verified", must={"year_unchecked", "provider_unavailable"})
# Retry-After: seconds, then an HTTP-date two minutes out.
when = email.utils.formatdate(time.time() + 120, usegmt=True)
waits.clear(); plan((429, {"Retry-After": "90"}), (429, {"Retry-After": when}), (200, '{"status":"ok","message":{"items":[]}}'), ok_oa)
cc.lookup("x", ref)
if not (waits[0] == 90.0 and 100 < waits[1] <= 121): raise AssertionError(waits)
print("Retry-After honoured as seconds and as an HTTP-date")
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
