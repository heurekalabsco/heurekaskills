---
name: citation-checker
description: Check a manuscript's citations — every in-text citation matches a reference, each reference exists with the right DOI, year and authors (Crossref, OpenAlex), retractions flagged. Optional capped step tests claims against open full text.
category: analysis
license: MIT
author: Stephen D. Turner (adapted by Heureka Labs)
attribution: https://github.com/UVADS/skills-agents/tree/main/skills/citation-checker
version: 1.0.0
tags: [manuscript, literature, publishing, peer-review, openalex]
covers: [citation check, reference check, bibliography, references, fabricated references, hallucinated citations, fake references, ai-generated references, wrong doi, retracted paper, retraction, expression of concern, crossref, openalex, datacite, europe pmc, bibtex, bib file, pandoc citations, latex cite, markdown, quarto, claim support, miscitation, manuscript review, thesis, peer review, pre-submission check]
datasets: ['https://api.crossref.org/works/10.1016/S0140-6736(97)11096-0', https://api.crossref.org/works/10.1371/journal.pmed.0020124, 'https://api.openalex.org/works?search=Why%20most%20published%20research%20findings%20are%20false&per_page=5', https://doi.org/api/handles/10.1371/journal.pmed.0020124, 'https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI%3A10.1371%2Fjournal.pmed.0020124&format=json&resultType=lite', https://www.ebi.ac.uk/europepmc/webservices/rest/PMC1182327/fullTextXML]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-13
  against: Crossref REST API, OpenAlex API, DOI Handle API, DataCite REST API and Europe PMC REST API as of 2026-12-13 / Python 3 standard library only
  executed: 7
  unverified: 0
---
# Citation checker

Checks the citations in a manuscript in three layers, each resting on the one before:

1. **Internal consistency.** Every in-text citation has a reference entry, every entry is
   cited, and no key is defined twice.
2. **Existence and metadata.** Each reference is a real work in Crossref, OpenAlex or
   DataCite, with the right title, first author, year and DOI. Retractions, corrections and
   expressions of concern are flagged.
3. **Claim support (opt-in, capped).** For a cited work with open-access full text, find the
   passages that bear on the sentence citing it, so the agent can judge whether the source
   says what the manuscript says, and quote it.

Layers 1 and 2 run by default and are cheap: a few API calls per reference. Layer 3 reads
full papers, so it is **off unless asked for** and capped at `MAX_CLAIMS` instances per run.
A reader asking "are my references real?" gets layers 1 and 2 and a report that says claims
were not checked.

The deliverable is a report that puts the few real problems first, says what evidence each
finding rests on, and suggests the fix.

## Principles

These decide whether the report can be trusted, so they come before any code.

- **Evidence over memory.** A verdict about a reference rests on a record retrieved from a
  database; a verdict about what a paper says rests on text retrieved from that paper. Use
  what you remember about famous papers to decide where to look, never as the evidence.
  Fabricated references are exactly what memory gets wrong.
- **"Not found" is a fact about the databases, not about the world.** Books, chapters,
  theses, reports, non-English work and very recent papers are often missing from Crossref
  and OpenAlex. Escalate (see *When a reference is not found*) before calling anything
  fabricated, and always say where you looked.
- **Calibrated, not alarmist.** Most citations are fine. A year off by one is usually online
  versus print. An abstract alone rarely justifies "not supported".
- **The manuscript is confidential.** Only reference metadata — titles, author surnames,
  years, identifiers — goes to the APIs below. Never paste manuscript sentences into a web
  search or a third-party tool without asking. Layer 3 matches claim words against the
  fetched paper locally; the claim never leaves the machine.

## Setup

Standard library only. No account or key is needed for any source used here. OpenAlex
allows **1,000 requests a day per IP without a key**; a free key raises that tenfold (see
`journal-selection` for how to get one and keep it out of files). A 40-reference manuscript
uses roughly 100–150 requests across all sources.

```python
import csv, difflib, html, json, os, re, time, unicodedata
import urllib.error, urllib.parse, urllib.request

UA = "citation-checker/1.0 (heurekaskills)"
OPENALEX_KEY = os.environ.get("OPENALEX_API_KEY")   # optional; never hard-code it

def fetch(url, accept="application/json", tries=4):
    """GET url -> (status, body text). 404/410 are answers, not errors; 429/5xx retry."""
    for i in range(tries):
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.status, r.read().decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            if e.code in (404, 410):
                return e.code, ""
            if e.code in (429, 500, 502, 503, 504) and i < tries - 1:
                time.sleep(2 ** i * 2)
                continue
            raise
        except urllib.error.URLError:
            if i < tries - 1:
                time.sleep(2 ** i * 2)
                continue
            raise

def get_json(url):
    status, body = fetch(url)
    return status, (json.loads(body) if status == 200 and body else None)
```

## Step 1 — extract citations and check consistency

Reads a `.bib` file and a manuscript in Markdown, Quarto or R Markdown (`[@key]`,
`[@a; @b]`, `@key` in text) or LaTeX (`\cite{a,b}`, `\citep`, `\citet`, `\parencite`,
`\textcite`, with optional `[...]` arguments). For Word or PDF manuscripts, export the
reference list to `.bib` from the reference manager, or convert the document to Markdown
first (pandoc reads `.docx`); then the same functions apply.

The `.bib` parser counts braces rather than using a regular expression per field, because
titles routinely contain nested `{...}` to protect capitals, and a field-at-a-time regex
silently truncates them.

```python
def parse_bib(text):
    """Return {key: {field: value, '_type': entrytype}} and a list of duplicate keys."""
    refs, dups, i = {}, [], 0
    while True:
        m = re.compile(r"@(\w+)\s*\{\s*([^,\s]+)\s*,", re.S).search(text, i)
        if not m:
            break
        etype, key, j, depth = m.group(1).lower(), m.group(2), m.end(), 1
        k = j
        while k < len(text) and depth:            # find the entry's closing brace
            depth += {"{": 1, "}": -1}.get(text[k], 0)
            k += 1
        body, i = text[j:k - 1], k
        if etype in ("comment", "string", "preamble"):
            continue
        fields, p = {"_type": etype}, 0
        while True:
            f = re.compile(r"\s*(\w+)\s*=\s*", re.S).match(body, p)
            if not f:
                break
            name, p = f.group(1).lower(), f.end()
            if p < len(body) and body[p] in "{\"":
                close, d, q = ("}" if body[p] == "{" else "\""), 0, p
                while q < len(body):
                    c = body[q]
                    if c == "{": d += 1
                    elif c == "}": d -= 1
                    if (close == "}" and d == 0 and c == "}") or (close == "\"" and c == "\"" and q > p and d == 0):
                        break
                    q += 1
                val, p = body[p + 1:q], q + 1
            else:
                v = re.compile(r"[^,]*").match(body, p)
                val, p = v.group(0).strip(), v.end()
            fields[name] = re.sub(r"\s+", " ", val.replace("{", "").replace("}", "")).strip()
            c = re.compile(r"\s*,?").match(body, p)
            p = c.end()
        if key in refs:
            dups.append(key)
        refs[key] = fields
    return refs, dups

CITE_TEX = re.compile(r"\\(?:cite|citep|citet|parencite|textcite|autocite)\*?(?:\[[^\]]*\]){0,2}\{([^}]+)\}")
CITE_MD = re.compile(r"(?<![\w.])-?@([A-Za-z0-9_][\w:.#$%&+?<>~/-]*\w)")

def find_citations(text):
    """Return [{key, sentence}] in document order; one row per key per citation."""
    text = re.sub(r"(?m)^\s*%.*$", "", text)                      # LaTeX comments
    text = re.sub(r"(?s)^---\n.*?\n---\n", "", text)              # YAML front matter
    sentences = re.split(r"(?<=[.!?])\s+(?=[A-Z\\])", text)
    out = []
    for s in sentences:
        s = re.sub(r"\s+", " ", s)
        for m in CITE_TEX.finditer(s):
            out += [{"key": k.strip(), "sentence": s.strip()} for k in m.group(1).split(",")]
        for m in CITE_MD.finditer(CITE_TEX.sub("", s)):
            if "@" in m.group(0) and not re.search(r"\w@", s[max(0, m.start() - 1):m.start() + 1]):
                out.append({"key": m.group(1), "sentence": s.strip()})
    return out

def consistency(refs, dups, cites):
    cited = {c["key"] for c in cites}
    issues = [{"severity": "major", "ref": k, "issue": "cited but not in the reference list",
               "evidence": next(c["sentence"] for c in cites if c["key"] == k)}
              for k in sorted(cited - set(refs))]
    issues += [{"severity": "minor", "ref": k, "issue": "in the reference list but never cited",
                "evidence": ""} for k in sorted(set(refs) - cited)]
    issues += [{"severity": "minor", "ref": k, "issue": "key defined more than once in the .bib",
                "evidence": ""} for k in sorted(set(dups))]
    return issues
```

`CITE_MD` deliberately refuses an `@` preceded by a word character, so e-mail addresses in
an author block are not read as citations. Pandoc also treats `@fig:x` and `@tbl:x` as
cross-references under pandoc-crossref; drop keys with those prefixes if the manuscript uses
it.

## Step 2 — check that each reference exists and matches

For each entry: if it has a DOI, fetch that DOI's record and compare title, first author and
year. If the DOI is not in Crossref, ask the DOI Handle API whether it is registered at all
(DataCite DOIs for Zenodo, Dryad and figshare are registered but not in Crossref) and read
DataCite. With no DOI, or when the DOI's record is a different work, search Crossref's
bibliographic matcher and OpenAlex by title and keep the best-scoring candidate.

The score is title similarity weighted 0.6, first-author surname 0.25 and year 0.15. A
cited title that appears whole inside the record's title (or the reverse), at four words or
more, counts as a match: references often drop a subtitle, and plain string similarity
then reads the right work as a different one. A
match needs title similarity of at least 0.85; between 0.70 and 0.85 is `probable_match` and
needs a person to look. **Crossref's own relevance score is not used as a threshold**: the
bibliographic matcher always returns something, and for a fabricated reference it returns a
confident-looking wrong paper (the Try it fixture's invented reference draws real but
unrelated papers on lactate and breast cancer).

Retractions come from two places that disagree at the margins, so both are read: Crossref's
`updated-by` list (which carries Retraction Watch data, typed `retraction`, `correction`,
`expression_of_concern`) and OpenAlex's `is_retracted`.

```python
def norm(s):
    s = unicodedata.normalize("NFKD", html.unescape(s or "")).encode("ascii", "ignore").decode()
    s = re.sub(r"^\s*retracted:?\s*", "", s, flags=re.I)        # OpenAlex prefixes RETRACTED:
    return re.sub(r"[^a-z0-9 ]", " ", s.lower()).split()

def title_sim(a, b):
    x, y = norm(a), norm(b)
    r = difflib.SequenceMatcher(None, " ".join(x), " ".join(y)).ratio()
    short, long_ = sorted((x, y), key=len)
    if len(short) >= 4 and " ".join(short) in " ".join(long_):
        r = max(r, 0.9)        # a title cited without its subtitle, or with one added
    return r

def surname(author_field):
    first = re.split(r"\s+and\s+", author_field or "")[0]
    first = first.split(",")[0] if "," in first else (first.split() or [""])[-1]
    return " ".join(norm(first))

def from_crossref(m):
    a = (m.get("author") or [{}])[0]
    yr = None
    for k in ("published-print", "published-online", "issued", "published"):
        dp = (m.get(k) or {}).get("date-parts") or [[None]]
        if dp[0][0]:
            yr = dp[0][0]; break
    ups = [u.get("type") for u in m.get("updated-by") or []]
    return {"title": (m.get("title") or [""])[0], "first_author": a.get("family") or a.get("name", ""),
            "year": yr, "doi": m.get("DOI", "").lower(), "venue": (m.get("container-title") or [""])[0],
            "source": "crossref", "updates": ups}

def from_openalex(w):
    a = ((w.get("authorships") or [{}])[0].get("author") or {}).get("display_name", "")
    return {"title": w.get("title") or "", "first_author": a.split()[-1] if a else "",
            "year": w.get("publication_year"), "doi": (w.get("doi") or "").replace("https://doi.org/", "").lower(),
            "venue": ((w.get("primary_location") or {}).get("source") or {}).get("display_name", ""),
            "source": "openalex", "retracted": bool(w.get("is_retracted"))}

def score(ref, cand):
    t = title_sim(ref.get("title"), cand["title"])
    a = 1.0 if surname(ref.get("author")) and surname(ref.get("author")) == " ".join(norm(cand["first_author"])) else 0.0
    y = 1.0 if str(ref.get("year", "")) == str(cand["year"]) else (0.5 if ref.get("year") and cand["year"] and abs(int(ref["year"]) - int(cand["year"])) == 1 else 0.0)
    return t, 0.6 * t + 0.25 * a + 0.15 * y

def doi_registered(doi):
    st, j = get_json("https://doi.org/api/handles/" + urllib.parse.quote(doi, safe="/"))
    return bool(j and j.get("responseCode") == 1)

def by_doi(doi):
    st, j = get_json("https://api.crossref.org/works/" + urllib.parse.quote(doi, safe="/()"))
    if j:
        return from_crossref(j["message"])
    if not doi_registered(doi):
        return "unregistered"
    st, j = get_json("https://api.datacite.org/dois/" + urllib.parse.quote(doi, safe=""))
    if j:
        at = j["data"]["attributes"]
        cr = (at.get("creators") or [{}])[0]
        return {"title": (at.get("titles") or [{}])[0].get("title", ""), "year": at.get("publicationYear"),
                "first_author": cr.get("familyName") or cr.get("name", ""), "doi": doi.lower(),
                "venue": at.get("publisher", ""), "source": "datacite", "updates": []}
    return "registered-elsewhere"

def search(ref):
    cands = []
    q = " ".join(x for x in (ref.get("author", "").split(" and ")[0], ref.get("year", ""),
                             ref.get("title", ""), ref.get("journal", "")) if x)
    st, j = get_json("https://api.crossref.org/works?rows=5&query.bibliographic=" + urllib.parse.quote(q))
    cands += [from_crossref(m) for m in (j or {}).get("message", {}).get("items", [])]
    p = {"search": ref.get("title", ""), "per_page": 5}
    if OPENALEX_KEY:
        p["api_key"] = OPENALEX_KEY
    st, j = get_json("https://api.openalex.org/works?" + urllib.parse.urlencode(p))
    cands += [from_openalex(w) for w in (j or {}).get("results", [])]
    return cands

def openalex_retracted(doi):
    p = {"api_key": OPENALEX_KEY} if OPENALEX_KEY else {}
    st, j = get_json(f"https://api.openalex.org/works/doi:{urllib.parse.quote(doi, safe='/()')}"
                     + ("?" + urllib.parse.urlencode(p) if p else ""))
    return bool(j and j.get("is_retracted"))

def lookup(key, ref):
    out = {"ref": key, "status": "not_found", "matched": None, "problems": []}
    given = (ref.get("doi") or "").lower().replace("https://doi.org/", "").strip()
    if given:
        rec = by_doi(given)
        if rec == "unregistered":
            out["problems"].append(("major", f"DOI {given} is not registered with any agency"))
        elif isinstance(rec, dict):
            t, s = score(ref, rec)
            if t >= 0.85:
                out.update(status="verified", matched=rec)
            else:
                out["problems"].append(("major", f"DOI {given} resolves to a different work: \"{rec['title']}\" ({rec['first_author']} {rec['year']})"))
    if out["status"] != "verified":
        best = max(((score(ref, c), c) for c in search(ref)), key=lambda x: x[0][1], default=None)
        if best and best[0][0] >= 0.85:
            out.update(status="verified", matched=best[1])
            if given:
                out["problems"].append(("major", f"the cited work's DOI is {best[1]['doi'] or 'not found'}"))
        elif best and best[0][0] >= 0.70:
            out.update(status="probable_match", matched=best[1])
            out["problems"].append(("minor", f"closest record is \"{best[1]['title']}\" ({best[1]['first_author']} {best[1]['year']}); confirm by hand"))
        elif not out["problems"]:
            near = f"; nearest was \"{best[1]['title']}\" ({best[1]['year']})" if best else ""
            out["problems"].append(("critical", "not found in Crossref, OpenAlex or DataCite — possibly fabricated; escalate before reporting" + near))
    m = out["matched"]
    if m:
        if ref.get("year") and m["year"] and str(ref["year"]) != str(m["year"]):
            off = abs(int(ref["year"]) - int(m["year"]))
            out["problems"].append(("minor" if off == 1 else "major", f"year is {m['year']}, cited as {ref['year']}"))
        if surname(ref.get("author")) and m["first_author"] and surname(ref.get("author")) != " ".join(norm(m["first_author"])):
            out["problems"].append(("major", f"first author is {m['first_author']}, cited as {surname(ref.get('author'))}"))
        if not given and m["doi"]:
            out["problems"].append(("info", f"DOI available but not given: {m['doi']}"))
        ups = set(m.get("updates") or [])
        if m.get("doi") and m["source"] != "openalex":
            m["retracted"] = openalex_retracted(m["doi"])
        if "retraction" in ups or m.get("retracted"):
            out["problems"].append(("critical", "the cited work has been RETRACTED"))
        if "expression_of_concern" in ups:
            out["problems"].append(("major", "an expression of concern has been issued for the cited work"))
        if "correction" in ups and "retraction" not in ups:
            out["problems"].append(("info", "a correction has been published for the cited work"))
    return out

def lookup_all(refs, pause=0.2):
    results = {}
    for k, r in refs.items():
        results[k] = lookup(k, r)
        time.sleep(pause)                       # be polite to the public pools
    return results
```

Two traps this routes around:

- **A DOI that resolves is not a DOI that is right.** A DOI pointing at a different paper is
  the commonest signature of an AI-drafted reference list, and it passes any check that
  only asks "does the DOI exist?". `lookup` compares the record's title before accepting it.
- **Crossref 404 does not mean unregistered.** Zenodo, Dryad and figshare DOIs are minted by
  DataCite, so Crossref returns 404 for real ones. Only the Handle API's `responseCode: 1`
  versus `100` says whether a DOI exists at all.

### When a reference is not found

Before a `critical` "possibly fabricated" goes in the report, in order, stopping when found:

1. Read the raw `.bib` entry. A title merged with the next entry, or a missing word, explains
   most misses. Fix and rerun `lookup` for that key.
2. Search the exact title, then its most distinctive half, with whatever search tool is
   available — the title is public metadata, the manuscript sentence is not.
3. For biomedical work, search Europe PMC by title (`europe-pmc` covers the query grammar).
4. Books: ISBN or publisher catalogue. Theses: the university repository. Reports: the
   issuing organisation's site.
5. Check whether the cited journal published anything at that volume and page range.

Say where you looked. Use "possibly fabricated" only when the pattern fits — plausible
details, a real journal, nothing anywhere. Otherwise "could not be located".

## Step 3 (opt-in) — test claims against full text

Off by default. Run it when the reader asks whether sources support the claims, and keep
`MAX_CLAIMS` small at first — every instance means fetching and reading a paper.

It finds open-access full text through Europe PMC by DOI, keeps the abstract and body (not
the front matter or the reference list), and
ranks the paper's sentences by overlap with the content words of the citing sentence. **It
does not decide anything.** It hands the agent the citing sentence and the best passages;
the agent reads them (and searches the paper further when the top passages miss) and gives
a verdict. Paywalled papers have no text here — list them, and ask the reader for PDFs.

```python
MAX_CLAIMS = 10           # cap per run; raise deliberately, not by default
STOP = set("the a an of and or in on to for with by from is are was were be been that this these those as at it its we our their which than more most can may not no into using used between".split())

def europepmc_fulltext(doi):
    q = urllib.parse.quote(f'DOI:"{doi}"')
    st, j = get_json(f"https://www.ebi.ac.uk/europepmc/webservices/rest/search?query={q}&format=json&resultType=lite")
    hits = (j or {}).get("resultList", {}).get("result", [])
    pmcid = next((h.get("pmcid") for h in hits if h.get("pmcid") and h.get("isOpenAccess") == "Y"), None)
    if not pmcid:
        return None, None
    st, xml = fetch(f"https://www.ebi.ac.uk/europepmc/webservices/rest/{pmcid}/fullTextXML", accept="application/xml")
    if st != 200:
        return pmcid, None
    keep = re.findall(r"(?s)<abstract[^>]*>.*?</abstract>|<body>.*?</body>", xml)  # not front matter, not refs
    text = html.unescape(re.sub(r"<[^>]+>", " ", " ".join(keep)))
    return pmcid, re.sub(r"\s+", " ", text)

def passages(claim, text, k=3):
    words = {w for w in norm(re.sub(r"\[@[^\]]*\]|\\cite\w*\{[^}]*\}", "", claim)) if w not in STOP and len(w) > 2}
    sents = [s for s in re.split(r"(?<=[.!?])\s+", text) if 40 < len(s) < 600]
    ranked = sorted(sents, key=lambda s: -len(words & set(norm(s))))
    return [(len(words & set(norm(s))), s) for s in ranked[:k]]

def claim_check(cites, lookups, max_claims=MAX_CLAIMS):
    todo, cache = [], {}
    for c in cites:
        m = (lookups.get(c["key"]) or {}).get("matched")
        if m and m.get("doi") and len(todo) < max_claims:
            todo.append((c, m["doi"]))
    for c, doi in todo:
        if doi not in cache:
            cache[doi] = europepmc_fulltext(doi)
        pmcid, text = cache[doi]
        c["evidence"] = {"pmcid": pmcid, "passages": passages(c["sentence"], text) if text else []}
    skipped = sum(1 for c in cites if (lookups.get(c["key"]) or {}).get("matched")) - len(todo)
    return todo, skipped
```

For each checked instance, give one verdict and quote the passage it rests on:

| verdict | when |
|---|---|
| supported | the passage states the claim, at the scope the manuscript uses |
| partly supported | right direction, but the manuscript overstates: broader population, stronger causal language, a different number |
| not supported | the paper's full text has nothing that bears on it — not just the top passages |
| contradicted | the paper says the opposite |
| cannot check | no open-access text, or only the abstract |

Look in particular for a different species or population than the claim names, a
correlational result cited as causal, a number that does not match, and a citation to the
wrong one of several similar papers by the same authors. Re-read the passage yourself for
every `not supported` and `contradicted` before it goes in the report — those are the
findings a reader acts on.

## Step 4 — build the report

Writes `<name>_citation_check.md` (ranked findings, evidence, fix) and `.csv` (one row per
reference) next to the manuscript.

```python
RANK = {"critical": 0, "major": 1, "minor": 2, "info": 3}

def build_report(name, refs, issues, lookups, claims_checked=False, outdir="."):
    rows = list(issues)
    for k, r in lookups.items():
        rows += [{"severity": sev, "ref": k, "issue": msg, "evidence": ""} for sev, msg in r["problems"]]
    rows.sort(key=lambda x: (RANK[x["severity"]], x["ref"]))
    counts = {s: sum(1 for x in rows if x["severity"] == s) for s in RANK}
    found = sum(1 for r in lookups.values() if r["status"] == "verified")
    lines = [f"# Citation check: {name}", "",
             f"{len(refs)} references; {found} verified in a database; "
             + ", ".join(f"{n} {s}" for s, n in counts.items()) + ".",
             "" if claims_checked else "Claim support was **not** checked (step 3 not run).", ""]
    for x in rows:
        lines.append(f"- **{x['severity']}** `{x['ref']}` — {x['issue']}")
        if x["evidence"]:
            lines.append(f"  > {x['evidence'][:300]}")
    md = os.path.join(outdir, f"{name}_citation_check.md")
    open(md, "w").write("\n".join(lines) + "\n")
    with open(os.path.join(outdir, f"{name}_citation_check.csv"), "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["ref", "status", "matched_title", "matched_year", "matched_doi", "problems"])
        for k in refs:
            r = lookups.get(k, {"status": "not_looked_up", "matched": None, "problems": []})
            m = r["matched"] or {}
            w.writerow([k, r["status"], m.get("title", ""), m.get("year", ""), m.get("doi", ""),
                        "; ".join(f"{s}: {p}" for s, p in r["problems"])])
    return md, rows
```

Severity follows what a reader has to do about it:

| severity | examples |
|---|---|
| critical | not found anywhere (possibly fabricated); retracted work cited as evidence; source contradicts the claim |
| major | DOI unregistered or pointing at another work; year off by 2+; wrong first author; cited key missing from the reference list; expression of concern; claim not supported |
| minor | year off by one; uncited entry; duplicate key; probable match needing a look; claim partly supported |
| info | DOI available but not given; correction published; no text to check the claim |

## What to hand back

Lead with counts — references checked, verified, findings by severity — then each critical
and major finding in a line or two: what, where, the fix. Then the limits: which references
could not be checked and why, whether step 3 ran and on how many instances, and which papers
had no open text. Give the paths to the `.md` and `.csv`.

Offer the obvious follow-ups: correcting the `.bib`, re-running step 2 for keys the reader
has fixed, or running step 3 on the papers the reader can supply as PDFs.

## Limits

- Coverage is Crossref, OpenAlex, DataCite and Europe PMC. Books, chapters, theses, reports
  and much non-English work are thinly covered; a `critical` not-found must be escalated by
  hand before it is reported.
- Title matching is string similarity. A reference that gives a translated title, or a
  heavily abbreviated one, can fall below the threshold; that is what `probable_match` and
  the escalation steps are for.
- Step 3 only sees open-access papers in Europe PMC, and ranks passages by shared words. A
  claim paraphrased with none of the source's vocabulary can rank its best passage low. The
  agent must search the text further before calling anything `not supported`.
- Word and PDF manuscripts are handled by conversion, not parsed directly.

## Try it

A self-contained check that the skill still catches what it exists to catch. No account or
key. The manuscript and `.bib` are written inline: an unpublished manuscript is the real
input, and a fixture with **planted errors** is the only way to know the answer in advance.
Every DOI in it is real and public metadata (Crossref and OpenAlex metadata is CC0).

The planted errors:

| key | what is wrong | expected finding |
|---|---|---|
| `henderson2021` | invented paper in a real journal, no DOI | critical, not found |
| `altschul1990` | real BLAST paper, but its DOI is the HISAT paper's | major, DOI resolves to a different work |
| `ioannidis2005` | real paper, cited as 2007 | major, year is 2005 |
| `wakefield1998` | real paper, retracted in 2010 | critical, retracted |
| `love2014` | real DESeq2 paper, never cited in the text | minor, never cited |
| `smith2020` | cited in the text, no entry in the `.bib` | major, not in the reference list |
| `benjamini1995` | correct | no problem |

**Run.** With the functions above defined:

```python
import pathlib, tempfile
d = pathlib.Path(tempfile.mkdtemp())
(d / "refs.bib").write_text(r"""
@article{benjamini1995, author = {Benjamini, Yoav and Hochberg, Yosef}, year = {1995},
  title = {Controlling the False Discovery Rate: A Practical and Powerful Approach to Multiple Testing},
  journal = {Journal of the Royal Statistical Society: Series B (Methodological)}, doi = {10.1111/j.2517-6161.1995.tb02031.x}}
@article{ioannidis2005, author = {Ioannidis, John P. A.}, year = {2007},
  title = {Why Most Published Research Findings Are False}, journal = {PLoS Medicine},
  doi = {10.1371/journal.pmed.0020124}}
@article{altschul1990, author = {Altschul, Stephen F. and Gish, Warren and Miller, Webb and Myers, Eugene W. and Lipman, David J.},
  year = {1990}, title = {Basic local alignment search tool}, journal = {Journal of Molecular Biology},
  doi = {10.1038/nmeth.3317}}
@article{wakefield1998, author = {Wakefield, A. J. and others}, year = {1998},
  title = {Ileal-lymphoid-nodular hyperplasia, non-specific colitis, and pervasive developmental disorder in children},
  journal = {The Lancet}, doi = {10.1016/S0140-6736(97)11096-0}}
@article{henderson2021, author = {Henderson, Kathryn L. and Osei, Daniel}, year = {2021},
  title = {Mitochondrial lactate shuttling predicts chemotherapy response in triple-negative breast cancer},
  journal = {Cell Metabolism}, volume = {33}, pages = {1123--1135}}
@article{love2014, author = {Love, Michael I. and Huber, Wolfgang and Anders, Simon}, year = {2014},
  title = {Moderated estimation of fold change and dispersion for {RNA-seq} data with {DESeq2}},
  journal = {Genome Biology}, doi = {10.1186/s13059-014-0550-8}}
""")
(d / "paper.md").write_text("""---
title: A test manuscript
---
Most published findings may be false [@ioannidis2005]. We controlled the false discovery
rate across all tests [@benjamini1995]. Sequences were aligned with BLAST [@altschul1990].
Lactate shuttling predicts response to chemotherapy [@henderson2021]. An early report linked
vaccination to developmental disorder [@wakefield1998; @smith2020]. Contact: lab@uni.edu.
""")

refs, dups = parse_bib((d / "refs.bib").read_text())
cites = find_citations((d / "paper.md").read_text())
issues = consistency(refs, dups, cites)
lookups = lookup_all(refs)
md, rows = build_report("paper", refs, issues, lookups, outdir=str(d))
print(open(md).read())

def has(key, sev, words):
    return any(r["ref"] == key and r["severity"] == sev and words in r["issue"] for r in rows)

assert sorted(refs) == ["altschul1990", "benjamini1995", "henderson2021", "ioannidis2005", "love2014", "wakefield1998"]
assert "edu" not in {c["key"] for c in cites}                     # e-mail is not a citation
assert has("smith2020", "major", "not in the reference list")
assert has("love2014", "minor", "never cited")
assert has("henderson2021", "critical", "not found")
assert has("altschul1990", "major", "different work")
assert lookups["altschul1990"]["status"] == "verified"            # recovered by title search
assert lookups["altschul1990"]["matched"]["doi"] == "10.1016/s0022-2836(05)80360-2"
assert has("ioannidis2005", "major", "year is 2005")
assert has("wakefield1998", "critical", "RETRACTED")
assert lookups["benjamini1995"]["status"] == "verified"
assert not [r for r in rows if r["ref"] == "benjamini1995" and r["severity"] in ("critical", "major")]
print("all planted errors caught; no false alarm on the correct reference")
```

**Expect.**

- *Invariants* (a failure means the skill is wrong): every assertion above. Seven keys, six
  `.bib` entries; each planted error caught at the stated severity; the correct reference
  draws no critical or major finding; the e-mail address is not read as a citation; the
  wrong-DOI reference is recovered by title search and given its real DOI.
- *Observed 2026-12-13* (drift to investigate, not a bug): 6 references, 5 verified in a
  database; 2 critical, 4 major, 1 minor and 1 info. The info line is the correction
  Crossref records against `ioannidis2005`; `wakefield1998` also has one, but its retraction
  outranks it. The nearest candidate for `henderson2021` was a real, unrelated 2021 paper on
  lactate in triple-negative breast cancer.

To check step 3 the same way, on a paper with open full text:

```python
lk = {"ioannidis2005": lookup("ioannidis2005", refs["ioannidis2005"])}
claim = [{"key": "ioannidis2005", "sentence": "Most published research findings are false, particularly in fields with small studies and small effect sizes [@ioannidis2005]."}]
todo, skipped = claim_check(claim, lk, max_claims=1)
ev = claim[0]["evidence"]
print(ev["pmcid"]); [print(n, s[:200]) for n, s in ev["passages"]]
assert ev["pmcid"] == "PMC1182327" and ev["passages"]
assert any("small" in s.lower() and "effect" in s.lower() for _, s in ev["passages"])
```

Expect `PMC1182327` and top passages from the paper's corollaries about small studies and
small effect sizes. Judging the verdict is the agent's job; the assertion only checks that
the right paper's text came back and that the ranking surfaced a relevant passage.

## Sources

- Stephen D. Turner, "Agent Skill: Citation Checker", *Paired Ends*, 2026-12-06,
  https://blog.stephenturner.us/p/citation-checker-skill — the three-layer design, severity
  scheme, escalation order and confidentiality rules adapted here.
- Crossref REST API, https://api.crossref.org — `works/{doi}`, `query.bibliographic`, and
  `updated-by` (Retraction Watch data).
- OpenAlex API, https://docs.openalex.org — work search and `is_retracted`.
- DOI Handle API, https://doi.org/api/handles/ — whether a DOI is registered with any agency.
- DataCite REST API, https://support.datacite.org/docs/api — metadata for DataCite DOIs.
- Europe PMC REST API, https://europepmc.org/RestfulWebService — open-access full text.
