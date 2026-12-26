---
name: dbgap
description: Find controlled-access human cohorts in the dbGaP study catalogue by disease, cohort name or assay, and build a table on disk of accessions, versions, study design, subject counts, consent codes and their data use limitations, and the access policy. Delivers study metadata only — the individual-level genotypes and phenotypes stay behind an application this skill cannot make.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.2.1
tags: [dbgap, controlled-access, gwas, human-genetics, public-data]
covers: [dbgap, phs accession, controlled access, data access committee, consent groups, GRU, HMB, data use limitation, data use certification, research use statement, genotype, phenotype, gwas, whole genome sequencing, whole exome sequencing, longitudinal cohort, case-control, aging, InCHIANTI, BLSA, SardiNIA, Framingham, Million Veteran Program, macular degeneration, cataract, Alzheimer disease, frailty, sarcopenia, DNA methylation, serum iron]
papers: [PMID:17898773, PMID:24297256, PMID:11129752, PMID:19880490, PMID:19303062, PMID:10588299]
access: [open, controlled]
datasets: [https://ftp.ncbi.nlm.nih.gov/dbgap/studies/phs000215/phs000215.v2.p1/GapExchange_phs000215.v2.p1.xml, https://ftp.ncbi.nlm.nih.gov/dbgap/studies/phs000001/phs000001.v3.p1/pheno_variable_summaries/phs000001.v3.pht002477.v1.p1.AREDS_Subject.var_report.xml]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-18
  against: dbGaP public study tree read 2026-12-18 (3491 study directories, 3419 catalogued) / dbGaP FHIR API x1, FHIR 4.0.1 / dbGaPEx2.1.5 exchange schema / E-utilities esearch and einfo JSON 0.3 against db=gap, dbbuild Build240920-0910m.1 / Python 3.14.6, standard library only / curl 8.7.1 / every block run against live NCBI, and the failure paths exercised with injected 404, 429, 500, 503, HTTP-200 error pages, off-origin redirects, paged and malformed Bundles; all 17 assertions in Try it mutation-tested / 24 studies — phs000001 phs000007 phs000200 phs000215 phs000280 phs000286 phs000313 phs000338 phs000342 phs000363 phs000401 phs000424 phs000853 phs001157 phs001290 phs001489 phs001672 phs002938 phs003738 phs004081 phs004526 phs004576 phs004771 and a nonexistent phs
  executed: 9
  unverified: 0
---
# dbGaP — the NCBI Database of Genotypes and Phenotypes

dbGaP holds individual-level human genotype and phenotype data — GWAS arrays, exomes,
genomes, methylation, and the deep phenotype tables that go with them — from 3,491 studies
with a public directory as of 2026-12-18. The individual-level files sit behind a written
application to a Data Access Committee. Aggregate genomic summary results are treated
separately by NIH policy and are not always gated the same way, but a study can be marked
GSR-restricted and some are, so do not assume either way from the accession.

**What this skill gets you is a catalogue, not data.** It reads the public study metadata
and puts a table on disk — what each study is, how many subjects, which consent groups
exist and what each one permits, which committee decides, and what an application would
commit you to. That is enough to decide whether a study can answer your question before
anyone spends a month on paperwork.

**This skill cannot obtain access and does not promise it.** It never requests a
controlled file. The application is made by a named person at an institution, and the
attestations in it are theirs — see *Requesting access* at the end for where the line sits.

**Read the consent groups before you read anything about applying.** The binding
constraint on a dbGaP study is almost never the committee; it is the consent the subjects
signed. A study consented for eye disease only cannot answer a question about metabolism
*after* access is granted. Getting that ordering backwards is how somebody spends three
months to reach data that was never eligible.

## Do not start with E-utilities — it lies quietly

dbGaP **is** an E-utilities database: `db=gap` is served, carries 43 searchable fields, and
`study[DISC]` narrows a search to studies rather than the datasets, variables, documents and
analyses a bare term matches. What makes it worth its own section is that the index **lags the
public study tree**. A search returns **HTTP 200** and a plausible list that silently omits
studies whose directories are live, and nothing in the response says so.

```bash
set -euo pipefail
EU=https://eutils.ncbi.nlm.nih.gov/entrez/eutils

# Every failure below arrives with a body that parses into something, so the status and the
# body both have to be read. `eu` hands back a body only for HTTP 200 and fails loudly
# otherwise; `n_of` reads a count only when the response carries one, and names the failure
# when it does not. Nothing here may turn a 404, a 429 or an error page into a zero.
eu() {                                      # eu '<fcgi>?<query>'
  sleep 0.4
  local tmp code
  tmp=$(mktemp)
  code=$(curl -sS --max-time 120 -o "$tmp" -w '%{http_code}' "$EU/$1") \
    || { rm -f "$tmp"; echo "REQUEST FAILED: no response from $EU/$1" >&2; return 1; }
  if [ "$code" != 200 ]; then
    { echo "REQUEST FAILED: HTTP $code from $1 — a transport failure, not an empty result:"
      head -c 120 "$tmp"; echo; } >&2
    rm -f "$tmp"; return 1
  fi
  cat "$tmp"; rm -f "$tmp"
}

# Four distinct outcomes, and only the first two are answers. A missing `esearchresult` (the
# 429 shape), an `ERROR` key (a wrong db name) and a body that is not JSON all exit non-zero.
n_of() { python3 -c '
import json, sys
try:
    d = json.load(sys.stdin)
except ValueError as e:
    sys.exit("REQUEST FAILED: body is not JSON (%s)" % e)
r = d.get("esearchresult")
if r is None:
    sys.exit("REQUEST FAILED: no esearchresult key; error=%r" % (d.get("error"),))
if "ERROR" in r:
    sys.exit("REQUEST FAILED: %s" % r["ERROR"])
el = r.get("errorlist") or {}
unmatched = (el.get("phrasesnotfound") or []) + (el.get("fieldsnotfound") or [])
if unmatched:
    print("%s hits, NOTHING MATCHED %s" % (r["count"], unmatched))
else:
    print(r["count"])
'; }

# `gap` IS served. einfo reports the index size, the build it was made from, and the fields.
eu "einfo.fcgi?db=gap&retmode=json" | python3 -c '
import json, sys
try:
    d = json.load(sys.stdin)["einforesult"]["dbinfo"]
except (ValueError, KeyError) as e:
    sys.exit("REQUEST FAILED: einfo body carries no dbinfo (%r)" % (e,))
d = d[0] if isinstance(d, list) else d
print("db=gap:", d["count"], "records, dbbuild", d["dbbuild"], "/ lastupdate",
      d["lastupdate"], "-", len(d["fieldlist"]), "fields")
'

# A bare term search mixes object types; the Discriminator field restricts it to studies.
# Assign first, then echo: a failing n_of inside an echo argument leaves echo's exit status 0.
N=$(eu "esearch.fcgi?db=gap&term=aging&retmode=json&retmax=0" | n_of)
echo "aging: $N records of every object type"
N=$(eu "esearch.fcgi?db=gap&term=aging+AND+study%5BDISC%5D&retmode=json&retmax=0" | n_of)
echo "aging AND study[DISC]: $N studies"

# How much of the catalogue the index holds at all: every study record in db=gap, against
# the number of study directories the tree publishes.
INDEXED=$(eu "esearch.fcgi?db=gap&term=study%5BDISC%5D&retmode=json&retmax=0" | n_of)
# The tree count is read out of a body, so the body has to be the index it claims to be —
# otherwise a maintenance page contributes a confident 0. `grep` is not a parser: this checks
# the title and the parent anchor, which is weaker than the Python blocks' check and cannot
# see markup smuggled inside a comment or CDATA. Where that matters, use the Python route.
IDX=$(curl -sS --fail --max-time 120 "https://ftp.ncbi.nlm.nih.gov/dbgap/studies/")
grep -q '<title>Index of /dbgap/studies</title>' <<<"$IDX" \
  && grep -qF '"/dbgap/">Parent Directory</a>' <<<"$IDX" \
  || { echo "/dbgap/studies/: answered, but is not the index of that path" >&2; exit 1; }
TREE=$(grep -oE 'href="phs[0-9]{6}"' <<<"$IDX" | sort -u | wc -l | tr -d ' ')
[ "$TREE" -gt 0 ] || { echo "/dbgap/studies/: the index names no study at all" >&2; exit 1; }
echo "study[DISC]: $INDEXED study records indexed, against $TREE study directories on the tree"

# The quiet failure named: studies live on the tree that the index has never heard of.
for ACC in phs001290 phs004081; do
  N=$(eu "esearch.fcgi?db=gap&term=$ACC%5BSTID%5D&retmode=json&retmax=0" | n_of)
  CODE=$(curl -sS --max-time 120 -o /dev/null -w '%{http_code}' \
    "https://ftp.ncbi.nlm.nih.gov/dbgap/studies/$ACC/")
  [ "$CODE" = 200 ] || { echo "tree request for $ACC failed: HTTP $CODE" >&2; exit 1; }
  echo "$ACC: indexed=$N  tree=HTTP $CODE"
done

# A wrong FIELD name: HTTP 200, zero hits, and the complaint is in errorlist, not ERROR.
N=$(eu "esearch.fcgi?db=gap&term=aging+AND+study%5BFILT%5D&retmode=json&retmax=0" | n_of)
echo "aging AND study[FILT]: $N"

# A wrong DATABASE name: HTTP 200 with the error in the body. n_of has to refuse this one,
# and refuse it FOR THE RIGHT REASON. A control that only has to fail is satisfied by the
# request falling over: a 503 or an HTML error page here never reaches the ERROR check at
# all, so the text of the refusal is what gets asserted, not merely its exit status.
if MSG=$(eu "esearch.fcgi?db=notadb&term=aging&retmode=json" | n_of 2>&1); then
  echo "db=notadb: ACCEPTED \"$MSG\" — the ERROR check is not firing" >&2; exit 1
fi
case "$MSG" in
  *"Invalid db name"*) echo "db=notadb: $MSG" ;;
  *) echo "db=notadb: refused, but for the WRONG REASON — the ERROR check was never"\
          "reached: $MSG" >&2; exit 1 ;;
esac
```

Run 2026-12-18:

```
db=gap: 363717 records, dbbuild Build240920-0910m.1 / lastupdate 2024/09/20 09:36 - 43 fields
aging: 22585 records of every object type
aging AND study[DISC]: 95 studies
study[DISC]: 1406 study records indexed, against 3491 study directories on the tree
phs001290: indexed=0 hits, NOTHING MATCHED ['phs001290[STID]']  tree=HTTP 200
phs004081: indexed=0 hits, NOTHING MATCHED ['phs004081[STID]']  tree=HTTP 200
aging AND study[FILT]: 0 hits, NOTHING MATCHED ['study[FILT]']
db=notadb: REQUEST FAILED: Invalid db name specified: notadb
```

Read `dbbuild` first. It is the field that dates the index: `Build240920-0910m.1`, a
September 2024 build, matching a `lastupdate` of `2024/09/20 09:36`. `lastupdate` on its own
says when NCBI last updated the database, which is a different statement; the two together
say the index was built then. They do **not** by themselves establish that every later
release is missing — that is a claim about studies, and it needs to be measured on studies.

So measure it. `study[DISC]` returns **1,406** study records, and the tree publishes
**3,491** study directories; those two counts are over different things and on their own
imply nothing about which studies overlap. The overlap itself is one query per hundred
accessions, because `errorlist.phrasesnotfound` names exactly the terms that matched
nothing: ask `phs000001[STID] OR phs000002[STID] OR …` in batches of 100 and read the misses
off the response. Asked that way on 2026-12-18 about all 3,491 directories, **1,271 were in
the index and 2,220 were not** — so `db=gap` holds a little over a third of the studies whose
directories are live. That it holds 1,406 study records while matching only 1,271 of those
directories also says some of its records are for studies the tree does not carry, which is
what you would expect of child studies.

**Two things have to be true for that method to mean anything, and both were checked rather
than assumed.** `errorlist.phrasesnotfound` has to enumerate *every* unmatched term rather
than a truncated sample, or the present count is inflated: a batch of 100 accessions known
absent returned 100 phrases, a batch of 100 known present returned none, and a deliberate
50/50 batch returned exactly 50. And the terms have to be counted over the same population as
the 1,406: `[STID]` matches any object type, so the whole sweep was repeated as
`(... OR ...) AND study[DISC]` and returned the identical 1,271 and 2,220 — every accession
this index matches at all, it matches as a study. Treat the study tree below as the catalogue, and
`db=gap` as a text search
over part of it that you then confirm against the tree. `phs001290` and `phs004081` are two
of the 2,220: both have a live directory and neither phrase matches anything in the index.

The shapes around that are worth knowing, because the same request hides five different
failures and four of them look like an empty result. A wrong **database** name puts an `ERROR`
key in the body of a 200. A wrong **field** name, and an accession the index has never seen,
both return `count: 0` with the phrase in `errorlist.phrasesnotfound` and no `ERROR` key at
all — which is why the block prints `NOTHING MATCHED` rather than a bare zero: `0` is a
statement about dbGaP, and `phrasesnotfound` is a statement about the query. Over three
requests a second without an API key you get **HTTP 429** whose body is
`{"error":"API rate limit exceeded"}` and carries no `esearchresult` key, which is why the
block paces itself and reads the count defensively — a bare `d["esearchresult"]["count"]`
raises `KeyError` on the fourth rapid call, intermittently, which is the worst way to find out.
A 404, 500 or 503 arrives as an HTML page that is not JSON at all. And a correct query against
a stale index returns none of those. **Whenever an NCBI JSON response could be empty, check the
HTTP status, check `ERROR` and `errorlist`, and check the key you are about to index exists at
all, before you trust the absence of results** — that is a house pattern, not a dbGaP quirk.

The block's own structure is part of that pattern and is worth copying. `set -euo pipefail`
plus an assignment on its own line is what makes a failed request stop the script: write
`echo "aging: $(eu … | n_of)"` instead and `echo` succeeds whatever the substitution did,
so a rate-limited run prints a blank count and exits 0. Checking HTTP status as well as body
matters for the same reason — injected 404, 429, 500 and 503 responses each make this block
stop at the first request with `REQUEST FAILED: HTTP <code>`, where the earlier version of it
printed every count as `0`.

Two adjacent routes are also worth knowing:

- `db=bioproject` indexes many dbGaP studies and its records carry the `phs` accession, so
  a free-text search there is a decent way in when you only have a cohort's name.
- `db=pubmed` resolves the PMIDs a study lists (used below to confirm what a study is).


## The public study tree

The reliable, account-free route is plain HTTPS over the study directory tree.

```
https://ftp.ncbi.nlm.nih.gov/dbgap/studies/                                  all studies
https://ftp.ncbi.nlm.nih.gov/dbgap/studies/<phs>/                            its versions
https://ftp.ncbi.nlm.nih.gov/dbgap/studies/<phs>/<phs.vN.pM>/GapExchange_<phs.vN.pM>.xml
```

`GapExchange_*.xml` is the study's own metadata document, validated against the
`dbGaPEx2.1.5` schema published beside it. Alongside it, all public:

| sibling | what is in it |
|---|---|
| `pheno_variable_summaries/` | one `data_dict.xml` + one `var_report.xml` per dataset — variable names, definitions, and **N per consent group** |
| `manifest/` | a study report PDF, and one file manifest **per consent group** |
| `documents/` | a zip of the study's own documents, named by `phd` id — 48 files for `phs000001` (26 questionnaires, 11 protocols, 6 administration, 2 study descriptions, plus policy, analysis and QC). The XML's `Documents` block is what tells you which `phd` is which |
| `release_notes/` | what changed between versions |

Nothing in any of those is individual-level data. The individual-level files are not on
this tree at all.

**A study can be a child of another study, and the tree files it under the parent.**
The catalogue reports this as `NumSubStudies` — Framingham `phs000007` has 14, WHI
`phs000200` has 10, ARIC `phs000280` 9, Jackson Heart `phs000286` 8. Once a study is a
child, its own directory stops being maintained: the child gets **no `GapExchange` of its
own at all**, and its `data_dict` and `var_report` files move into the parent's
`pheno_variable_summaries/`, filenames keeping the child's accession.
`phs000007.v36.p17/pheno_variable_summaries/` holds 1,190 XML files: 1,141 named for the
parent and 49 named for twelve of its children, among them
`phs000342.v24.pht004418.v8.p17.Framingham_SHARe_Subject_Phenotypes.var_report.xml` —
child accession, parent directory. The child accessions appear in the parent's free-text
description and nowhere in any element you can parse, so there is no reliable way to
enumerate children from the XML; `NumSubStudies` tells you how many to expect, and the
filenames under `pheno_variable_summaries/` tell you which. Read only the parent and you
miss the children; go looking for a child on its own and, eleven times out of fourteen for
Framingham, there is nothing there.

**Two bounds on the code below, stated rather than implied.**

*The guards are duplicated, and duplication is where the gaps appear.* Every block here is
self-contained, because a block that needs another block pasted first is not runnable by copy
and paste. The cost is seven copies of the fetch door and five of the directory helpers, and
the cost is not theoretical: the markup cleaner was once duplicated with one copy out of step,
so comments and scripts were stripped in six blocks and CDATA in six of those — the seventh
let a study link inside CDATA through. If you adapt this page, put the helpers in one module
and import it; if you change one copy here, change all of them and check the count.

*The two `bash` blocks check with `grep`, which is not a parser.* They confirm a directory
listing by its title and its `Parent Directory` anchor, and they cannot see either smuggled
inside an HTML comment or a CDATA section the way the Python `strip_markup` does. Where that
distinction decides something, read the listing from Python.

**One thing to set before running any of the Python below.** Every block here uses
`urllib`, which asks the resolver for an address and connects to the first one it gets. It
has no Happy-Eyeballs fallback, so on a dual-stack host whose IPv6 route to NCBI is
blackholed it sits in `SYN_SENT` for the whole timeout before trying IPv4 — where `curl`,
which does fall back, succeeds in under a second and gives no hint anything is wrong. That
is how this page's own blocks were first observed to hang. If a block stalls with no output,
test the same URL with `curl -4` and `curl -6` before suspecting dbGaP; the runs recorded
below were made with resolution restricted to IPv4 for that reason.

Resolving "the current version of a study" has four traps in it, and all four bite. The
last one is the dangerous one, because the tree answers confidently and is wrong.

```python
import json, posixpath, re, urllib.error, urllib.parse, urllib.request

FHIR_ROOT = "https://dbgap-api.ncbi.nlm.nih.gov/fhir/x1"
FHIR = FHIR_ROOT + "/ResearchStudy/"
FTP_ROOT = "https://ftp.ncbi.nlm.nih.gov/dbgap"
FTP = FTP_ROOT + "/studies"
# Blank means nothing, or nothing that RENDERS. str.strip() drops ASCII and Unicode
# whitespace but keeps U+200B and friends, which show as nothing and would pass as a code.
INVISIBLE = {ord(c): None for c in "\u200b\u200c\u200d\u2060\ufeff"}
blank = lambda v: v is None or not str(v).translate(INVISIBLE).strip()

def absolutise(url, root):
    """A protocol-relative `//host/path` inherits the scheme of the page that linked it. Fix
    it up HERE, once, so the same string is what gets checked and what gets sent: validating
    `//host/...` and then handing it to urllib raises ValueError instead of a diagnostic."""
    return urllib.parse.urlsplit(root).scheme + ":" + url if url.startswith("//") else url

def origin(url):
    """(scheme, host, port), case-folded, with the default port made explicit. Comparing URL
    strings instead refuses `HTTPS://FTP...` and `...:443/...` although the origin is
    identical. Userinfo is refused whether or not it is empty, and so is an explicit port 0:
    neither belongs in a URL this page sends, and both otherwise reach the transport."""
    u = urllib.parse.urlsplit(url)
    if "@" in u.netloc:
        raise RuntimeError(f"URL carries userinfo: {url}")
    try:
        port = u.port
    except ValueError as e:
        raise RuntimeError(f"URL has an unusable port: {url} ({e})") from None
    if port == 0:
        raise RuntimeError(f"URL names port 0: {url}")
    scheme, host = (u.scheme or "").lower(), (u.hostname or "").lower().rstrip(".")
    port = port or {"http": 80, "https": 443}.get(scheme)
    if not scheme or not host or port is None:
        raise RuntimeError(f"URL has no usable origin: {url}")
    return scheme, host, port

def within(url, root):
    """Same origin as `root`, and a path still under the root's once PERCENT-DECODED and
    then normalised. Order matters: `%2e%2e%2f` is `../` to the server and opaque to
    normpath, so normalising first leaves the escape intact and the comparison meaningless."""
    url = absolutise(url, root)
    if origin(url) != origin(root):
        return False
    norm = lambda p: posixpath.normpath(urllib.parse.unquote(p or "/"))
    base = norm(urllib.parse.urlsplit(root).path)
    got = norm(urllib.parse.urlsplit(url).path)
    return got == base or got.startswith(base.rstrip("/") + "/")

def opener_for(root):
    """urllib follows 301/302/303/307 on its own, so checking the URL you SEND does not
    constrain the URL you END UP AT. Pinned per service: a FHIR request may not be redirected
    onto the FTP tree either, and an intermediate foreign hop is refused even when the chain
    would come back."""
    class Pinned(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            if not within(newurl, root):
                raise RuntimeError(f"redirect leaves {root}: {newurl}")
            return super().redirect_request(req, fp, code, msg, headers, newurl)
    return urllib.request.build_opener(Pinned)

FHIR_OPENER, TREE_OPENER = opener_for(FHIR_ROOT), opener_for(FTP_ROOT)

def fetch(url, root, opener, budget=None, timeout=240, method="GET"):
    """The one door, for BOTH services. A server gets three chances to choose what you fetch
    — the URL it hands you, the Location it answers with, and the URL the body came from — so
    all three are checked, and the request budget is charged here, which is what makes a
    retry cost what a page costs. Enumerating the mechanisms inside one subsystem is not the
    same as enumerating the subsystems: this door exists because the FHIR path had one and
    the FTP path had ten unguarded calls.
    """
    if budget is not None:
        budget[0] += 1
        if budget[0] > 50:
            raise RuntimeError("paging exceeded 50 HTTP requests, retries included")
    url = absolutise(url, root)
    if not within(url, root):
        raise RuntimeError(f"refusing to fetch {url}: outside {root}")
    with opener.open(urllib.request.Request(url, method=method), timeout=timeout) as r:
        body, final = r.read(), r.geturl()
    if not within(final, root):
        raise RuntimeError(f"body came from {final}, outside {root}")
    return body

catalogue_get = lambda url, budget, timeout=240: fetch(url, FHIR_ROOT, FHIR_OPENER,
                                                      budget, timeout)
tree_get = lambda url, timeout=180, method="GET": fetch(url, FTP_ROOT, TREE_OPENER,
                                                        None, timeout, method)

def next_link(doc):
    """The one `next` URL, or None. Two of them is undecidable; a url that is missing, not a
    string, or blank is a malformed Bundle, not the end of the results."""
    nxt = [l for l in (doc.get("link") or []) if l.get("relation") == "next"]
    if not nxt:
        return None
    if len(nxt) > 1:
        raise RuntimeError(f"Bundle carries {len(nxt)} `next` links; which one continues the "
                           f"walk is not decidable")
    u = nxt[0].get("url")
    if not isinstance(u, str) or blank(u):
        raise RuntimeError(f"`next` carries {u!r} as its url, which is not a URL")
    return u.strip()

def bundle_entries(doc):
    """The entry list of a searchset Bundle. `entry` must BE a list: `{}` is falsy, so
    `doc.get("entry") or []` reads a malformed Bundle as an empty result."""
    if doc.get("resourceType") != "Bundle" or doc.get("type") != "searchset":
        raise RuntimeError(f"catalogue returned resourceType={doc.get('resourceType')!r} "
                           f"type={doc.get('type')!r}, not a searchset Bundle")
    t = doc.get("total")
    if isinstance(t, bool) or not isinstance(t, int) or t < 0:
        raise RuntimeError(f"catalogue Bundle declares total={t!r}, which is not a count")
    e = doc.get("entry", [])
    if not isinstance(e, list):
        raise RuntimeError(f"catalogue Bundle carries entry={e!r}, which is not a list")
    return t, e
vnum = lambda acc: tuple(int(n) for n in re.search(r"\.v(\d+)\.p(\d+)", acc).groups())

FTP_HOST = "ftp.ncbi.nlm.nih.gov"
# `href`, not `data-href`: `[^>]*?href` matches the tail of any attribute ending in href,
# which is how a data-href came to be read as a link.
HREF = re.compile(r"""<a\s[^>]*?(?<![-\w])href\s*=\s*["']([^"']*)["']""", re.I)
PARENT_ANCHOR = re.compile(r"""<a\s[^>]*?(?<![-\w])href\s*=\s*["']([^"']*)["'][^>]*>"""
                           r"\s*Parent\s+Directory\s*</a>", re.I)

def strip_markup(html):
    """Comments, scripts AND CDATA out before anything is matched. Each of the three carries
    text that is not markup, and each was used to smuggle the expected anchor or a study
    link past a substring test."""
    html = re.sub(r"<!--.*?-->", "", html, flags=re.S)
    html = re.sub(r"<!\[CDATA\[.*?\]\]>", "", html, flags=re.S)
    return re.sub(r"<script\b.*?</script\s*>", "", html, flags=re.S | re.I)

def anchor_path(href):
    """The path an href points at, or None when it points at another host. A same-host
    protocol-relative `//host/path` inherits the scheme and is a real link; refusing it
    along with a foreign one is a false alarm."""
    if href.startswith("//"):
        href = "https:" + href
    u = urllib.parse.urlsplit(href)
    if u.netloc and (u.hostname or "").lower() != FTP_HOST:
        return None
    return u.path

def names_in(html):
    """The hrefs that name something IN this directory. Apache writes bare file names, so an
    href with a slash or a scheme points elsewhere and is not this directory's contents —
    counting those lets a body claim to be this index while listing a sibling's files."""
    return [h for h in HREF.findall(html) if "/" not in h and ":" not in h]

def identify(html, path):
    """Prove the body IS the index of `path`, or raise. The parent anchor is PARSED, because
    `<A HREF='...' class=x>` is valid markup and refusing it is a false alarm; and the body
    must NAME this path, because every sibling of a directory shares its parent anchor."""
    if not any(anchor_path(h) == path.rsplit("/", 1)[0] + "/" for h in PARENT_ANCHOR.findall(html)):
        raise RuntimeError(f"{path}/: HTTP 200, but no Parent Directory anchor pointing at "
                           f"this path's parent — an error page must not be read as an "
                           f"empty directory")
    if not re.search(r"<title>\s*Index of " + re.escape(path) + r"\s*</title>", html, re.I):
        raise RuntimeError(f"{path}/: HTTP 200 and an index of some other directory — the "
                           f"body does not name {path}")

def listing(path, timeout=60):
    """The Apache index for exactly `path`, comments removed, or a raised error.

    A maintenance page, a proxy error and a redirect all arrive as HTTP 200 carrying HTML in
    which no href matches, and "no href matched" is indistinguishable from "the directory is
    empty" — a conclusion several checks on this page act on. Two things make this more than
    a title test. Comments are stripped first, because a maintenance page carrying the
    expected markup inside `<!-- -->` satisfies any substring check. And what is required is
    the `Parent Directory` anchor whose href is this path's parent, which Apache emits on
    every index here and an error page has no reason to carry. Do not require a file to be
    present: an empty directory is a real answer, and `phs000342` is one.
    """
    html = tree_get(f"https://ftp.ncbi.nlm.nih.gov{path}/", timeout).decode("utf-8", "replace")
    html = strip_markup(html)
    identify(html, path)
    return html

def versions(phs):
    """Every version directory on the tree, oldest first. Sort NUMERICALLY, not as strings."""
    # Inside a study directory the hrefs DO have a trailing slash. At /dbgap/studies/ they do NOT.
    vs = set(re.findall(r'href="' + phs + r'\.v(\d+)\.p(\d+)/"', listing(f"/dbgap/studies/{phs}")))
    return [f"{phs}.v{v}.p{p}" for v, p in sorted(vs, key=lambda t: (int(t[0]), int(t[1])))]

def catalogue_entries(url):
    """Every entry of a searchset Bundle, following `next` to the last page.

    `total` is the number of matches across ALL pages, not the number in this one, so
    `len(entry) == total` is an invariant only once paging is exhausted. A first page
    declaring `total: 2`, carrying one entry and a `next` link is well formed and truthful;
    read it as the whole answer and the study on page two comes back as "no catalogue
    record" — the value that switches OFF every stale-tree guard on this page. That is not
    a hypothetical: `_count=100` with 200 accessions returns `total: 192`, 100 entries and a
    `next` link, measured 2026-12-18. Anything that is not a searchset Bundle raises, and so
    does a `total` that is not a count — `total: false` passes `isinstance(t, int)`, because
    in Python `bool` is a subclass of `int`.
    """
    entries, by_id, seen, total, budget = [], {}, set(), None, [0]
    while url:
        if url in seen:
            raise RuntimeError(f"catalogue `next` link repeats: {url}")
        seen.add(url)
        doc = json.loads(catalogue_get(url, budget).decode("iso-8859-1"))
        t, page = bundle_entries(doc)
        if total is None:
            total = t
        elif t != total:
            raise RuntimeError(f"catalogue changed total from {total} to {t} "
                               f"between pages; the walk cannot be reconciled")
        for e in page:
            r = e.get("resource") or {}
            if r.get("resourceType") != "ResearchStudy":
                raise RuntimeError(f"Bundle carries a {r.get('resourceType')!r} "
                                   f"entry; this reader interprets ResearchStudy "
                                   f"and nothing else")
            rid = r.get("id")
            if rid in by_id:
                # FHIR paging may repeat an entry across pages. An identical repeat is
                # that; a DIFFERENT record under one accession is a catalogue that
                # cannot say which release is current, and is refused.
                if by_id[rid] != r:
                    raise RuntimeError(f"{rid}: two different records for one "
                                       f"accession; which is current cannot be "
                                       f"decided from the Bundle")
                continue
            by_id[rid] = r
            entries.append(e)
        if len(entries) > total:
            raise RuntimeError(f"catalogue declares total={total} and has returned "
                               f"{len(entries)} entries")
        url = next_link(doc)
    if len(entries) != total:
        raise RuntimeError(f"catalogue declares total={total} and delivered {len(entries)} "
                           f"entries with no further `next` link")
    return entries

def declared_accession(phs):
    """The accession dbGaP's own catalogue calls current, or None when the catalogue really
    has no record for it. `_id` takes the BARE phs id — hand it `phs000401.v19.p17` and you
    get HTTP 200 with an empty Bundle."""
    entries = catalogue_entries(FHIR + "?_id=" + phs)
    if not entries:
        return None                               # a checked absence, not a failed request
    # A record with no identifier, and a record carrying another study's accession, both
    # reach a `.get` chain as None or as the wrong answer. Neither is an absent study.
    acc = (entries[0].get("resource", {}).get("identifier") or [{}])[0].get("value")
    if blank(acc) or acc.split(".")[0] != phs:
        raise RuntimeError(f"{phs}: catalogue record carries accession {acc!r}, "
                           f"which is not this study's")
    return acc

def metadata_url(phs, vs=None):
    """Newest GapExchange file on the tree, refused unless the tree is actually current.

    Two separate things go wrong. The newest version directory does not always hold a
    GapExchange file — some hold only release_notes/ — so walk backwards. And the tree
    does not always have the newest release at all: once a study becomes a child of a
    parent study, dbGaP stops updating its own directory and files later versions under
    the parent's accession. The tree keeps answering, twenty-three versions out of date.
    """
    want = declared_accession(phs)
    vs = versions(phs) if vs is None else vs
    if not vs:
        raise LookupError(f"{phs}: no version directory on the tree; dbGaP declares {want}")
    # Dozens of studies have a tree directory and NO record in the FHIR catalogue. Treating
    # that as "stale" tells a reader to go read a parent study that does not exist. Use the
    # tree — and say WHICH surface was silent, because dbGaP's own study page may still
    # declare a newer release than the file you end up reading. Such a study still gets the
    # walk-back below: phs001672 has a v14.p1 directory holding no GapExchange file.
    if want is not None and vnum(vs[-1]) < vnum(want):
        raise LookupError(f"{phs}: tree stops at {vs[-1]}, dbGaP declares {want} — "
                          f"the current release is filed under the parent study")
    for ver in reversed(vs):
        url = f"{FTP}/{phs}/{ver}/GapExchange_{ver}.xml"
        try:
            tree_get(url, 60, method="HEAD")
            if want is None:
                return ver, url, "(no record in the FHIR catalogue; read from the tree)"
            return ver, url, "" if ver == want else f"(read from {ver}; declared {want})"
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise
    raise LookupError(f"{phs}: no GapExchange XML in any version directory")

for phs in ["phs000215", "phs000424", "phs001672", "phs000401", "phs000342"]:
    vs = versions(phs)
    try:
        ver, url, note = metadata_url(phs, vs)
        print(f"{phs}  {len(vs):>2} version dirs -> {ver:<20} {note}")
    except LookupError as e:
        print(f"{phs}  {len(vs):>2} version dirs -> REFUSED: {e}")
```

Run 2026-12-18:

```
phs000215   2 version dirs -> phs000215.v2.p1      
phs000424  11 version dirs -> phs000424.v11.p2     
phs001672  14 version dirs -> phs001672.v13.p1     (no record in the FHIR catalogue; read from the tree)
phs000401   1 version dirs -> REFUSED: phs000401: tree stops at phs000401.v1.p1, dbGaP declares phs000401.v19.p17 — the current release is filed under the parent study
phs000342   0 version dirs -> REFUSED: phs000342: no version directory on the tree; dbGaP declares phs000342.v24.p17
```

- **`phs000424` proves the sort.** Sorted as strings, `v11` lands before `v2` and you
  silently analyse a decade-old release.
- **`phs001672` proves the walk-back, and now the missing-record path too.**
  `phs001672.v14.p1/` exists and contains only `release_notes/`, so the metadata you want is
  in `v13.p1`. The FHIR catalogue also returns `total: 0` for this study, so
  `declared_accession` is `None` and that route has nothing to cross-check the tree against,
  while the walk-back still has to run. **`None` here means absent from the catalogue API, not
  absent from dbGaP**, and the note the function returns says which: dbGaP's own study page at
  `https://www.ncbi.nlm.nih.gov/projects/gap/cgi-bin/study.cgi?study_id=phs001672` still
  prints `dbGaP Study Accession: phs001672.v14.p1`, one release ahead of the `v13.p1` XML the
  walk-back returns. That page is HTML meant for a person and has no stable parse, so it is not
  a route to build on; it is the page to check before reporting a study as uncatalogued.
- **The trailing slash differs by level.** At `/dbgap/studies/` the links are
  `phs000001` with no slash; inside a study they are `phs000001.v3.p1/` with one. A single
  regex for both finds nothing at one of the two levels.
- **`phs000401` and `phs000342` prove the cross-check, and this is the one that bites
  hardest.** Both are child studies of Framingham (`phs000007`). `phs000401`'s directory
  stops at `v1.p1` while dbGaP declares `v19.p17`; `phs000342` has no version directory
  at all — only `analyses/` — while dbGaP declares `v24.p17`. The current material for
  both is filed under the parent's accession, and 11 of Framingham's 14 children return
  HTTP 404 on the tree. Without the `declared_accession` check, `phs000401`
  returns a 2011 record reading `GRU` and `NPU` for a study dbGaP now publishes as
  `HMB-IRB-MDS` and `HMB-IRB-NPU-MDS` — you would be told any research use is permitted on a
  study now restricted to health, medical and biomedical purposes, which excludes exactly the
  population-origins and ancestry work `GRU` would have allowed.
  **The IRB requirement is not what changed**, and reading it off the code letters is the
  mistake this section warns against: the 2011 record already carries `IrbRequired` and states
  in prose that "full or expedited IRB approval is required for data access" for both groups.
  The drift is in what the data may be used *for*, not in whether an IRB signs off.

The tree can also be **ahead** of the catalogue — 14 studies were, on the same sweep — which is harmless for reading metadata but means a declared subject count can belong to an older release than the var_report you just parsed. That is one of the three ways the subject-count check fails.

Swept across all 3,216 catalogued studies on 2026-08-18: the tree's newest version
disagrees with the declared accession for **44 studies**, is *behind* it for **30**, and
**4** more have no version directory at all. Twenty-eight of those 34 answer silently
with a stale record, and on **20 of the 28 the consent codes have since changed** —
`phs000090` reads `GRU` on the tree against `HMB-IRB-NPU-MDS` / `DS-CVD-IRB-NPU-MDS`
declared, `phs000462` reads `DAR` against `DS-DIAB-IRB-RD`, `phs000140` reads `T2D`
against `DS-T2D-IRB-RD`. One extra catalogue call per study is what stands between you
and a triage note that is confidently wrong about who may use the data.

One more file will tempt you and should not: `Studies_Table_Of_Contents.xml` at the root of
the tree is **not** a study catalogue. It is a listing of every file on the whole dbGaP FTP
tree — 223 MB on 2026-08-17, with no study names in it. The `.zip` beside it is not a
compressed copy of the same thing either; on 2026-08-17 the XML was rebuilt that morning
and the zip was nine months old. Use the directory index instead.

## Triage — what may this data be used for

This is the section that decides whether an application is worth making, and it comes
first for that reason.

Every dbGaP study is split into one or more **consent groups**. A group is a set of
subjects whose consent form permits a particular class of research, and it is the unit
you apply for — not the study. The codes follow a grammar:

```
ROOT [ -DISEASE ] [ -MODIFIER ]...
```

Roots seen across the catalogue on 2026-12-18, with the number of consent groups carrying
each and the gloss taken from a real `UseLimitation` string rather than from memory:

| root | groups | what its own text says |
|---|---|---|
| `GRU` | 1998 | general research purposes |
| `DS` | 1277 | disease-specific; a disease token follows — `DS-CA`, `DS-BRCA`, `DS-T2D`, `DS-STK`, `DS-CRM` (cancer research and methods), `DS-OH` (oral health) |
| `HMB` | 984 | "limited to health/medical/biomedical purposes, does not include the study of population origins or ancestry" |
| `EA` | 121 | "Exchange Area" — a study-specific group; the terms exist only in that study's text |
| `CADM` | 25 | "Research related to adult diseases and methods" |
| `HMP` | 14 | "may be used only for studies related to the human microbiome" |
| `NRUP` | — | subjects who did not consent, present for pedigree structure or as genotype controls; never applied for |

**What counts as a missing code, throughout this page.** A code is absent when it is `None`,
when it is empty, when it is only whitespace, **and when it is only characters that do not
render** — `U+200B` and its relatives pass `str.strip()` untouched and would reach a consent
column as an invisible string. One predicate decides that for every reader here, and
everything that asks "is this missing" goes through it: identifiers, consent codes,
`UseLimitation` strings, and the `next` URL. Checking only `None` and empty is how a blank
code in one place came to hide a real one in the other — a falsy test skipped the fallback
that would have found `GRU`.

and the modifiers that stack on a root, counted on 2026-08-18 and quoted from the studies
they were read out of:

| modifier | groups | what its own text says |
|---|---|---|
| `IRB` | 898 | "Requestor must provide documentation of local IRB approval." |
| `NPU` | 681 | "Use of the data is limited to not-for-profit organizations." |
| `MDS` | 681 | "Use of the data **includes** methods development research (e.g., development of software or algorithms)." |
| `PUB` | 504 | "Requestor agrees to make results of studies using the data available to the larger scientific community." |
| `COL` | 286 | "Requestor must provide a letter of collaboration with the primary study investigator(s)." |
| `GSO` | 174 | "Use of the data is limited to genetic studies only." |

**`MDS` is the one to get right, and it is easy to get backwards.** It looks like a
restriction on methods work and it is the opposite — a *permission*. Verified 2026-08-18
against `phs000007` (`HMB-IRB-MDS`) and `phs001672` (`HMB-MDS`), both of which state that
use "includes methods development research". A triage note that reports `HMB-MDS` as
"no methods development allowed" rejects a study that would in fact have permitted the
work. Guessing from the letters is how that happens.

**Do not read a code and stop.** The authoritative text is the `UseLimitation` string in
the study's own XML and the Data Use Certification behind it, and the interesting terms are
routinely *not* in the code. `phs000007` adds, in prose only, that phenotype-only analyses
are prohibited and that the data may not be used to investigate pedigree structures. That
restriction has no letters in `HMB-IRB-MDS` at all.

Verified 2026-12-18 by sweeping the whole catalogue: **977 distinct consent codes across
3,419 studies**, 2 of which publish no code at all — `phs001157` (Wisconsin Longitudinal
Study on Aging) and `phs003738` (ARIC-BioLINCC) — against 949 across 3,216 studies, 19
of them silent, on 2026-08-18. This is not a short enumeration you can hardcode. On the same
sweep 524 studies carried more than one group and one carried 32. The tail is study-specific
and gets stranger the further out you go — some codes end in the surname of the study's
principal investigator, and their `UseLimitation` requires a documented collaboration with
that person before a request will be considered. Parse the root and the modifiers you
recognise, and treat anything else as "read the text".

Now pull the actual terms for a study:

```python
import json, posixpath, re, urllib.error, urllib.parse, urllib.request, xml.etree.ElementTree as ET

FHIR_ROOT = "https://dbgap-api.ncbi.nlm.nih.gov/fhir/x1"
FHIR = FHIR_ROOT + "/ResearchStudy/"
FTP_ROOT = "https://ftp.ncbi.nlm.nih.gov/dbgap"
FTP = FTP_ROOT + "/studies"
# Blank means nothing, or nothing that RENDERS. str.strip() drops ASCII and Unicode
# whitespace but keeps U+200B and friends, which show as nothing and would pass as a code.
INVISIBLE = {ord(c): None for c in "\u200b\u200c\u200d\u2060\ufeff"}
blank = lambda v: v is None or not str(v).translate(INVISIBLE).strip()

def absolutise(url, root):
    """A protocol-relative `//host/path` inherits the scheme of the page that linked it. Fix
    it up HERE, once, so the same string is what gets checked and what gets sent: validating
    `//host/...` and then handing it to urllib raises ValueError instead of a diagnostic."""
    return urllib.parse.urlsplit(root).scheme + ":" + url if url.startswith("//") else url

def origin(url):
    """(scheme, host, port), case-folded, with the default port made explicit. Comparing URL
    strings instead refuses `HTTPS://FTP...` and `...:443/...` although the origin is
    identical. Userinfo is refused whether or not it is empty, and so is an explicit port 0:
    neither belongs in a URL this page sends, and both otherwise reach the transport."""
    u = urllib.parse.urlsplit(url)
    if "@" in u.netloc:
        raise RuntimeError(f"URL carries userinfo: {url}")
    try:
        port = u.port
    except ValueError as e:
        raise RuntimeError(f"URL has an unusable port: {url} ({e})") from None
    if port == 0:
        raise RuntimeError(f"URL names port 0: {url}")
    scheme, host = (u.scheme or "").lower(), (u.hostname or "").lower().rstrip(".")
    port = port or {"http": 80, "https": 443}.get(scheme)
    if not scheme or not host or port is None:
        raise RuntimeError(f"URL has no usable origin: {url}")
    return scheme, host, port

def within(url, root):
    """Same origin as `root`, and a path still under the root's once PERCENT-DECODED and
    then normalised. Order matters: `%2e%2e%2f` is `../` to the server and opaque to
    normpath, so normalising first leaves the escape intact and the comparison meaningless."""
    url = absolutise(url, root)
    if origin(url) != origin(root):
        return False
    norm = lambda p: posixpath.normpath(urllib.parse.unquote(p or "/"))
    base = norm(urllib.parse.urlsplit(root).path)
    got = norm(urllib.parse.urlsplit(url).path)
    return got == base or got.startswith(base.rstrip("/") + "/")

def opener_for(root):
    """urllib follows 301/302/303/307 on its own, so checking the URL you SEND does not
    constrain the URL you END UP AT. Pinned per service: a FHIR request may not be redirected
    onto the FTP tree either, and an intermediate foreign hop is refused even when the chain
    would come back."""
    class Pinned(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            if not within(newurl, root):
                raise RuntimeError(f"redirect leaves {root}: {newurl}")
            return super().redirect_request(req, fp, code, msg, headers, newurl)
    return urllib.request.build_opener(Pinned)

FHIR_OPENER, TREE_OPENER = opener_for(FHIR_ROOT), opener_for(FTP_ROOT)

def fetch(url, root, opener, budget=None, timeout=240, method="GET"):
    """The one door, for BOTH services. A server gets three chances to choose what you fetch
    — the URL it hands you, the Location it answers with, and the URL the body came from — so
    all three are checked, and the request budget is charged here, which is what makes a
    retry cost what a page costs. Enumerating the mechanisms inside one subsystem is not the
    same as enumerating the subsystems: this door exists because the FHIR path had one and
    the FTP path had ten unguarded calls.
    """
    if budget is not None:
        budget[0] += 1
        if budget[0] > 50:
            raise RuntimeError("paging exceeded 50 HTTP requests, retries included")
    url = absolutise(url, root)
    if not within(url, root):
        raise RuntimeError(f"refusing to fetch {url}: outside {root}")
    with opener.open(urllib.request.Request(url, method=method), timeout=timeout) as r:
        body, final = r.read(), r.geturl()
    if not within(final, root):
        raise RuntimeError(f"body came from {final}, outside {root}")
    return body

catalogue_get = lambda url, budget, timeout=240: fetch(url, FHIR_ROOT, FHIR_OPENER,
                                                      budget, timeout)
tree_get = lambda url, timeout=180, method="GET": fetch(url, FTP_ROOT, TREE_OPENER,
                                                        None, timeout, method)

def next_link(doc):
    """The one `next` URL, or None. Two of them is undecidable; a url that is missing, not a
    string, or blank is a malformed Bundle, not the end of the results."""
    nxt = [l for l in (doc.get("link") or []) if l.get("relation") == "next"]
    if not nxt:
        return None
    if len(nxt) > 1:
        raise RuntimeError(f"Bundle carries {len(nxt)} `next` links; which one continues the "
                           f"walk is not decidable")
    u = nxt[0].get("url")
    if not isinstance(u, str) or blank(u):
        raise RuntimeError(f"`next` carries {u!r} as its url, which is not a URL")
    return u.strip()

def bundle_entries(doc):
    """The entry list of a searchset Bundle. `entry` must BE a list: `{}` is falsy, so
    `doc.get("entry") or []` reads a malformed Bundle as an empty result."""
    if doc.get("resourceType") != "Bundle" or doc.get("type") != "searchset":
        raise RuntimeError(f"catalogue returned resourceType={doc.get('resourceType')!r} "
                           f"type={doc.get('type')!r}, not a searchset Bundle")
    t = doc.get("total")
    if isinstance(t, bool) or not isinstance(t, int) or t < 0:
        raise RuntimeError(f"catalogue Bundle declares total={t!r}, which is not a count")
    e = doc.get("entry", [])
    if not isinstance(e, list):
        raise RuntimeError(f"catalogue Bundle carries entry={e!r}, which is not a list")
    return t, e
vnum = lambda acc: tuple(int(n) for n in re.search(r"\.v(\d+)\.p(\d+)", acc).groups())

FTP_HOST = "ftp.ncbi.nlm.nih.gov"
# `href`, not `data-href`: `[^>]*?href` matches the tail of any attribute ending in href,
# which is how a data-href came to be read as a link.
HREF = re.compile(r"""<a\s[^>]*?(?<![-\w])href\s*=\s*["']([^"']*)["']""", re.I)
PARENT_ANCHOR = re.compile(r"""<a\s[^>]*?(?<![-\w])href\s*=\s*["']([^"']*)["'][^>]*>"""
                           r"\s*Parent\s+Directory\s*</a>", re.I)

def strip_markup(html):
    """Comments, scripts AND CDATA out before anything is matched. Each of the three carries
    text that is not markup, and each was used to smuggle the expected anchor or a study
    link past a substring test."""
    html = re.sub(r"<!--.*?-->", "", html, flags=re.S)
    html = re.sub(r"<!\[CDATA\[.*?\]\]>", "", html, flags=re.S)
    return re.sub(r"<script\b.*?</script\s*>", "", html, flags=re.S | re.I)

def anchor_path(href):
    """The path an href points at, or None when it points at another host. A same-host
    protocol-relative `//host/path` inherits the scheme and is a real link; refusing it
    along with a foreign one is a false alarm."""
    if href.startswith("//"):
        href = "https:" + href
    u = urllib.parse.urlsplit(href)
    if u.netloc and (u.hostname or "").lower() != FTP_HOST:
        return None
    return u.path

def names_in(html):
    """The hrefs that name something IN this directory. Apache writes bare file names, so an
    href with a slash or a scheme points elsewhere and is not this directory's contents —
    counting those lets a body claim to be this index while listing a sibling's files."""
    return [h for h in HREF.findall(html) if "/" not in h and ":" not in h]

def identify(html, path):
    """Prove the body IS the index of `path`, or raise. The parent anchor is PARSED, because
    `<A HREF='...' class=x>` is valid markup and refusing it is a false alarm; and the body
    must NAME this path, because every sibling of a directory shares its parent anchor."""
    if not any(anchor_path(h) == path.rsplit("/", 1)[0] + "/" for h in PARENT_ANCHOR.findall(html)):
        raise RuntimeError(f"{path}/: HTTP 200, but no Parent Directory anchor pointing at "
                           f"this path's parent — an error page must not be read as an "
                           f"empty directory")
    if not re.search(r"<title>\s*Index of " + re.escape(path) + r"\s*</title>", html, re.I):
        raise RuntimeError(f"{path}/: HTTP 200 and an index of some other directory — the "
                           f"body does not name {path}")

def listing(path, timeout=60):
    """As in the previous section: the Apache index for exactly `path`, comments stripped,
    identified by its Parent Directory anchor, or a raised error."""
    html = tree_get(f"https://ftp.ncbi.nlm.nih.gov{path}/", timeout).decode("utf-8", "replace")
    html = strip_markup(html)
    identify(html, path)
    return html

def catalogue_entries(url):
    """As in the previous section: every entry of a searchset Bundle, following `next` to
    the end, with equality between `total` and the entry count asserted once paging is
    exhausted. The validation is the point. A `.get` chain over a malformed body — or over a
    truthful first page that says `total: 2` and carries one — returns no record for the
    study, no-record is what switches off the staleness guard below, and triage then hands
    back the 2011 `GRU` record for a study dbGaP now publishes as `HMB-IRB-MDS`.
    """
    entries, by_id, seen, total, budget = [], {}, set(), None, [0]
    while url:
        if url in seen:
            raise RuntimeError(f"catalogue `next` link repeats: {url}")
        seen.add(url)
        doc = json.loads(catalogue_get(url, budget).decode("iso-8859-1"))
        t, page = bundle_entries(doc)
        if total is None:
            total = t
        elif t != total:
            raise RuntimeError(f"catalogue changed total from {total} to {t} "
                               f"between pages; the walk cannot be reconciled")
        for e in page:
            r = e.get("resource") or {}
            if r.get("resourceType") != "ResearchStudy":
                raise RuntimeError(f"Bundle carries a {r.get('resourceType')!r} "
                                   f"entry; this reader interprets ResearchStudy "
                                   f"and nothing else")
            rid = r.get("id")
            if rid in by_id:
                # FHIR paging may repeat an entry across pages. An identical repeat is
                # that; a DIFFERENT record under one accession is a catalogue that
                # cannot say which release is current, and is refused.
                if by_id[rid] != r:
                    raise RuntimeError(f"{rid}: two different records for one "
                                       f"accession; which is current cannot be "
                                       f"decided from the Bundle")
                continue
            by_id[rid] = r
            entries.append(e)
        if len(entries) > total:
            raise RuntimeError(f"catalogue declares total={total} and has returned "
                               f"{len(entries)} entries")
        url = next_link(doc)
    if len(entries) != total:
        raise RuntimeError(f"catalogue declares total={total} and delivered {len(entries)} "
                           f"entries with no further `next` link")
    return entries

def declared_accession(phs):
    """As in the previous section."""
    entries = catalogue_entries(FHIR + "?_id=" + phs)
    if not entries:
        return None                               # a checked absence, not a failed request
    acc = (entries[0].get("resource", {}).get("identifier") or [{}])[0].get("value")
    if blank(acc) or acc.split(".")[0] != phs:
        raise RuntimeError(f"{phs}: catalogue record carries accession {acc!r}, "
                           f"which is not this study's")
    return acc

def metadata_url(phs):
    """As in the previous section: walk back for the file, and refuse a stale tree."""
    vs = sorted(set(re.findall(r'href="' + phs + r'\.v(\d+)\.p(\d+)/"',
                               listing(f"/dbgap/studies/{phs}"))),
                key=lambda t: (int(t[0]), int(t[1])))
    want = declared_accession(phs)
    if not vs:
        raise LookupError(f"{phs}: no version directory on the tree")
    # want is None only for a study the catalogue genuinely has no record of; a failed
    # request raises inside declared_accession rather than arriving here as None.
    if want is not None and vnum(f"{phs}.v{vs[-1][0]}.p{vs[-1][1]}") < vnum(want):
        raise LookupError(f"{phs}: tree has nothing at or after {want}, which dbGaP "
                          f"declares current — read the parent study instead")
    for v, p in reversed(vs):
        ver = f"{phs}.v{v}.p{p}"
        url = f"{FTP}/{phs}/{ver}/GapExchange_{ver}.xml"
        try:
            tree_get(url, 60, method="HEAD")
            return ver, url
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise
    raise LookupError(f"{phs}: no GapExchange XML in any version directory")

def triage(phs):
    ver, url = metadata_url(phs)
    study = ET.fromstring(tree_get(url)).find(".//Study")
    cfg, aa = study.find("Configuration"), study.find("AuthorizedAccess")

    # Consent groups appear in TWO places and EITHER can be missing. Merge them.
    groups = {}
    for cg in cfg.findall("./ConsentGroups/ConsentGroup"):
        groups[cg.get("groupNum")] = {"code": cg.get("shortName"),
                                      "name": cg.get("longName"), "limit": None, "irb": None}
    for ps in (aa.findall("./ConsentGroups/ParticipantSet") if aa is not None else []):
        g = groups.setdefault(ps.get("groupNum-REF"), {"code": None, "name": None})
        # `or` treats "   " as a value and skips the fallback, so a blank code in one
        # place hides a real one in the other. Fall back on blank, not just on falsy.
        g["code"] = g["code"] if not blank(g["code"]) else ps.findtext("ConsentAbbrev")
        g["limit"] = re.sub(r"\s+", " ", (ps.findtext("UseLimitation") or "").strip()) or None
        g["irb"] = ps.findtext("IrbRequired")

    pol = aa.find("Policy") if aa is not None else None
    return {
        "accession": ver,
        "name": cfg.findtext("StudyNameEntrez"),
        "types": [t.text for t in cfg.findall("./StudyTypes/StudyType")],
        "diseases": [d.get("vocab_term") for d in cfg.findall("./Diseases/Disease")],
        "dac": aa.findtext("./DacInfo/DacFullName") if aa is not None else None,
        "consent": [groups[k] for k in sorted(groups, key=int)],
        "policy": {k: pol.findtext(k) for k in ("YearsUntilRenewal", "WeeksCancelRequest",
                                                "EmbargoLength", "DisplayResearchStatement")}
                  if pol is not None else {},
        "duc": [d.get("FileName") for d in pol.iter("DataUseCertificate")] if pol is not None else [],
        "pmids": sorted({p.get("pmid") for p in cfg.iter("Pubmed") if p.get("pmid")}),
    }

for phs in ["phs000215", "phs000001", "phs001672"]:
    t = triage(phs)
    print(f"\n{t['accession']}  {t['name']}")
    print(f"  design   {', '.join(t['types']) or '-'}   diseases: {', '.join(t['diseases']) or '-'}")
    print(f"  DAC      {t['dac']}      linked PMIDs: {len(t['pmids'])}")
    for g in t["consent"]:
        print(f"  consent  {g['code'] or '?':8} IRB={g['irb'] or '-':4}"
              f"{(g['limit'] or g['name'] or '')[:64]}")
    print(f"  policy   {t['policy']}")
```

Run 2026-12-18:

```
phs000215.v2.p1  Genome-Wide Association Analysis of Biomarkers in the InCHIANTI and BLSA
  design   Population, Longitudinal   diseases: -
  DAC      NIA      linked PMIDs: 5
  consent  GRU      IRB=No  Summary level data available for use.
  policy   {'YearsUntilRenewal': '1', 'WeeksCancelRequest': '8', 'EmbargoLength': '0', 'DisplayResearchStatement': 'yes'}

phs000001.v3.p1  NEI Age-Related Eye Disease Study (AREDS)
  design   Case-Control   diseases: Cataract
  DAC      National Eye Institute      linked PMIDs: 26
  consent  NRUP     IRB=-   Subjects did not participate in the study, did not complete a co
  consent  EDO      IRB=No  For Use Eye Disease Research only
  consent  GRU      IRB=No  General research Purposes
  policy   {'YearsUntilRenewal': '1', 'WeeksCancelRequest': '8', 'EmbargoLength': '0', 'DisplayResearchStatement': 'yes'}

phs001672.v13.p1  Veterans Administration (VA) Million Veteran Program (MVP) Summary Results from Omics Studies
  design   Cohort, Electronic Medical Records, Longitudinal, Prospective   diseases: Kidney Diseases, Mental Disorders, Substance-Related Disorders, Eye Diseases, Risk Factors, Diabetes Mellitus, Persian Gulf Syndrome, Tinnitus, Brain Injuries, Traumatic, Arthritis, Lung Neoplasms, Breast Neoplasms, Multiple Myeloma, COVID-19
  DAC      National Heart, Lung, and Blood Institute DAC      linked PMIDs: 4
  consent  HMB-MDS  IRB=No  Use of this data is limited to health/medical/biomedical purpose
  policy   {'YearsUntilRenewal': '1', 'WeeksCancelRequest': '8', 'EmbargoLength': '0', 'DisplayResearchStatement': 'yes'}
```

**The two-places merge is not defensive coding, it is required.** `phs000001` populates
`Configuration/ConsentGroups` — that is where `EDO`'s long name comes from. `phs000215`
has no such element at all; its only record of `GRU` is under `AuthorizedAccess`. Read one
location and you will confidently report "no consent restrictions" for a controlled study.

Two other things in that output are worth reading twice. `AREDS` is the textbook case for
ordering: it has an `EDO` group that is eye-disease-only and a `GRU` group that is not, and
which of the two your question falls into changes the answer completely. And the `Policy`
block is study-specific — the schema constrains `YearsUntilRenewal` to 1–3,
`EmbargoLength` to 0–12 months, and `WeeksCancelRequest` to 1–8, so read them per study
rather than assuming the common values.

## How much of the cohort your question can actually reach

Consent groups are not just a permission; they are a **sample size**. A study's headline N
is the sum across groups, and you only ever get the groups you qualify for. That number is
public, per group, in the `var_report.xml` files.

```python
import json, posixpath, re, urllib.error, urllib.parse, urllib.request, xml.etree.ElementTree as ET

FHIR_ROOT = "https://dbgap-api.ncbi.nlm.nih.gov/fhir/x1"
FHIR = FHIR_ROOT + "/ResearchStudy/"
FTP_ROOT = "https://ftp.ncbi.nlm.nih.gov/dbgap"
FTP = FTP_ROOT + "/studies"
# Blank means nothing, or nothing that RENDERS. str.strip() drops ASCII and Unicode
# whitespace but keeps U+200B and friends, which show as nothing and would pass as a code.
INVISIBLE = {ord(c): None for c in "\u200b\u200c\u200d\u2060\ufeff"}
blank = lambda v: v is None or not str(v).translate(INVISIBLE).strip()

def absolutise(url, root):
    """A protocol-relative `//host/path` inherits the scheme of the page that linked it. Fix
    it up HERE, once, so the same string is what gets checked and what gets sent: validating
    `//host/...` and then handing it to urllib raises ValueError instead of a diagnostic."""
    return urllib.parse.urlsplit(root).scheme + ":" + url if url.startswith("//") else url

def origin(url):
    """(scheme, host, port), case-folded, with the default port made explicit. Comparing URL
    strings instead refuses `HTTPS://FTP...` and `...:443/...` although the origin is
    identical. Userinfo is refused whether or not it is empty, and so is an explicit port 0:
    neither belongs in a URL this page sends, and both otherwise reach the transport."""
    u = urllib.parse.urlsplit(url)
    if "@" in u.netloc:
        raise RuntimeError(f"URL carries userinfo: {url}")
    try:
        port = u.port
    except ValueError as e:
        raise RuntimeError(f"URL has an unusable port: {url} ({e})") from None
    if port == 0:
        raise RuntimeError(f"URL names port 0: {url}")
    scheme, host = (u.scheme or "").lower(), (u.hostname or "").lower().rstrip(".")
    port = port or {"http": 80, "https": 443}.get(scheme)
    if not scheme or not host or port is None:
        raise RuntimeError(f"URL has no usable origin: {url}")
    return scheme, host, port

def within(url, root):
    """Same origin as `root`, and a path still under the root's once PERCENT-DECODED and
    then normalised. Order matters: `%2e%2e%2f` is `../` to the server and opaque to
    normpath, so normalising first leaves the escape intact and the comparison meaningless."""
    url = absolutise(url, root)
    if origin(url) != origin(root):
        return False
    norm = lambda p: posixpath.normpath(urllib.parse.unquote(p or "/"))
    base = norm(urllib.parse.urlsplit(root).path)
    got = norm(urllib.parse.urlsplit(url).path)
    return got == base or got.startswith(base.rstrip("/") + "/")

def opener_for(root):
    """urllib follows 301/302/303/307 on its own, so checking the URL you SEND does not
    constrain the URL you END UP AT. Pinned per service: a FHIR request may not be redirected
    onto the FTP tree either, and an intermediate foreign hop is refused even when the chain
    would come back."""
    class Pinned(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            if not within(newurl, root):
                raise RuntimeError(f"redirect leaves {root}: {newurl}")
            return super().redirect_request(req, fp, code, msg, headers, newurl)
    return urllib.request.build_opener(Pinned)

FHIR_OPENER, TREE_OPENER = opener_for(FHIR_ROOT), opener_for(FTP_ROOT)

def fetch(url, root, opener, budget=None, timeout=240, method="GET"):
    """The one door, for BOTH services. A server gets three chances to choose what you fetch
    — the URL it hands you, the Location it answers with, and the URL the body came from — so
    all three are checked, and the request budget is charged here, which is what makes a
    retry cost what a page costs. Enumerating the mechanisms inside one subsystem is not the
    same as enumerating the subsystems: this door exists because the FHIR path had one and
    the FTP path had ten unguarded calls.
    """
    if budget is not None:
        budget[0] += 1
        if budget[0] > 50:
            raise RuntimeError("paging exceeded 50 HTTP requests, retries included")
    url = absolutise(url, root)
    if not within(url, root):
        raise RuntimeError(f"refusing to fetch {url}: outside {root}")
    with opener.open(urllib.request.Request(url, method=method), timeout=timeout) as r:
        body, final = r.read(), r.geturl()
    if not within(final, root):
        raise RuntimeError(f"body came from {final}, outside {root}")
    return body

catalogue_get = lambda url, budget, timeout=240: fetch(url, FHIR_ROOT, FHIR_OPENER,
                                                      budget, timeout)
tree_get = lambda url, timeout=180, method="GET": fetch(url, FTP_ROOT, TREE_OPENER,
                                                        None, timeout, method)

def next_link(doc):
    """The one `next` URL, or None. Two of them is undecidable; a url that is missing, not a
    string, or blank is a malformed Bundle, not the end of the results."""
    nxt = [l for l in (doc.get("link") or []) if l.get("relation") == "next"]
    if not nxt:
        return None
    if len(nxt) > 1:
        raise RuntimeError(f"Bundle carries {len(nxt)} `next` links; which one continues the "
                           f"walk is not decidable")
    u = nxt[0].get("url")
    if not isinstance(u, str) or blank(u):
        raise RuntimeError(f"`next` carries {u!r} as its url, which is not a URL")
    return u.strip()

def bundle_entries(doc):
    """The entry list of a searchset Bundle. `entry` must BE a list: `{}` is falsy, so
    `doc.get("entry") or []` reads a malformed Bundle as an empty result."""
    if doc.get("resourceType") != "Bundle" or doc.get("type") != "searchset":
        raise RuntimeError(f"catalogue returned resourceType={doc.get('resourceType')!r} "
                           f"type={doc.get('type')!r}, not a searchset Bundle")
    t = doc.get("total")
    if isinstance(t, bool) or not isinstance(t, int) or t < 0:
        raise RuntimeError(f"catalogue Bundle declares total={t!r}, which is not a count")
    e = doc.get("entry", [])
    if not isinstance(e, list):
        raise RuntimeError(f"catalogue Bundle carries entry={e!r}, which is not a list")
    return t, e
# Every FTP read goes through the same door as every catalogue read. Ten direct urlopen
# calls used to sit outside it, and the consequence was concrete: this reader followed a
# foreign redirect and turned the foreign 404 into "publishes no var_report".
get = lambda url: tree_get(url)

FTP_HOST = "ftp.ncbi.nlm.nih.gov"
# `href`, not `data-href`: `[^>]*?href` matches the tail of any attribute ending in href,
# which is how a data-href came to be read as a link.
HREF = re.compile(r"""<a\s[^>]*?(?<![-\w])href\s*=\s*["']([^"']*)["']""", re.I)
PARENT_ANCHOR = re.compile(r"""<a\s[^>]*?(?<![-\w])href\s*=\s*["']([^"']*)["'][^>]*>"""
                           r"\s*Parent\s+Directory\s*</a>", re.I)

def strip_markup(html):
    """Comments, scripts AND CDATA out before anything is matched. Each of the three carries
    text that is not markup, and each was used to smuggle the expected anchor or a study
    link past a substring test."""
    html = re.sub(r"<!--.*?-->", "", html, flags=re.S)
    html = re.sub(r"<!\[CDATA\[.*?\]\]>", "", html, flags=re.S)
    return re.sub(r"<script\b.*?</script\s*>", "", html, flags=re.S | re.I)

def anchor_path(href):
    """The path an href points at, or None when it points at another host. A same-host
    protocol-relative `//host/path` inherits the scheme and is a real link; refusing it
    along with a foreign one is a false alarm."""
    if href.startswith("//"):
        href = "https:" + href
    u = urllib.parse.urlsplit(href)
    if u.netloc and (u.hostname or "").lower() != FTP_HOST:
        return None
    return u.path

def names_in(html):
    """The hrefs that name something IN this directory. Apache writes bare file names, so an
    href with a slash or a scheme points elsewhere and is not this directory's contents —
    counting those lets a body claim to be this index while listing a sibling's files."""
    return [h for h in HREF.findall(html) if "/" not in h and ":" not in h]

def identify(html, path):
    """Prove the body IS the index of `path`, or raise. The parent anchor is PARSED, because
    `<A HREF='...' class=x>` is valid markup and refusing it is a false alarm; and the body
    must NAME this path, because every sibling of a directory shares its parent anchor."""
    if not any(anchor_path(h) == path.rsplit("/", 1)[0] + "/" for h in PARENT_ANCHOR.findall(html)):
        raise RuntimeError(f"{path}/: HTTP 200, but no Parent Directory anchor pointing at "
                           f"this path's parent — an error page must not be read as an "
                           f"empty directory")
    if not re.search(r"<title>\s*Index of " + re.escape(path) + r"\s*</title>", html, re.I):
        raise RuntimeError(f"{path}/: HTTP 200 and an index of some other directory — the "
                           f"body does not name {path}")

def catalogue_entries(url):
    """As in *The public study tree*: every entry of a searchset Bundle, `next` followed to
    the end. A `.get("entry", [])` over a malformed body, or over a first page that is only
    part of the answer, yields an empty or short list — and that is a claim that dbGaP
    publishes no subject count for the study."""
    entries, by_id, seen, total, budget = [], {}, set(), None, [0]
    while url:
        if url in seen:
            raise RuntimeError(f"catalogue `next` link repeats: {url}")
        seen.add(url)
        doc = json.loads(catalogue_get(url, budget).decode("iso-8859-1"))
        t, page = bundle_entries(doc)
        if total is None:
            total = t
        elif t != total:
            raise RuntimeError(f"catalogue changed total from {total} to {t} "
                               f"between pages; the walk cannot be reconciled")
        for e in page:
            r = e.get("resource") or {}
            if r.get("resourceType") != "ResearchStudy":
                raise RuntimeError(f"Bundle carries a {r.get('resourceType')!r} "
                                   f"entry; this reader interprets ResearchStudy "
                                   f"and nothing else")
            rid = r.get("id")
            if rid in by_id:
                # FHIR paging may repeat an entry across pages. An identical repeat is
                # that; a DIFFERENT record under one accession is a catalogue that
                # cannot say which release is current, and is refused.
                if by_id[rid] != r:
                    raise RuntimeError(f"{rid}: two different records for one "
                                       f"accession; which is current cannot be "
                                       f"decided from the Bundle")
                continue
            by_id[rid] = r
            entries.append(e)
        if len(entries) > total:
            raise RuntimeError(f"catalogue declares total={total} and has returned "
                               f"{len(entries)} entries")
        url = next_link(doc)
    if len(entries) != total:
        raise RuntimeError(f"catalogue declares total={total} and delivered {len(entries)} "
                           f"entries with no further `next` link")
    return entries

def declared_subjects(phs):
    """dbGaP's own published subject count — the figure to check your read against. Raises
    when there is no record to compare against; returns None only when a record exists and
    publishes no count."""
    entries = catalogue_entries(FHIR + "?_id=" + phs)
    if not entries:
        raise LookupError(f"{phs}: no catalogue record — nothing to check the tree against")
    # Check the record is this study's before reading a count out of it. Without this the
    # count comes back whatever accession the record carries, which is a number about some
    # other study presented as this one's — the same conflation the other readers refuse.
    for e in entries:
        r = e.get("resource") or {}
        acc = (r.get("identifier") or [{}])[0].get("value")
        if r.get("id") != phs or blank(acc) or acc.split(".")[0] != phs:
            raise RuntimeError(f"{phs}: catalogue record is filed as {r.get('id')!r} with "
                               f"accession {acc!r}, which is not this study's")
    stack = [x for e in entries for x in e["resource"].get("extension", [])]
    while stack:
        e = stack.pop()
        if "extension" in e:
            stack += e["extension"]
        elif e["url"].endswith("ResearchStudy-Content-NumSubjects"):
            return e["valueCount"]["value"]
    return None

def reachable_subjects(phs, ver):
    """Subjects per consent group — the number that decides whether applying is worth it."""
    base = f"{FTP}/{phs}/{ver}"
    codes = {}
    gx = ET.fromstring(get(f"{base}/GapExchange_{ver}.xml"))
    for cg in gx.iter("ConsentGroup"):
        codes[cg.get("groupNum")] = cg.get("shortName")
    for ps in gx.iter("ParticipantSet"):
        codes.setdefault(ps.get("groupNum-REF"), ps.findtext("ConsentAbbrev"))
    declared = declared_subjects(phs)

    # Two ways a study has no variable summaries, and neither may reach `reports[0]`: the
    # directory 404s, or it is HTTP 200 holding nothing but two .xsl stylesheets. A THIRD
    # body also matches no var_report — an error page served with HTTP 200 — and reporting
    # that as "publishes no var_report" states a fact about the study on the strength of an
    # outage. So a 404 is accepted as absence and any other 200 must prove it is the index
    # for this directory before its emptiness is believed: comments stripped, and the
    # Parent Directory anchor for this path present.
    path = f"/dbgap/studies/{phs}/{ver}/pheno_variable_summaries"
    try:
        html = get(f"https://ftp.ncbi.nlm.nih.gov{path}/").decode("utf-8", "replace")
        html = strip_markup(html)
        identify(html, path)
    except urllib.error.HTTPError as e:
        if e.code != 404:
            raise
        # A 404 is accepted as absence ONLY when the body is not an index of this path. A
        # listing served with a 404 status, var_report links and all, would otherwise go
        # down this branch and be reported as "publishes no var_report" — an error reading
        # as absence, reintroduced through the fallback that exists to prevent one.
        body = re.sub(r"<!--.*?-->", "", e.read().decode("utf-8", "replace"), flags=re.S)
        if re.search(r"<title>\s*Index of " + re.escape(path) + r"\s*</title>", body, re.I):
            raise RuntimeError(f"{path}/: HTTP 404 carrying an index of that very path — "
                               f"status and body disagree, and neither is evidence of what "
                               f"the study publishes")
        html = ""
    reports = [f for f in names_in(html) if f.endswith("var_report.xml")]
    if not reports:
        n = "no published count" if declared is None else f"{declared:,} subjects"
        print(f"{ver}  publishes no var_report — per-group N is NOT available for this study."
              f"\n   dbGaP declares {n} across "
              f"{sorted(c for c in codes.values() if c and c != 'NRUP')}")
        return

    subj = [r for r in reports if "subject" in r.lower()] or reports
    # dbGaP names the canonical table <STUDY>_Subject. A *_Subject_Phenotypes table is a
    # per-release view of the same study and is usually smaller. POPRES (phs000145) ships
    # three matches, and the alphabetically-first is POPRES_v1_v2_Subject_Phenotypes at
    # 5,917 against a declared 8,012 — a 26% undercount, printed as a feasibility figure.
    exact = [r for r in subj if re.search(r"_Subject\.var_report", r, re.I)]
    pick = (exact or subj)[0]
    if len(exact or subj) > 1:
        print(f"   ambiguous: {len(subj)} tables named *subject*; using {pick}")
    tbl = ET.fromstring(get(f"{base}/pheno_variable_summaries/{pick}"))
    print(f"{ver}  table={tbl.get('name')}  ({len(reports)} var_report files, "
          f"{len(subj)} named *subject*)")

    first = tbl.find("variable").get("var_name")
    whole, groups = None, {}
    for v in tbl.findall("variable"):
        if v.get("var_name") != first:
            continue
        # An id ending .c1 / .c2 is that consent group's slice. A bare id is every row in
        # the table, INCLUDING the NRUP subjects nobody can ever apply for.
        m = re.search(r"\.(c\d+)$", v.get("id"))
        n = int(v.find("./total/stats/stat").get("n"))
        cc = v.find("./total/subject_profile/case_control")
        extra = f"  cases {cc.findtext('case')} / controls {cc.findtext('control')}" if cc is not None else ""
        if m:
            groups[m.group(1)[1:]] = n
            print(f"   {codes.get(m.group(1)[1:], '?'):24} n = {n:>9,}{extra}")
        else:
            whole = n
            print(f"   {'every row in the table':24} n = {n:>9,}{extra}")

    total = sum(groups.values())
    if groups:
        print(f"   {'sum of consent groups':24} n = {total:>9,}   dbGaP declares {declared:,}"
              f"   not consented (NRUP) {whole - total:,}")
        if not (total == declared): raise AssertionError((total, declared))
    else:
        print(f"   single consent group — no .cN rows exist; dbGaP declares {declared:,}")
        if not (whole == declared): raise AssertionError((whole, declared))

for phs, ver in [("phs000001", "phs000001.v3.p1"), ("phs000313", "phs000313.v4.p2"),
                 ("phs000853", "phs000853.v2.p2"), ("phs000215", "phs000215.v2.p1")]:
    reachable_subjects(phs, ver)
```

Run 2026-12-18:

```
phs000001.v3.p1  table=AREDS_Subject  (17 var_report files, 1 named *subject*)
   every row in the table   n =     4,757  cases 1458 / controls 808
   EDO                      n =       618  cases 170 / controls 105
   GRU                      n =     4,139  cases 1288 / controls 703
   sum of consent groups    n =     4,757   dbGaP declares 4,757   not consented (NRUP) 0
phs000313.v4.p2  table=SardiNIA_Subject  (5 var_report files, 2 named *subject*)
   every row in the table   n =     4,718
   GRU-IRB                  n =     2,105
   sum of consent groups    n =     2,105   dbGaP declares 2,105   not consented (NRUP) 2,613
phs000853.v2.p2  table=Normative_Aging_Study_Subject  (3 var_report files, 1 named *subject*)
   every row in the table   n =       777
   single consent group — no .cN rows exist; dbGaP declares 777
phs000215.v2.p1  publishes no var_report — per-group N is NOT available for this study.
   dbGaP declares 0 subjects across ['GRU']
```

That is the whole argument for putting consent first, in numbers. AREDS advertises 4,757
subjects. A question about eye disease can reach all of them; a question about anything
else can reach 4,139 and must leave the other 618 alone. Report the reachable N, never the
headline N, in a feasibility note or a power calculation.

**The right check is `sum of .cN rows == the subject count dbGaP declares`,
and it is not the same as "the group figures sum to the whole-study row".** Every study
carrying an `NRUP` group breaks the second one: `NRUP` subjects did not consent, are
counted in the table's bare-id row, and get no `.cN` row of their own, because no one can
apply for them. SardiNIA above is the case — 4,718 rows in the table, 2,105 reachable,
2,613 never reachable by anybody — and it is not a rounding error. Checked 2026-08-18:
Framingham `phs000007` is 18,260 against 15,089 declared, WHI `phs000200` 143,455 against
143,213, GTEx `phs000424` 985 against 983. **The bare-id row is not the headline N and
must not be reported as one.** It matched on AREDS only because that study's `NRUP` group
happens to hold no subjects.

`phs000853` shows the second case — a single consent group, so no `.cN` rows appear at
all. Code that requires the `.cN` suffix to exist breaks on every single-consent study,
which is most of them.

`phs000215` shows the third, and it is why the loop above ends there. Its
`pheno_variable_summaries/` directory answers **HTTP 200** and contains exactly two `.xsl`
stylesheets and no `var_report` at all, so `reports[0]` is an `IndexError` rather than a
count — the same false green as `db=gap`, one directory down. `phs001672` and `phs000338`
fail differently again: for those the directory itself 404s. And on this study neither
route yields a subject count — the catalogue withholds it *and* the tree publishes no
summaries — so the honest answer for `phs000215` is that its N is not published, not a
number. Where you need it, the study's own `Study_Report` PDF under `manifest/` and its
linked publications are the route.

## Counts, ancestry and design from the catalogue API

NCBI also publishes the study catalogue as a FHIR `ResearchStudy` service. It is the fast
way to get subject and sample counts, computed ancestry, assay types and titles without
downloading an XML per study — and it batches.

```python
import json, posixpath, time, urllib.error, urllib.parse, urllib.request

FHIR_ROOT = "https://dbgap-api.ncbi.nlm.nih.gov/fhir/x1"
FHIR = FHIR_ROOT + "/ResearchStudy/"
FTP_ROOT = "https://ftp.ncbi.nlm.nih.gov/dbgap"
FTP = FTP_ROOT + "/studies"
# Blank means nothing, or nothing that RENDERS. str.strip() drops ASCII and Unicode
# whitespace but keeps U+200B and friends, which show as nothing and would pass as a code.
INVISIBLE = {ord(c): None for c in "\u200b\u200c\u200d\u2060\ufeff"}
blank = lambda v: v is None or not str(v).translate(INVISIBLE).strip()

def absolutise(url, root):
    """A protocol-relative `//host/path` inherits the scheme of the page that linked it. Fix
    it up HERE, once, so the same string is what gets checked and what gets sent: validating
    `//host/...` and then handing it to urllib raises ValueError instead of a diagnostic."""
    return urllib.parse.urlsplit(root).scheme + ":" + url if url.startswith("//") else url

def origin(url):
    """(scheme, host, port), case-folded, with the default port made explicit. Comparing URL
    strings instead refuses `HTTPS://FTP...` and `...:443/...` although the origin is
    identical. Userinfo is refused whether or not it is empty, and so is an explicit port 0:
    neither belongs in a URL this page sends, and both otherwise reach the transport."""
    u = urllib.parse.urlsplit(url)
    if "@" in u.netloc:
        raise RuntimeError(f"URL carries userinfo: {url}")
    try:
        port = u.port
    except ValueError as e:
        raise RuntimeError(f"URL has an unusable port: {url} ({e})") from None
    if port == 0:
        raise RuntimeError(f"URL names port 0: {url}")
    scheme, host = (u.scheme or "").lower(), (u.hostname or "").lower().rstrip(".")
    port = port or {"http": 80, "https": 443}.get(scheme)
    if not scheme or not host or port is None:
        raise RuntimeError(f"URL has no usable origin: {url}")
    return scheme, host, port

def within(url, root):
    """Same origin as `root`, and a path still under the root's once PERCENT-DECODED and
    then normalised. Order matters: `%2e%2e%2f` is `../` to the server and opaque to
    normpath, so normalising first leaves the escape intact and the comparison meaningless."""
    url = absolutise(url, root)
    if origin(url) != origin(root):
        return False
    norm = lambda p: posixpath.normpath(urllib.parse.unquote(p or "/"))
    base = norm(urllib.parse.urlsplit(root).path)
    got = norm(urllib.parse.urlsplit(url).path)
    return got == base or got.startswith(base.rstrip("/") + "/")

def opener_for(root):
    """urllib follows 301/302/303/307 on its own, so checking the URL you SEND does not
    constrain the URL you END UP AT. Pinned per service: a FHIR request may not be redirected
    onto the FTP tree either, and an intermediate foreign hop is refused even when the chain
    would come back."""
    class Pinned(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            if not within(newurl, root):
                raise RuntimeError(f"redirect leaves {root}: {newurl}")
            return super().redirect_request(req, fp, code, msg, headers, newurl)
    return urllib.request.build_opener(Pinned)

FHIR_OPENER, TREE_OPENER = opener_for(FHIR_ROOT), opener_for(FTP_ROOT)

def fetch(url, root, opener, budget=None, timeout=240, method="GET"):
    """The one door, for BOTH services. A server gets three chances to choose what you fetch
    — the URL it hands you, the Location it answers with, and the URL the body came from — so
    all three are checked, and the request budget is charged here, which is what makes a
    retry cost what a page costs. Enumerating the mechanisms inside one subsystem is not the
    same as enumerating the subsystems: this door exists because the FHIR path had one and
    the FTP path had ten unguarded calls.
    """
    if budget is not None:
        budget[0] += 1
        if budget[0] > 50:
            raise RuntimeError("paging exceeded 50 HTTP requests, retries included")
    url = absolutise(url, root)
    if not within(url, root):
        raise RuntimeError(f"refusing to fetch {url}: outside {root}")
    with opener.open(urllib.request.Request(url, method=method), timeout=timeout) as r:
        body, final = r.read(), r.geturl()
    if not within(final, root):
        raise RuntimeError(f"body came from {final}, outside {root}")
    return body

catalogue_get = lambda url, budget, timeout=240: fetch(url, FHIR_ROOT, FHIR_OPENER,
                                                      budget, timeout)
tree_get = lambda url, timeout=180, method="GET": fetch(url, FTP_ROOT, TREE_OPENER,
                                                        None, timeout, method)

def next_link(doc):
    """The one `next` URL, or None. Two of them is undecidable; a url that is missing, not a
    string, or blank is a malformed Bundle, not the end of the results."""
    nxt = [l for l in (doc.get("link") or []) if l.get("relation") == "next"]
    if not nxt:
        return None
    if len(nxt) > 1:
        raise RuntimeError(f"Bundle carries {len(nxt)} `next` links; which one continues the "
                           f"walk is not decidable")
    u = nxt[0].get("url")
    if not isinstance(u, str) or blank(u):
        raise RuntimeError(f"`next` carries {u!r} as its url, which is not a URL")
    return u.strip()

def bundle_entries(doc):
    """The entry list of a searchset Bundle. `entry` must BE a list: `{}` is falsy, so
    `doc.get("entry") or []` reads a malformed Bundle as an empty result."""
    if doc.get("resourceType") != "Bundle" or doc.get("type") != "searchset":
        raise RuntimeError(f"catalogue returned resourceType={doc.get('resourceType')!r} "
                           f"type={doc.get('type')!r}, not a searchset Bundle")
    t = doc.get("total")
    if isinstance(t, bool) or not isinstance(t, int) or t < 0:
        raise RuntimeError(f"catalogue Bundle declares total={t!r}, which is not a count")
    e = doc.get("entry", [])
    if not isinstance(e, list):
        raise RuntimeError(f"catalogue Bundle carries entry={e!r}, which is not a list")
    return t, e


def fhir_studies(phs_ids):
    """Batch-read catalogue records. 100 accessions per call keeps the URL sane."""
    # `_id` matches the BARE accession only. Pass phs000001.v3.p1 — the form every dbGaP
    # page, every paper and this skill's own catalogue.tsv carry — and the study is
    # silently dropped from the Bundle. Strip the suffix before you ask.
    phs_ids = [p.split(".")[0] for p in phs_ids]
    out = {}
    for i in range(0, len(phs_ids), 100):
        url = FHIR + "?_count=100&_id=" + ",".join(phs_ids[i:i + 100])
        entries, by_id, seen, total, budget = [], {}, set(), None, [0]
        # `total` counts matches across ALL pages. Stop at the first page and the studies on
        # later ones come back as "asked for, absent from the Bundle" — a statement about
        # dbGaP's catalogue manufactured out of normal paging. `_count=100` with 200
        # accessions really does return `total: 192`, 100 entries and a `next` link.
        while url:
            if url in seen:
                raise RuntimeError(f"catalogue `next` link repeats: {url}")
            seen.add(url)
            for attempt in range(5):
                try:
                    # The server declares charset=iso-8859-1 and means it. .decode("utf-8")
                    # raises UnicodeDecodeError on any study carrying a Latin-1 byte.
                    body = catalogue_get(url, budget, timeout=180).decode("iso-8859-1")
                    break
                except urllib.error.HTTPError as e:
                    if e.code != 429:      # 3 requests/second, unkeyed. 429 is a retry.
                        raise
                    time.sleep(1 + 2 * attempt)
            else:
                raise RuntimeError("dbGaP FHIR: rate limited five times over")
            doc = json.loads(body)
            t, page = bundle_entries(doc)
            if total is None:
                total = t
            elif t != total:
                raise RuntimeError(f"catalogue changed total from {total} to {t} "
                                   f"between pages; the walk cannot be reconciled")
            for e in page:
                r = e.get("resource") or {}
                if r.get("resourceType") != "ResearchStudy":
                    raise RuntimeError(f"Bundle carries a {r.get('resourceType')!r} "
                                       f"entry; this reader interprets ResearchStudy "
                                       f"and nothing else")
                rid = r.get("id")
                if rid in by_id:
                    # FHIR paging may repeat an entry across pages. An identical repeat is
                    # that; a DIFFERENT record under one accession is a catalogue that
                    # cannot say which release is current, and is refused.
                    if by_id[rid] != r:
                        raise RuntimeError(f"{rid}: two different records for one "
                                           f"accession; which is current cannot be "
                                           f"decided from the Bundle")
                    continue
                by_id[rid] = r
                entries.append(e)
            if len(entries) > total:
                raise RuntimeError(f"dbGaP FHIR declares total={total} and has returned "
                                   f"{len(entries)} entries")
            url = next_link(doc)
        if len(entries) != total:
            raise RuntimeError(f"dbGaP FHIR declares total={total} and delivered "
                               f"{len(entries)} entries with no further `next` link")
        for entry in entries:
            r = entry["resource"]
            acc = (r.get("identifier") or [{}])[0].get("value")
            if blank(acc) or acc.split(".")[0] != r["id"]:
                raise RuntimeError(f"{r['id']}: record carries accession {acc!r}, "
                                   f"which is not this study's")
            out[r["id"]] = r
    return out

def flatten(res):
    row = {"accession": (res.get("identifier") or [{}])[0].get("value"),
           "title": res.get("title", ""), "status": res.get("status"),
           "design": "; ".join(sorted({c.get("text", "") for c in res.get("category", [])})),
           "consent": [], "counts": {}, "molecular": [], "ancestry": {}}

    def walk(exts):
        for e in exts:
            tag = e["url"].rsplit("/", 1)[-1]
            if "extension" in e:
                if tag.endswith("AncestryCount"):
                    kids = {k["url"].rsplit("/", 1)[-1]: k for k in e["extension"]}
                    code = kids["ResearchStudy-ComputedAncestry-AncestryCount-Ancestry"]
                    n = kids["ResearchStudy-ComputedAncestry-AncestryCount-Count"]
                    row["ancestry"][code["valueCodeableConcept"]["coding"][0]["code"]] = \
                        n["valueCount"]["value"]
                    continue
                walk(e["extension"])
            elif tag.endswith("StudyConsents-StudyConsent"):
                row["consent"].append(e["valueCoding"]["display"])
            elif tag.startswith("ResearchStudy-Content-Num"):
                row["counts"][tag.replace("ResearchStudy-Content-Num", "")] = e["valueCount"]["value"]
            elif tag.endswith("MolecularDataType"):
                row["molecular"].append(e["valueCodeableConcept"]["coding"][0]["code"])
            elif tag == "ResearchStudy-ReleaseDate":
                row["released"] = e["valueDate"]
    walk(res.get("extension", []))
    return row

WANT = ["phs000215", "phs000001", "phs001672"]
got = fhir_studies(WANT)
for phs in WANT:
    res = got.get(phs)
    if res is None:
        # Asked for and absent from the Bundle. Iterating what came back instead of what
        # was asked for drops it silently -- phs001672 had a record until late 2026.
        print(f"\n{phs}  no catalogue record -- asked for, absent from the Bundle")
        continue
    r = flatten(res)
    print(f"\n{r['accession']}  {r['title'][:66]}")
    print(f"  released {r.get('released')}   design {r['design']}")
    print(f"  consent  {r['consent']}")
    print(f"  counts   {r['counts']}")
    print(f"  assays   {r['molecular']}   ancestry {r['ancestry']}")
```

Run 2026-12-18:

```
phs000215.v2.p1  Genome-Wide Association Analysis of Biomarkers in the InCHIANTI an
  released 2013-09-27   design Prospective Longitudinal Cohort
  consent  ['GRU']
  counts   {'PhenotypeDatasets': 2, 'MolecularDatasets': 0, 'Variables': 23, 'Documents': 0, 'Analyses': 94, 'Subjects': 0, 'Samples': 0, 'SubStudies': 0}
  assays   []   ancestry {}

phs000001.v3.p1  NEI Age-Related Eye Disease Study (AREDS)
  released 2012-04-05   design Case-Control
  consent  ['EDO', 'GRU']
  counts   {'PhenotypeDatasets': 16, 'MolecularDatasets': 3, 'Variables': 635, 'Documents': 48, 'Analyses': 3, 'Subjects': 4757, 'Samples': 6962, 'SubStudies': 1}
  assays   ['SNP Genotypes (Array)']   ancestry {'EUR': 575, 'AFA': 11, 'LAC': 2, 'SAS': 2, 'OTR': 3}

phs001672  no catalogue record -- asked for, absent from the Bundle
```

Traps in this service, confirmed 2026-08-18 unless noted:

- **`_id` takes the bare accession and drops the versioned one in silence.** This is the
  one most likely to cost you a study, because `phs000001.v3.p1` is the form dbGaP itself
  prints, papers cite, and the `catalogue.tsv` below stores. `?_id=phs000001.v3.p1`
  returns **HTTP 200**, a well-formed `Bundle`, `"total": 0`, and no error of any kind;
  in a batch of 100 the versioned ids simply are not in the result, and a naive
  `absent = [c for c in chunk if c not in seen]` reports them as studies with no
  catalogue record. It is also case-sensitive — `PHS000001` returns nothing. Split on the
  first `.` before you ask.
- **Three requests per second, unkeyed, and the fourth is an HTTP 429** with
  `{"error":{"status":429,"message":"API rate limit exceeded",...}}`. Any loop that
  batches without a sleep or a retry dies partway through with an unhandled `HTTPError`.
- **It is served as ISO-8859-1, and inconsistently.** The header says
  `charset=iso-8859-1`, and one study really does contain a Latin-1 `ü` in `Zürich` — so
  `.decode("utf-8")` raises. Verified by decoding six 100-study batches as UTF-8:
  all six raise. Others contain UTF-8 bytes that then render as mojibake when decoded as
  Latin-1. Decode `iso-8859-1` so it never raises, and treat non-ASCII prose from this API
  as unreliable. Accessions, codes and counts are ASCII and safe. Titles also arrive
  HTML-escaped — `Alzheimer&#39;s`.
- **Some search parameters return an empty result rather than an error.** A nonsense
  parameter gets you a 400 and an `OperationOutcome` naming it, but `?_content=<a word>`
  returns a well-formed `Bundle` with `"total": 0` — same false green as `db=gap`, one
  layer down. `?title=` does work as a prefix match (`?title=Framingham Cohort` → 1,
  `?title=Framingham` → 10), which is a change from 2026-08-17 when it returned 0; treat
  it as convenience, not as a search you can enumerate from. `_id=` is the parameter to
  build on.
- **`_count` caps at 250** whatever you ask for, and full pagination is not dependable:
  following the `next` link with its opaque `_getpages` cursor returned HTTP 400 at offset
  1500 on 2026-08-17. Enumerate from the FTP directory index and batch by `_id` instead.
- **`total` is the count across every page, and a first page can be a fraction of it.**
  Asking `_count=100` for 200 accessions on 2026-12-18 returned `"total": 192`, 100
  entries, and a `next` link; following that link gave the remaining 92 and no further
  link. A plain `ResearchStudy?_count=100&_total=accurate` is starker still: `"total": 3755`
  with 100 entries. So `len(entry) <= total` holds on a response missing 3,655 studies, and
  `len(entry) == total` is an invariant only once `next` is exhausted. **Read every page
  before you decide a study has no record** — on this page a missing record is what turns
  off the stale-tree cross-check, so a reader that stops at page one hands back exactly the
  superseded consent codes the cross-check exists to catch. Keeping each chunk at or below
  `_count` avoids paging rather than handling it, which is why the blocks here do both.
- **Three places a server chooses what you fetch, and a check on one does not cover the
  others.** The URL it puts in `next`; the `Location` it answers a redirect with, which
  `urllib` and `curl -L` both follow on their own; and the URL the body finally came from,
  which is the only one that says where the bytes are from. A permitted `next` answering
  HTTP 302 with an off-host `Location` was fetched, and its body was read as study data, on
  a page that checked the URL it sent. Check all three: `geturl()` in Python, and
  `%{url_effective}` with `curl`. Compare **origins**, not strings — `HTTPS://DBGAP-API…`
  and an explicit `:443` are the same origin, and refusing them is a false alarm on a link
  the server may legitimately send — and normalise the path first, because
  `/fhir/x1/../../elsewhere` compares as a string inside the service and resolves outside it.
- **And one place it chooses what you believe you fetched.** A `searchset` Bundle whose
  entries are `Patient` resources is well formed, and was read as study data complete with
  accessions. A reader that interprets `ResearchStudy` should say so and refuse the rest.
- **A `next` link is a URL the server chose, and following one is not free.** Four rules,
  each of which a fixture got past at some point while this page was being hardened. The
  link must stay on the service that was asked: a page another agent runs, which follows a
  server-supplied URL to an arbitrary host, is a request-forgery primitive, and that is
  worth refusing whatever its odds. A `next` entry carrying no `url` is a malformed Bundle,
  not the end of the results. Every page must declare the *same* `total`, or the walk cannot
  be reconciled and nothing about it should be reported. And the bound on the walk has to be
  counted on requests made rather than on links collected — an off-by-two in that
  bookkeeping let a 50-page limit fetch 52.
- **Two records for one accession is a refusal, not a merge.** Pages are accumulated into a
  dict keyed by accession, and `dict[k] = v` lets a later page overwrite an earlier one. A
  second page repeating `phs000401` with the superseded `v1.p1` replaced the `v19.p17` an
  earlier page carried, and the export then wrote the 2011 `GRU` row labelled as agreeing
  with the catalogue. Reverse the order and a reader that takes the first entry picks the
  stale one instead. Either way the answer depends on page order, which is not a thing to
  depend on: a duplicate accession across pages means the catalogue is inconsistent, and
  which record is current cannot be decided from the Bundle.
- **The two routes disagree, and neither is a superset.** For `phs001672` the API reported
  version `.v14.p1` with an empty consent list while the XML at `.v13.p1` stated `HMB-MDS`;
  as of 2026-12-18 the API has no record of that study at all, while the XML is unchanged and
  dbGaP's own study page still prints `phs001672.v14.p1`, which is the same disagreement
  widened rather than a new one; for `phs000215` `NumSubjects` is 0 although the study has subjects; design
  vocabularies differ (`Population, Longitudinal` in the XML, `Prospective Longitudinal
  Cohort` in the API). **Take consent codes and policy from the XML; take counts and
  titles from the API; and never report a consent code from a route that can silently
  return an empty list.**

## Finding a study by cohort name

There is no free-text search over dbGaP that this skill can rely on, so build a local
index once and search it offline. One directory listing plus one batched API call per 100
studies — 35 calls on the current catalogue, each returning 2-3 MB. Budget more than ten
minutes: every run of it on 2026-12-18 took that long, and the endpoint drops some of the
calls. Then instant.

```python
import collections, csv, http.client, json, os, posixpath, re, ssl, sys, time, urllib.error, urllib.parse, urllib.request

OUT, INDEX = "Data/dbgap", "Data/dbgap/study_index.tsv"
FHIR_ROOT = "https://dbgap-api.ncbi.nlm.nih.gov/fhir/x1"
FHIR = FHIR_ROOT + "/ResearchStudy/"
FTP_ROOT = "https://ftp.ncbi.nlm.nih.gov/dbgap"
FTP = FTP_ROOT + "/studies"
# Blank means nothing, or nothing that RENDERS. str.strip() drops ASCII and Unicode
# whitespace but keeps U+200B and friends, which show as nothing and would pass as a code.
INVISIBLE = {ord(c): None for c in "\u200b\u200c\u200d\u2060\ufeff"}
blank = lambda v: v is None or not str(v).translate(INVISIBLE).strip()

def absolutise(url, root):
    """A protocol-relative `//host/path` inherits the scheme of the page that linked it. Fix
    it up HERE, once, so the same string is what gets checked and what gets sent: validating
    `//host/...` and then handing it to urllib raises ValueError instead of a diagnostic."""
    return urllib.parse.urlsplit(root).scheme + ":" + url if url.startswith("//") else url

def origin(url):
    """(scheme, host, port), case-folded, with the default port made explicit. Comparing URL
    strings instead refuses `HTTPS://FTP...` and `...:443/...` although the origin is
    identical. Userinfo is refused whether or not it is empty, and so is an explicit port 0:
    neither belongs in a URL this page sends, and both otherwise reach the transport."""
    u = urllib.parse.urlsplit(url)
    if "@" in u.netloc:
        raise RuntimeError(f"URL carries userinfo: {url}")
    try:
        port = u.port
    except ValueError as e:
        raise RuntimeError(f"URL has an unusable port: {url} ({e})") from None
    if port == 0:
        raise RuntimeError(f"URL names port 0: {url}")
    scheme, host = (u.scheme or "").lower(), (u.hostname or "").lower().rstrip(".")
    port = port or {"http": 80, "https": 443}.get(scheme)
    if not scheme or not host or port is None:
        raise RuntimeError(f"URL has no usable origin: {url}")
    return scheme, host, port

def within(url, root):
    """Same origin as `root`, and a path still under the root's once PERCENT-DECODED and
    then normalised. Order matters: `%2e%2e%2f` is `../` to the server and opaque to
    normpath, so normalising first leaves the escape intact and the comparison meaningless."""
    url = absolutise(url, root)
    if origin(url) != origin(root):
        return False
    norm = lambda p: posixpath.normpath(urllib.parse.unquote(p or "/"))
    base = norm(urllib.parse.urlsplit(root).path)
    got = norm(urllib.parse.urlsplit(url).path)
    return got == base or got.startswith(base.rstrip("/") + "/")

def opener_for(root):
    """urllib follows 301/302/303/307 on its own, so checking the URL you SEND does not
    constrain the URL you END UP AT. Pinned per service: a FHIR request may not be redirected
    onto the FTP tree either, and an intermediate foreign hop is refused even when the chain
    would come back."""
    class Pinned(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            if not within(newurl, root):
                raise RuntimeError(f"redirect leaves {root}: {newurl}")
            return super().redirect_request(req, fp, code, msg, headers, newurl)
    return urllib.request.build_opener(Pinned)

FHIR_OPENER, TREE_OPENER = opener_for(FHIR_ROOT), opener_for(FTP_ROOT)

def fetch(url, root, opener, budget=None, timeout=240, method="GET"):
    """The one door, for BOTH services. A server gets three chances to choose what you fetch
    — the URL it hands you, the Location it answers with, and the URL the body came from — so
    all three are checked, and the request budget is charged here, which is what makes a
    retry cost what a page costs. Enumerating the mechanisms inside one subsystem is not the
    same as enumerating the subsystems: this door exists because the FHIR path had one and
    the FTP path had ten unguarded calls.
    """
    if budget is not None:
        budget[0] += 1
        if budget[0] > 50:
            raise RuntimeError("paging exceeded 50 HTTP requests, retries included")
    url = absolutise(url, root)
    if not within(url, root):
        raise RuntimeError(f"refusing to fetch {url}: outside {root}")
    with opener.open(urllib.request.Request(url, method=method), timeout=timeout) as r:
        body, final = r.read(), r.geturl()
    if not within(final, root):
        raise RuntimeError(f"body came from {final}, outside {root}")
    return body

catalogue_get = lambda url, budget, timeout=240: fetch(url, FHIR_ROOT, FHIR_OPENER,
                                                      budget, timeout)
tree_get = lambda url, timeout=180, method="GET": fetch(url, FTP_ROOT, TREE_OPENER,
                                                        None, timeout, method)

def next_link(doc):
    """The one `next` URL, or None. Two of them is undecidable; a url that is missing, not a
    string, or blank is a malformed Bundle, not the end of the results."""
    nxt = [l for l in (doc.get("link") or []) if l.get("relation") == "next"]
    if not nxt:
        return None
    if len(nxt) > 1:
        raise RuntimeError(f"Bundle carries {len(nxt)} `next` links; which one continues the "
                           f"walk is not decidable")
    u = nxt[0].get("url")
    if not isinstance(u, str) or blank(u):
        raise RuntimeError(f"`next` carries {u!r} as its url, which is not a URL")
    return u.strip()

def bundle_entries(doc):
    """The entry list of a searchset Bundle. `entry` must BE a list: `{}` is falsy, so
    `doc.get("entry") or []` reads a malformed Bundle as an empty result."""
    if doc.get("resourceType") != "Bundle" or doc.get("type") != "searchset":
        raise RuntimeError(f"catalogue returned resourceType={doc.get('resourceType')!r} "
                           f"type={doc.get('type')!r}, not a searchset Bundle")
    t = doc.get("total")
    if isinstance(t, bool) or not isinstance(t, int) or t < 0:
        raise RuntimeError(f"catalogue Bundle declares total={t!r}, which is not a count")
    e = doc.get("entry", [])
    if not isinstance(e, list):
        raise RuntimeError(f"catalogue Bundle carries entry={e!r}, which is not a list")
    return t, e
os.makedirs(OUT, exist_ok=True)


FTP_HOST = "ftp.ncbi.nlm.nih.gov"
# `href`, not `data-href`: `[^>]*?href` matches the tail of any attribute ending in href,
# which is how a data-href came to be read as a link.
HREF = re.compile(r"""<a\s[^>]*?(?<![-\w])href\s*=\s*["']([^"']*)["']""", re.I)
PARENT_ANCHOR = re.compile(r"""<a\s[^>]*?(?<![-\w])href\s*=\s*["']([^"']*)["'][^>]*>"""
                           r"\s*Parent\s+Directory\s*</a>", re.I)

def strip_markup(html):
    """Comments, scripts AND CDATA out before anything is matched. Each of the three carries
    text that is not markup, and each was used to smuggle the expected anchor or a study
    link past a substring test."""
    html = re.sub(r"<!--.*?-->", "", html, flags=re.S)
    html = re.sub(r"<!\[CDATA\[.*?\]\]>", "", html, flags=re.S)
    return re.sub(r"<script\b.*?</script\s*>", "", html, flags=re.S | re.I)

def anchor_path(href):
    """The path an href points at, or None when it points at another host. A same-host
    protocol-relative `//host/path` inherits the scheme and is a real link; refusing it
    along with a foreign one is a false alarm."""
    if href.startswith("//"):
        href = "https:" + href
    u = urllib.parse.urlsplit(href)
    if u.netloc and (u.hostname or "").lower() != FTP_HOST:
        return None
    return u.path

def names_in(html):
    """The hrefs that name something IN this directory. Apache writes bare file names, so an
    href with a slash or a scheme points elsewhere and is not this directory's contents —
    counting those lets a body claim to be this index while listing a sibling's files."""
    return [h for h in HREF.findall(html) if "/" not in h and ":" not in h]

def identify(html, path):
    """Prove the body IS the index of `path`, or raise. The parent anchor is PARSED, because
    `<A HREF='...' class=x>` is valid markup and refusing it is a false alarm; and the body
    must NAME this path, because every sibling of a directory shares its parent anchor."""
    if not any(anchor_path(h) == path.rsplit("/", 1)[0] + "/" for h in PARENT_ANCHOR.findall(html)):
        raise RuntimeError(f"{path}/: HTTP 200, but no Parent Directory anchor pointing at "
                           f"this path's parent — an error page must not be read as an "
                           f"empty directory")
    if not re.search(r"<title>\s*Index of " + re.escape(path) + r"\s*</title>", html, re.I):
        raise RuntimeError(f"{path}/: HTTP 200 and an index of some other directory — the "
                           f"body does not name {path}")

def batch(url, budget):
    """One batched catalogue call, retried on a TRANSPORT failure and nothing else.

    This is 35 calls of 2-3 MB each, and the endpoint drops some of them: three separate
    runs while re-verifying this page ended in `RemoteDisconnected`, and one in
    `IncompleteRead` — an HTTP 200 whose body stops mid-JSON. Without a retry a single
    dropped connection throws away the whole ten-minute run. Retry only transport failures
    and HTTP 429: a 400 or a 404 is an answer, and retrying one turns it into a timeout.
    """
    for attempt in range(5):
        try:
            return catalogue_get(url, budget).decode("iso-8859-1")
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
        except urllib.error.URLError as e:
            # A connect timeout, a refusal and a DNS failure all arrive wrapped in a
            # URLError with an OSError reason, and a connect timeout is the most common
            # transient on this endpoint. A TLS failure arrives the same way and is NOT
            # transient — ssl.SSLError subclasses OSError, so a certificate that does not
            # verify would otherwise be retried five times and the real problem hidden.
            if isinstance(e.reason, ssl.SSLError) or not isinstance(
                    e.reason, (OSError, http.client.RemoteDisconnected,
                               http.client.IncompleteRead)):
                raise
        # Named rather than catching OSError or HTTPException whole: http.client.InvalidURL
        # is an HTTPException, and a malformed URL will never succeed on a retry.
        except (http.client.RemoteDisconnected, http.client.IncompleteRead,
                ConnectionError, TimeoutError):
            pass
        time.sleep(2 + 3 * attempt)
    raise RuntimeError(f"dbGaP FHIR: five failed attempts at {url[:90]}")

def build():
    html = tree_get(f"{FTP}/").decode("utf-8", "replace")
    # Through the SAME cleaner as every other listing — comments, scripts and CDATA — so a
    # `phs` link that lives in only one of the three cannot satisfy the regex. A separate
    # copy of this cleaning is how CDATA came to be stripped everywhere but here.
    html = strip_markup(html)
    identify(html, "/dbgap/studies")
    # At /dbgap/studies/ the hrefs carry NO trailing slash; inside a study they DO.
    ids = sorted(n for n in set(names_in(html)) if re.fullmatch(r"phs\d{6}", n))
    # Parse for the thing actually needed and refuse when it is not there. A title test
    # passes on a maintenance page that carries the title and no study links, and the run
    # then writes a header-only TSV and announces it as the catalogue. The root of this tree
    # has thousands of study directories; zero is an error page, never an empty dbGaP.
    if not ids:
        raise RuntimeError("/dbgap/studies/: HTTP 200 and not one phs directory link — an "
                           "error page must not be built into an empty catalogue")
    rows, absent = [], []
    for i in range(0, len(ids), 100):
        chunk = ids[i:i + 100]
        got, by_id, seen, total, budget = [], {}, set(), None, [0]
        url = FHIR + "?_count=100&_id=" + ",".join(chunk)
        # Validate the Bundle and follow `next` before counting what is in it. A body that
        # is not a Bundle yields no entries and a first page yields some of them; either way
        # the studies not seen land in `absent`, which is this index's word for "dbGaP has
        # no record of this study".
        while url:
            if url in seen:
                raise RuntimeError(f"catalogue `next` link repeats: {url}")
            seen.add(url)
            doc = json.loads(batch(url, budget))
            t, page = bundle_entries(doc)
            if total is None:
                total = t
            elif t != total:
                raise RuntimeError(f"catalogue changed total from {total} to {t} "
                                   f"between pages; the walk cannot be reconciled")
            for e in page:
                r = e.get("resource") or {}
                if r.get("resourceType") != "ResearchStudy":
                    raise RuntimeError(f"Bundle carries a {r.get('resourceType')!r} "
                                       f"entry; this reader interprets ResearchStudy "
                                       f"and nothing else")
                rid = r.get("id")
                if rid in by_id:
                    # FHIR paging may repeat an entry across pages. An identical repeat is
                    # that; a DIFFERENT record under one accession is a catalogue that
                    # cannot say which release is current, and is refused.
                    if by_id[rid] != r:
                        raise RuntimeError(f"{rid}: two different records for one "
                                           f"accession; which is current cannot be "
                                           f"decided from the Bundle")
                    continue
                by_id[rid] = r
                got.append(e)
            if len(got) > total:
                raise RuntimeError(f"dbGaP FHIR declares total={total} and has returned "
                                   f"{len(got)} entries")
            url = next_link(doc)
        if len(got) != total:
            raise RuntimeError(f"dbGaP FHIR declares total={total} and delivered {len(got)} "
                               f"entries with no further `next` link")
        seen = set()
        for e in got:
            r = e["resource"]
            seen.add(r["id"])
            codes, subj, rel = [], "", ""

            def walk(x):
                nonlocal subj, rel
                for n in x:
                    t = n["url"].rsplit("/", 1)[-1]
                    if "extension" in n:
                        walk(n["extension"])
                    elif t.endswith("StudyConsents-StudyConsent"):
                        code = n["valueCoding"]["display"]
                        if blank(code):
                            raise RuntimeError(f"{r['id']}: a consent code that renders as "
                                               f"nothing ({code!r}) must not be written into "
                                               f"a consent column as though it were one")
                        codes.append(code)
                    elif t == "ResearchStudy-Content-NumSubjects":
                        subj = n["valueCount"]["value"] or ""
                    elif t == "ResearchStudy-ReleaseDate":
                        rel = n["valueDate"]
            walk(r.get("extension", []))
            # `or ""` used to write a blank accession, which reads as a study with no
            # version rather than as a record this index could not identify. Refuse both
            # that and a record filed under another study's accession.
            acc = (r.get("identifier") or [{}])[0].get("value")
            if blank(acc) or acc.split(".")[0] != r["id"]:
                raise RuntimeError(f"{r['id']}: catalogue record carries accession {acc!r}, "
                                   f"which is not this study's")
            rows.append([r["id"], acc,
                         re.sub(r"\s+", " ", r.get("title", "")), r.get("status") or "",
                         "|".join(codes), subj, rel])
        absent += [c for c in chunk if c not in seen]
        print(f"\r  {len(rows)} indexed", end="", flush=True)
        time.sleep(0.34)
    with open(INDEX, "w", newline="") as fh:
        w = csv.writer(fh, delimiter="\t")
        w.writerow(["phs", "accession", "title", "status", "consent_codes", "subjects", "released"])
        w.writerows(sorted(rows))
    print(f"\n{len(ids)} study directories on the FTP tree; {len(rows)} carry a catalogue "
          f"record, {len(absent)} do not -> {INDEX}")

if not os.path.exists(INDEX) or "--refresh" in sys.argv:
    build()

rows = list(csv.DictReader(open(INDEX), delimiter="\t"))
terms = [t for t in sys.argv[1:] if not t.startswith("--")] or ["InCHIANTI", "BLSA", "SardiNIA", "Normative Aging"]
print(f"\nsearching {len(rows)} studies for {terms}")
for r in rows:
    if any(t.lower() in r["title"].lower() for t in terms):
        print(f"  {r['accession']:22} {r['consent_codes'] or '-':14} "
              f"n={r['subjects'] or '?':>6}  {r['title'][:60]}")

codes = collections.Counter(c for r in rows for c in r["consent_codes"].split("|") if c)
print(f"\n{len(codes)} distinct consent codes across {len(rows)} studies; "
      f"{sum(1 for r in rows if not r['consent_codes'])} publish none")
for c, n in codes.most_common(10):
    print(f"  {n:5d}  {c}")
roots = collections.Counter(c.split("-")[0] for r in rows
                            for c in r["consent_codes"].split("|") if c)
print("  root codes:", dict(roots.most_common(6)))
```

Run 2026-12-18, searching for the cohorts an aging project actually asks for:

```
  ... 3419 indexed
3491 study directories on the FTP tree; 3419 carry a catalogue record, 72 do not -> Data/dbgap/study_index.tsv

searching 3419 studies for ['InCHIANTI', 'BLSA', 'SardiNIA', 'Normative Aging']
  phs000215.v2.p1        GRU            n=     ?  Genome-Wide Association Analysis of Biomarkers in the InCHIA
  phs000313.v4.p2        GRU-IRB        n=  2105  SardiNIA Medical Sequencing Discovery Project
  phs000338.v1.p1        GRU            n=     ?  National Institute on Aging (NIA) SardiNIA Study
  phs000853.v2.p2        GRU            n=   777  Normative Aging Study (NAS)

977 distinct consent codes across 3419 studies; 2 publish none
   1378  GRU
    402  HMB
    147  GRU-IRB
    114  HMB-MDS
    102  GRU-COL
     93  GRU-IRB-PUB
     84  HMB-IRB
     83  GRU-NPU
     64  EA
     63  HMB-IRB-NPU
  root codes: {'GRU': 1998, 'DS': 1277, 'HMB': 984, 'EA': 121, 'CADM': 25, 'HMP': 14}
```

`n=?` in two of those rows is the API withholding a subject count, and for those two
studies — `phs000215` and `phs000338` — **it is not recoverable from the tree either**.
Both publish no `var_report`, so the per-consent-group route returns nothing rather than a
number. Do not resolve an `n=?` by assuming the other route has it; check, and say
"not published" when it is not. And `phs000313` shows as `GRU-IRB` here while its XML also
lists an `NRUP` group — the route disagreement described in the previous section, seen in
the wild, and the reason the index's `subjects` column (2,105) is smaller than the row
count in that study's own subject table (4,718).

Three things about the index itself, all worth knowing before you build on it:

- **`accession` is the versioned form; `phs` is what `_id` accepts.** Feed the
  `accession` column back into `fhir_studies()` and every row silently disappears.
- **`status` was `completed` for all 3,419 rows of that run** and carries no information — dbGaP does
  not publish a retired or superseded state through this field, so the index cannot tell
  you a study has been withdrawn.
- **A row in the index does not mean the tree can serve you the metadata.** On the
  2026-08-18 whole-catalogue sweep, 34 studies either had no version directory or stopped
  short of the declared accession; that sweep has not been repeated, so treat the figure as
  an order of magnitude and see the cross-check in *The public study tree*.

**Two things a reader should take from that search rather than from a claim.** InCHIANTI
(the longitudinal Tuscany cohort) and BLSA (the Baltimore Longitudinal Study of Aging)
appear jointly in `phs000215`, a biomarker GWAS under a single `GRU` group held by the NIA
committee. Searching the 3,216 catalogue titles indexed on 2026-08-18 for `InCHIANTI`,
`BLSA`, `Baltimore`, `Chianti`, `Tuscany`, `frailty` and `sarcopenia` returned no other
deposit naming either cohort. **That is a result about titles in one index on one date, not
a finding about what dbGaP holds** — a deposit whose title names neither cohort would not
appear, and the index misses studies whose directories are live. What `phs000215` itself
contains is the genotype-biomarker association layer rather than the deep longitudinal
phenotyping both cohorts are known for. If you need the phenotype series, the study contacts
in `GapExchange`'s attribution block are the route, not an application.

The index also records the studies the two routes disagree about, and the disagreement
runs both ways. On the 2026-12-18 sweep above, 3,491 directories existed on the FTP tree and
3,419 had a catalogue record, so 72 were visible as files with no record in the API. In the other direction the index
cannot see a study at all when it has no directory: 11 of Framingham's 14 child studies —
`phs000307`, `phs000363`, `phs000651`, `phs000724`, `phs001610`, `phs002558`, `phs002559`,
`phs002560`, `phs002611`, `phs002938`, `phs004576` — return HTTP 404 on the tree while every
one of them has a current catalogue record. A `phs` from a paper that is missing from your index
is more likely a child study than a typo; ask the API for it by `_id` before concluding it
does not exist.

## Get the files

The deliverable is a catalogue on disk — one row per study, the metadata XML it was
derived from, and a manifest recording where each came from. **Not the data.** Nothing
below requests a controlled file, and nothing below can.

Give it a shortlist from the search above.

```python
import csv, datetime, json, os, posixpath, re, time, urllib.error, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

PHS = ["phs000215", "phs000313", "phs000338", "phs000853",
       "phs000401", "phs000342", "phs001672"]                # your shortlist
OUT = "Data/dbgap"
FHIR_ROOT = "https://dbgap-api.ncbi.nlm.nih.gov/fhir/x1"
FHIR = FHIR_ROOT + "/ResearchStudy/"
FTP_ROOT = "https://ftp.ncbi.nlm.nih.gov/dbgap"
FTP = FTP_ROOT + "/studies"
# Blank means nothing, or nothing that RENDERS. str.strip() drops ASCII and Unicode
# whitespace but keeps U+200B and friends, which show as nothing and would pass as a code.
INVISIBLE = {ord(c): None for c in "\u200b\u200c\u200d\u2060\ufeff"}
blank = lambda v: v is None or not str(v).translate(INVISIBLE).strip()

def absolutise(url, root):
    """A protocol-relative `//host/path` inherits the scheme of the page that linked it. Fix
    it up HERE, once, so the same string is what gets checked and what gets sent: validating
    `//host/...` and then handing it to urllib raises ValueError instead of a diagnostic."""
    return urllib.parse.urlsplit(root).scheme + ":" + url if url.startswith("//") else url

def origin(url):
    """(scheme, host, port), case-folded, with the default port made explicit. Comparing URL
    strings instead refuses `HTTPS://FTP...` and `...:443/...` although the origin is
    identical. Userinfo is refused whether or not it is empty, and so is an explicit port 0:
    neither belongs in a URL this page sends, and both otherwise reach the transport."""
    u = urllib.parse.urlsplit(url)
    if "@" in u.netloc:
        raise RuntimeError(f"URL carries userinfo: {url}")
    try:
        port = u.port
    except ValueError as e:
        raise RuntimeError(f"URL has an unusable port: {url} ({e})") from None
    if port == 0:
        raise RuntimeError(f"URL names port 0: {url}")
    scheme, host = (u.scheme or "").lower(), (u.hostname or "").lower().rstrip(".")
    port = port or {"http": 80, "https": 443}.get(scheme)
    if not scheme or not host or port is None:
        raise RuntimeError(f"URL has no usable origin: {url}")
    return scheme, host, port

def within(url, root):
    """Same origin as `root`, and a path still under the root's once PERCENT-DECODED and
    then normalised. Order matters: `%2e%2e%2f` is `../` to the server and opaque to
    normpath, so normalising first leaves the escape intact and the comparison meaningless."""
    url = absolutise(url, root)
    if origin(url) != origin(root):
        return False
    norm = lambda p: posixpath.normpath(urllib.parse.unquote(p or "/"))
    base = norm(urllib.parse.urlsplit(root).path)
    got = norm(urllib.parse.urlsplit(url).path)
    return got == base or got.startswith(base.rstrip("/") + "/")

def opener_for(root):
    """urllib follows 301/302/303/307 on its own, so checking the URL you SEND does not
    constrain the URL you END UP AT. Pinned per service: a FHIR request may not be redirected
    onto the FTP tree either, and an intermediate foreign hop is refused even when the chain
    would come back."""
    class Pinned(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            if not within(newurl, root):
                raise RuntimeError(f"redirect leaves {root}: {newurl}")
            return super().redirect_request(req, fp, code, msg, headers, newurl)
    return urllib.request.build_opener(Pinned)

FHIR_OPENER, TREE_OPENER = opener_for(FHIR_ROOT), opener_for(FTP_ROOT)

def fetch(url, root, opener, budget=None, timeout=240, method="GET"):
    """The one door, for BOTH services. A server gets three chances to choose what you fetch
    — the URL it hands you, the Location it answers with, and the URL the body came from — so
    all three are checked, and the request budget is charged here, which is what makes a
    retry cost what a page costs. Enumerating the mechanisms inside one subsystem is not the
    same as enumerating the subsystems: this door exists because the FHIR path had one and
    the FTP path had ten unguarded calls.
    """
    if budget is not None:
        budget[0] += 1
        if budget[0] > 50:
            raise RuntimeError("paging exceeded 50 HTTP requests, retries included")
    url = absolutise(url, root)
    if not within(url, root):
        raise RuntimeError(f"refusing to fetch {url}: outside {root}")
    with opener.open(urllib.request.Request(url, method=method), timeout=timeout) as r:
        body, final = r.read(), r.geturl()
    if not within(final, root):
        raise RuntimeError(f"body came from {final}, outside {root}")
    return body

catalogue_get = lambda url, budget, timeout=240: fetch(url, FHIR_ROOT, FHIR_OPENER,
                                                      budget, timeout)
tree_get = lambda url, timeout=180, method="GET": fetch(url, FTP_ROOT, TREE_OPENER,
                                                        None, timeout, method)

def next_link(doc):
    """The one `next` URL, or None. Two of them is undecidable; a url that is missing, not a
    string, or blank is a malformed Bundle, not the end of the results."""
    nxt = [l for l in (doc.get("link") or []) if l.get("relation") == "next"]
    if not nxt:
        return None
    if len(nxt) > 1:
        raise RuntimeError(f"Bundle carries {len(nxt)} `next` links; which one continues the "
                           f"walk is not decidable")
    u = nxt[0].get("url")
    if not isinstance(u, str) or blank(u):
        raise RuntimeError(f"`next` carries {u!r} as its url, which is not a URL")
    return u.strip()

def bundle_entries(doc):
    """The entry list of a searchset Bundle. `entry` must BE a list: `{}` is falsy, so
    `doc.get("entry") or []` reads a malformed Bundle as an empty result."""
    if doc.get("resourceType") != "Bundle" or doc.get("type") != "searchset":
        raise RuntimeError(f"catalogue returned resourceType={doc.get('resourceType')!r} "
                           f"type={doc.get('type')!r}, not a searchset Bundle")
    t = doc.get("total")
    if isinstance(t, bool) or not isinstance(t, int) or t < 0:
        raise RuntimeError(f"catalogue Bundle declares total={t!r}, which is not a count")
    e = doc.get("entry", [])
    if not isinstance(e, list):
        raise RuntimeError(f"catalogue Bundle carries entry={e!r}, which is not a list")
    return t, e
vnum = lambda acc: tuple(int(n) for n in re.search(r"\.v(\d+)\.p(\d+)", acc).groups())
os.makedirs(f"{OUT}/xml", exist_ok=True)

FTP_HOST = "ftp.ncbi.nlm.nih.gov"
# `href`, not `data-href`: `[^>]*?href` matches the tail of any attribute ending in href,
# which is how a data-href came to be read as a link.
HREF = re.compile(r"""<a\s[^>]*?(?<![-\w])href\s*=\s*["']([^"']*)["']""", re.I)
PARENT_ANCHOR = re.compile(r"""<a\s[^>]*?(?<![-\w])href\s*=\s*["']([^"']*)["'][^>]*>"""
                           r"\s*Parent\s+Directory\s*</a>", re.I)

def strip_markup(html):
    """Comments, scripts AND CDATA out before anything is matched. Each of the three carries
    text that is not markup, and each was used to smuggle the expected anchor or a study
    link past a substring test."""
    html = re.sub(r"<!--.*?-->", "", html, flags=re.S)
    html = re.sub(r"<!\[CDATA\[.*?\]\]>", "", html, flags=re.S)
    return re.sub(r"<script\b.*?</script\s*>", "", html, flags=re.S | re.I)

def anchor_path(href):
    """The path an href points at, or None when it points at another host. A same-host
    protocol-relative `//host/path` inherits the scheme and is a real link; refusing it
    along with a foreign one is a false alarm."""
    if href.startswith("//"):
        href = "https:" + href
    u = urllib.parse.urlsplit(href)
    if u.netloc and (u.hostname or "").lower() != FTP_HOST:
        return None
    return u.path

def names_in(html):
    """The hrefs that name something IN this directory. Apache writes bare file names, so an
    href with a slash or a scheme points elsewhere and is not this directory's contents —
    counting those lets a body claim to be this index while listing a sibling's files."""
    return [h for h in HREF.findall(html) if "/" not in h and ":" not in h]

def identify(html, path):
    """Prove the body IS the index of `path`, or raise. The parent anchor is PARSED, because
    `<A HREF='...' class=x>` is valid markup and refusing it is a false alarm; and the body
    must NAME this path, because every sibling of a directory shares its parent anchor."""
    if not any(anchor_path(h) == path.rsplit("/", 1)[0] + "/" for h in PARENT_ANCHOR.findall(html)):
        raise RuntimeError(f"{path}/: HTTP 200, but no Parent Directory anchor pointing at "
                           f"this path's parent — an error page must not be read as an "
                           f"empty directory")
    if not re.search(r"<title>\s*Index of " + re.escape(path) + r"\s*</title>", html, re.I):
        raise RuntimeError(f"{path}/: HTTP 200 and an index of some other directory — the "
                           f"body does not name {path}")

def newest_metadata(phs, declared):
    """Refuses rather than returning a stale snapshot — see The public study tree.

    `declared` is None for a study the catalogue has no record of, and there is nothing to
    refuse against on that path: vnum(None) raises TypeError, which is how this block used
    to die on phs001672, a case the page itself introduces two sections earlier.
    """
    path = f"/dbgap/studies/{phs}"
    html = tree_get(f"https://ftp.ncbi.nlm.nih.gov{path}/", 90).decode("utf-8", "replace")
    html = strip_markup(html)
    identify(html, path)
    vs = sorted(set(re.findall(r'href="' + phs + r'\.v(\d+)\.p(\d+)/"', html)),
                key=lambda t: (int(t[0]), int(t[1])))
    if not vs:
        raise LookupError(f"{phs}: no version directory on the tree"
                          + (f"; dbGaP declares {declared}" if declared else ""))
    if declared is not None and vnum(f"{phs}.v{vs[-1][0]}.p{vs[-1][1]}") < vnum(declared):
        raise LookupError(f"{phs}: tree has nothing at or after {declared} — "
                          f"current release is filed under the parent study")
    for v, p in reversed(vs):
        ver = f"{phs}.v{v}.p{p}"
        try:
            xml = tree_get(f"{FTP}/{phs}/{ver}/GapExchange_{ver}.xml", 240)
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise
            continue
        # Never blank. A blank note cannot be told apart from "not filled in", and the
        # walk-back can land BELOW a declared accession — a row read from an older release
        # of a study whose current release dbGaP names. Say which of the three it is.
        if declared is None:
            note = "no record in the FHIR catalogue; read from the tree"
        elif ver == declared:
            note = "current; agrees with the catalogue"
        else:
            note = f"read from {ver}; catalogue declares {declared}"
        return ver, len(vs), xml, note
    raise LookupError(f"{phs}: no GapExchange XML under any version")

counts, declared = {}, {}
for i in range(0, len(PHS), 100):
    entries, by_id, seen, total, budget = [], {}, set(), None, [0]
    url = FHIR + "?_count=100&_id=" + ",".join(PHS[i:i + 100])
    # Validate the Bundle and follow `next` before trusting it. Without this a server error
    # empties `declared` and a truthful first page thins it, every study not seen reads as
    # having no catalogue record, and the staleness refusals below stop firing. Verified:
    # a first page declaring total 2 with one entry and a `next` link exported
    # phs000401.v1.p1 — the 2011 GRU record — marked "no record in the FHIR catalogue".
    while url:
        if url in seen:
            raise RuntimeError(f"catalogue `next` link repeats: {url}")
        seen.add(url)
        doc = json.loads(catalogue_get(url, budget).decode("iso-8859-1"))
        t, page = bundle_entries(doc)
        if total is None:
            total = t
        elif t != total:
            raise RuntimeError(f"catalogue changed total from {total} to {t} "
                               f"between pages; the walk cannot be reconciled")
        for e in page:
            r = e.get("resource") or {}
            if r.get("resourceType") != "ResearchStudy":
                raise RuntimeError(f"Bundle carries a {r.get('resourceType')!r} "
                                   f"entry; this reader interprets ResearchStudy "
                                   f"and nothing else")
            rid = r.get("id")
            if rid in by_id:
                # FHIR paging may repeat an entry across pages. An identical repeat is
                # that; a DIFFERENT record under one accession is a catalogue that
                # cannot say which release is current, and is refused.
                if by_id[rid] != r:
                    raise RuntimeError(f"{rid}: two different records for one "
                                       f"accession; which is current cannot be "
                                       f"decided from the Bundle")
                continue
            by_id[rid] = r
            entries.append(e)
        if len(entries) > total:
            raise RuntimeError(f"dbGaP FHIR declares total={total} and has returned "
                               f"{len(entries)} entries")
        url = next_link(doc)
    if len(entries) != total:
        raise RuntimeError(f"dbGaP FHIR declares total={total} and delivered {len(entries)} "
                           f"entries with no further `next` link")
    for e in entries:
        r, c = e["resource"], {}
        def walk(x):
            for n in x:
                t = n["url"].rsplit("/", 1)[-1]
                if "extension" in n:
                    walk(n["extension"])
                elif t.startswith("ResearchStudy-Content-Num"):
                    c[t.replace("ResearchStudy-Content-Num", "")] = n["valueCount"]["value"]
        walk(r.get("extension", []))
        counts[r["id"]] = c
        # A record with no identifier, and a record carrying another study's accession, both
        # arrive here as None or as the wrong answer, and None is what `declared.get(phs)`
        # returns for a study that is genuinely absent. Refuse rather than conflate them.
        acc = (r.get("identifier") or [{}])[0].get("value")
        if blank(acc) or acc.split(".")[0] != r["id"]:
            raise RuntimeError(f"{r['id']}: catalogue record carries accession {acc!r}, "
                               f"which is not this study's")
        declared[r["id"]] = acc

rows, manifest, refused = [], [], []
for phs in PHS:
    try:
        # .get, not [] — a KeyError here is a LookupError and would be swallowed below,
        # reporting a perfectly readable study as refused-because-stale.
        ver, nver, xml, note = newest_metadata(phs, declared.get(phs))
    except LookupError as e:
        refused.append(str(e))
        print(f"  {phs:22} REFUSED: {e}")
        continue
    path = f"{OUT}/xml/GapExchange_{ver}.xml"
    open(path, "wb").write(xml)
    manifest.append({"phs": phs, "accession": ver, "versions_released": nver,
                     "url": f"{FTP}/{phs}/{ver}/GapExchange_{ver}.xml",
                     "path": path, "bytes": len(xml), "catalogue_note": note})

    s = ET.fromstring(xml).find(".//Study")
    cfg, aa = s.find("Configuration"), s.find("AuthorizedAccess")
    pol = aa.find("Policy") if aa is not None else None

    groups = {c.get("groupNum"): [c.get("shortName"), None]
              for c in cfg.findall("./ConsentGroups/ConsentGroup")}
    for ps in (aa.findall("./ConsentGroups/ParticipantSet") if aa is not None else []):
        g = groups.setdefault(ps.get("groupNum-REF"), [None, None])
        # blank, not falsy: "   " would otherwise block the real code in AuthorizedAccess
        g[0] = g[0] if not blank(g[0]) else ps.findtext("ConsentAbbrev")
        g[1] = re.sub(r"\s+", " ", (ps.findtext("UseLimitation") or "").strip()) or None
    ordered = [groups[k] for k in sorted(groups, key=int)]
    n = counts.get(phs, {})

    rows.append({
        "accession": ver,
        "versions_released": nver,
        "name": re.sub(r"\s+", " ", cfg.findtext("StudyNameEntrez") or ""),
        "study_types": "|".join(t.text for t in cfg.findall("./StudyTypes/StudyType")),
        "diseases": "|".join(d.get("vocab_term") or "" for d in cfg.findall("./Diseases/Disease")),
        "consent_codes": "|".join(c[0] or "?" for c in ordered),
        "use_limitations": " || ".join(f"{c[0]}: {c[1]}" for c in ordered if c[1]),
        "dac": aa.findtext("./DacInfo/DacFullName") if aa is not None else "",
        "subjects": n.get("Subjects", ""), "samples": n.get("Samples", ""),
        "variables": n.get("Variables", ""), "molecular_datasets": n.get("MolecularDatasets", ""),
        "years_until_renewal": pol.findtext("YearsUntilRenewal") if pol is not None else "",
        "weeks_cancel_request": pol.findtext("WeeksCancelRequest") if pol is not None else "",
        "embargo_months": pol.findtext("EmbargoLength") if pol is not None else "",
        "research_statement_public": pol.findtext("DisplayResearchStatement") if pol is not None else "",
        "duc_pdf": next((d.get("FilePath") for d in pol.iter("DataUseCertificate")), "")
                   if pol is not None else "",
        "pmids": "|".join(sorted({p.get("pmid") for p in cfg.iter("Pubmed") if p.get("pmid")})),
        "catalogue_note": note,
    })
    print(f"  {ver:22} {len(xml):>9,} B  consent={rows[-1]['consent_codes'] or '-'}"
          f"{'' if note.startswith('current') else '  ' + note}")
    time.sleep(0.34)

# Column names from a fixed list, never from rows[0] — a shortlist where every study is
# refused leaves `rows` empty, and `list(rows[0])` is an IndexError raised BEFORE the
# refusal manifest is written, so the only record of why nothing came back is never saved.
COLUMNS = ["accession", "versions_released", "name", "study_types", "diseases",
           "consent_codes", "use_limitations", "dac", "subjects", "samples", "variables",
           "molecular_datasets", "years_until_renewal", "weeks_cancel_request",
           "embargo_months", "research_statement_public", "duc_pdf", "pmids",
           "catalogue_note"]
cat = f"{OUT}/catalogue.tsv"
with open(cat, "w", newline="") as fh:
    w = csv.DictWriter(fh, fieldnames=COLUMNS, delimiter="\t")
    w.writeheader()
    w.writerows(rows)
json.dump({"retrieved_utc": datetime.datetime.now(datetime.UTC).isoformat(timespec="seconds"),
           "catalogue": cat, "studies": manifest, "refused": refused},
          open(f"{OUT}/manifest.json", "w"), indent=2)

print(f"\n{len(rows)} studies -> {cat}; {len(refused)} refused as stale on the tree")
print("NOTE: this is study metadata. No individual-level genotype or phenotype data was fetched.")
```

Run 2026-12-18:

```
  phs000215.v2.p1          111,142 B  consent=GRU
  phs000313.v4.p2           10,832 B  consent=NRUP|GRU-IRB
  phs000338.v1.p1          121,359 B  consent=GRU|Genotype_Analysis
  phs000853.v2.p2            5,717 B  consent=GRU
  phs000401              REFUSED: phs000401: tree has nothing at or after phs000401.v19.p17 — current release is filed under the parent study
  phs000342              REFUSED: phs000342: no version directory on the tree; dbGaP declares phs000342.v24.p17
  phs001672.v13.p1         234,074 B  consent=HMB-MDS  no record in the FHIR catalogue; read from the tree

5 studies -> Data/dbgap/catalogue.tsv; 2 refused as stale on the tree
NOTE: this is study metadata. No individual-level genotype or phenotype data was fetched.
```

Files on disk after that run:

```
Data/dbgap/catalogue.tsv                          19 columns x 5 rows
Data/dbgap/manifest.json                          source URL, byte count, version count, the catalogue note, and the refusals
Data/dbgap/study_index.tsv                        3,419 rows, the searchable index
Data/dbgap/xml/GapExchange_phs000215.v2.p1.xml    111,142 B
Data/dbgap/xml/GapExchange_phs000313.v4.p2.xml     10,832 B
Data/dbgap/xml/GapExchange_phs000338.v1.p1.xml    121,359 B
Data/dbgap/xml/GapExchange_phs000853.v2.p2.xml      5,717 B
Data/dbgap/xml/GapExchange_phs001672.v13.p1.xml   234,074 B
```

**`phs001672` is in the shortlist to exercise the no-catalogue-record path, and it is the
reason the writer takes its column names from a fixed list rather than from `rows[0]`.** Two
things used to go wrong on exactly this study. `vnum(declared)` was called with `declared`
set to `None` and raised `TypeError` before anything was written. And a shortlist in which
*every* study is refused leaves `rows` empty, so `list(rows[0])` raised `IndexError` on the
line before the manifest was written — the refusals, which are the only record of why the
run produced nothing, never reached disk. Both are fixed: a wholly refused shortlist now
writes a header-only `catalogue.tsv` and a `manifest.json` carrying every refusal.

**Keep the refusals in the manifest, and never quietly drop them.** Before the
`declared` check was added, `phs000401` produced a row reading `GRU|NPU` with
`versions_released: 1` — a study the reader would have been told is general research use,
against `HMB-IRB-MDS|HMB-IRB-NPU-MDS` and 18 releases in dbGaP's own record. A refusal is
a study to go and read under its parent; a silent stale row is a wrong answer with a
citation attached.

Keep the XML, not just the table. Studies get re-versioned and the `Policy` block changes
with them, so a catalogue row with no snapshot behind it cannot be re-checked later. The
manifest records which version each row came from, which is what makes the comparison
possible at all.

Two rows in that output are worth reading. `phs000313` needs `GRU-IRB` — general research
use, but documented local IRB approval must accompany the request. And `phs000338` carries
a group called `Genotype_Analysis` with no `UseLimitation` text at all, which is the case
where the code tells you nothing and the certification PDF is the only answer.

## Requesting access

Everything above is open to anyone. This section is about the part that is not, and about
where this skill stops.

**This skill cannot get you access.** It has no route to a controlled file, it makes no
request on anyone's behalf, and nothing in it should be read as a prediction that an
application will succeed. What it can do is make the decision cheap and the paperwork
legible.

**Who applies.** Not you personally unless you are eligible — a request is submitted by an
investigator at a research institution, through the NCBI Authorized Access system, and it
must be co-signed by that institution's **Institutional Signing Official**. The signing
official is the person authorised to bind the institution to the terms — usually in the
research administration or sponsored programs office, not in the lab. That countersignature
is the point of the whole structure: the commitments about data handling are the
institution's, not an individual's, which is why an unaffiliated researcher has no route
and why the lab cannot self-certify.

**Who decides.** The study's Data Access Committee, named in `DacInfo` in the XML —
`National Eye Institute` for `phs000001`, `NIA` for `phs000215`,
`National Heart, Lung, and Blood Institute DAC` for `phs001672`, and
`Joint Addiction, Aging, and Mental Health DAC` for `phs000338`. Studies in the same
shortlist routinely sit with different committees, which means different queues and
different correspondence.

**What the request asks for.** From the study's own `Policy` block and its Data Use
Certification, both public before you apply:

- The **consent group** you are requesting, by name. This is the choice the whole triage
  above exists to inform.
- A **research use statement** describing what you intend to do with the data. Where
  `DisplayResearchStatement` is `yes` that statement is **published on dbGaP under the
  applicant's name and institution**. It is `yes` on most studies and `no` on some —
  Framingham `phs000007` is `no` — so read it rather than assuming either way.
- A signed **Data Use Certification**, which is a legal attestation covering IRB status,
  local data security arrangements, non-re-identification, redistribution, and
  acknowledgement in publications.
- Whatever the consent code's modifiers add — `IRB` means documented local approval,
  `COL` means a letter of collaboration with the primary investigators, `PUB` means a
  commitment to share results. The `IrbRequired` element beside each consent group is the
  machine-readable form of the first of those, and it tracks the `IRB` modifier.

**What it costs in time.** Read these per study rather than assuming; they are in the XML
and the schema bounds them:

| `Policy` field | schema range | seen across the studies read here |
|---|---|---|
| `YearsUntilRenewal` | 1–3 | 1 on all of them |
| `WeeksCancelRequest` | 1–8 | 8 on all of them |
| `EmbargoLength` | 0–12 months | 0 on most; **12** on Framingham `phs000007` and WHI `phs000200` |
| `DisplayResearchStatement` | yes / no | yes on most; **no** on Framingham `phs000007` |

**And the `Policy` block can be absent entirely.** `phs004526` and `phs004771` have no
`AuthorizedAccess` element at all — no policy, no `DacInfo`, no `UseLimitation` text. They
differ in what is left: `phs004526` still carries a bare
`GRU` in `Configuration/ConsentGroups`, while `phs004771`'s XML has **no `ConsentGroup`
element anywhere**, and it is one of the 72 studies with no catalogue record either, so
neither route publishes a consent code for it at all. `triage()` above returns `policy {}` and
`dac None` for them rather than raising, which is correct behaviour and a genuinely empty
answer: for those studies the terms are not published in the XML and the Data Use
Certification is the only source. An empty `policy` dict is not a parse failure.

An approval is not permanent. `YearsUntilRenewal` of 1 means the project is renewed or
closed out annually, and closeout has its own obligations about destroying local copies.
Committee turnaround is not published in the metadata and varies by committee, so do not
put a number on it — plan on weeks to months and check the committee's own page. The
timeline that actually sinks projects is the sum of institutional signature, committee
review, and annual renewal, not any one of them.

**Read the contract before you write anything.** The Data Use Certification and the
per-consent-group file manifests are public, so you can see the exact terms and the exact
file inventory you would be agreeing to.

```bash
set -euo pipefail
mkdir -p Data/dbgap/terms

# One origin rule, in both languages. Comparing a URL prefix instead refuses an uppercase
# host and an explicit :443 although the origin is identical — the same false alarm the
# Python blocks had, and it is just as wrong here.
same_origin() {                       # same_origin <url> <expected-host>
  local u=${1%%\?*} scheme authority host port
  scheme=$(printf '%s' "$u" | sed -E 's#^([A-Za-z]+)://.*#\1#' | tr 'A-Z' 'a-z')
  authority=$(printf '%s' "$u" | sed -E 's#^[A-Za-z]+://##; s#/.*$##' | tr 'A-Z' 'a-z')
  case "$authority" in *@*) return 1 ;; esac   # userinfo is never ours
  # Split host from port BEFORE touching the trailing dot. Stripping it from the whole
  # authority never sees the dot in `host.:443`, so that spelling — which curl keeps in
  # url_effective, and which the Python rule accepts — was refused here as foreign.
  host=${authority%%:*}
  port=${authority#"$host"}; port=${port#:}
  host=${host%.}                      # a trailing dot names the same host
  [ "$scheme" = https ] || return 1
  [ "$host" = "$2" ] || return 1
  case "$port" in "" | 443) return 0 ;; *) return 1 ;; esac
}

# Controls for the rule itself. There are two implementations of one rule, in two languages,
# and the only way that stays one rule is if each side checks the spellings the other accepts.
# `HOST.:443` is the spelling they disagreed on.
if ! same_origin 'https://DBGAP.NCBI.NLM.NIH.GOV.:443/aa/wga.cgi' dbgap.ncbi.nlm.nih.gov; then
  echo 'same_origin refuses a legitimate origin spelled HOST.:443' >&2; exit 1
fi
if same_origin 'https://dbgap.ncbi.nlm.nih.gov.evil.example/aa' dbgap.ncbi.nlm.nih.gov; then
  echo 'same_origin accepts a host that merely starts with ours' >&2; exit 1
fi

# The Data Use Certification — the actual contract — is public before you apply. When a study
# has no DUC the server answers HTTP 200 anyway, with a 10 KB HTML page reading "Cannot find
# PDF form", and -o writes it under your .pdf name. It does that for a nonexistent accession
# too. So the status code alone will not do — and neither will the content type alone, because
# a 404, 429, 500 or 503 is text/html as well, and reading one of those as "no DUC published"
# turns an outage into a claim about the study's terms. Check the status, the type, AND that
# an HTML body is really dbGaP's own "no form" page.
for ACC in phs000215.v2.p1 phs004771.v1.p1; do
  OUT="Data/dbgap/terms/DUC_$ACC.pdf"
  # Assign from a command substitution, not a process substitution: `read … < <(curl …)`
  # discards curl's exit status, so a transfer that died part-way (exit 18, a truncated
  # body) still delivered "200 text/html" and was read as a study with no DUC.
  #
  # NO `-L`. This endpoint does not redirect — measured 2026-12-19, `num_redirects` 0 for
  # both a study with a DUC and one without — so following redirects was a capability this
  # block never needed, and the way to stop a server choosing where the request ends up is
  # to remove the capability rather than police it. A redirect that ever does appear arrives
  # as a 3xx and fails the status check below. `num_redirects` and `url_effective` are read
  # anyway, because a proxy can rewrite a request that curl never calls a redirect.
  #
  # Field order matters: `content_type` can contain a space (`text/html; charset=utf-8`), so
  # it goes LAST where `read` lets it absorb the rest of the line. With the URL last, a
  # charset became the "final URL".
  if ! META=$(curl -sS --proto '=https' --max-time 180 -o "$OUT" \
      -w '%{http_code} %{num_redirects} %{url_effective} %{content_type}\n' \
      "https://dbgap.ncbi.nlm.nih.gov/aa/wga.cgi?page=DUC&view_pdf&stacc=$ACC"); then
    rm -f "$OUT"
    echo "$ACC  REQUEST FAILED: curl could not complete the transfer" >&2
    exit 1
  fi
  read -r CODE HOPS FINAL TYPE <<<"$META"
  if [ "$HOPS" != 0 ] || ! same_origin "$FINAL" dbgap.ncbi.nlm.nih.gov; then
    rm -f "$OUT"
    echo "$ACC  REQUEST FAILED: $HOPS redirect(s) and a body from $FINAL, which is not" \
         "dbgap.ncbi.nlm.nih.gov — that says nothing about whether a DUC exists" >&2
    exit 1
  fi
  if [ "$CODE" != 200 ]; then
    rm -f "$OUT"
    echo "$ACC  REQUEST FAILED: HTTP $CODE $TYPE — this says nothing about whether a DUC exists" >&2
    exit 1
  fi
  case "$TYPE" in
    application/pdf*)
      echo "$ACC  DUC $(wc -c < "$OUT" | tr -d ' ') bytes" ;;
    text/html*)
      if grep -qi 'Cannot find PDF form' "$OUT"; then
        rm -f "$OUT"
        echo "$ACC  no DUC published — HTTP 200 and dbGaP's own \"Cannot find PDF form\" page"
      else
        echo "$ACC  UNRECOGNISED HTTP 200 $TYPE body, kept at $OUT — not read as an absent DUC" >&2
        exit 1
      fi ;;
    *)
      rm -f "$OUT"
      echo "$ACC  UNEXPECTED content type $TYPE on HTTP 200" >&2
      exit 1 ;;
  esac
done

# Per-consent-group file manifests and the study report, from the study's own directory. An
# error page served as HTTP 200 matches no hrefs, and no hrefs is not the same as no manifest,
# so confirm the body really is the directory index for this path before reading it.
# Same caveat as the tree count above: `grep` is not a parser. This checks the title and the
# parent anchor and cannot see either smuggled inside a comment or CDATA, which the Python
# blocks' `strip_markup` does. Where that distinction matters, read the listing from Python.
ACC=phs000215.v2.p1
DIR="/dbgap/studies/${ACC%%.*}/$ACC/manifest"
# --max-time, like every `timeout=` in the Python blocks: without it a stalled connection
# hangs this block for as long as the other end keeps the socket open, with no output.
IDX=$(curl -sS --fail --max-time 120 "https://ftp.ncbi.nlm.nih.gov$DIR/")
grep -q "<title>Index of $DIR</title>" <<<"$IDX" \
  && grep -qF "\"$(dirname "$DIR")/\">Parent Directory</a>" <<<"$IDX" \
  || { echo "REQUEST FAILED: $DIR/ answered but is not a directory index for that path" >&2; exit 1; }
PDFS=$(grep -o 'href="[^"]*\.pdf"' <<<"$IDX" | cut -d'"' -f2 || true)
if [ -n "$PDFS" ]; then printf '%s\n' "$PDFS"; else echo "$ACC  manifest/ holds no PDF"; fi
```

Run 2026-12-18:

```
phs000215.v2.p1  DUC 727708 bytes
phs004771.v1.p1  no DUC published — HTTP 200 and dbGaP's own "Cannot find PDF form" page
Study_Report.phs000215.Iron.v2.p1.MULTI.pdf
manifest_phs000215.Iron.v2.p1.c1.GRU.pdf
```

One manifest PDF per consent group, plus one `Study_Report` — verified 2026-12-18 against
the study with the most groups: `phs001489.v4.p2` has 32 consent groups and 33 PDFs.

**`no DUC published` is a claim about the study, so it is made only from dbGaP's own "Cannot
find PDF form" page.** Checking the content type and not the status is what made the earlier
version of this block report `no DUC published — server returned HTTP 200 text/html` for
*every* accession, `phs000215` included, whenever the server answered 404, 429, 500 or 503 —
all of which are also `text/html` — and exit 0 while doing it. The status is now read from the
same request, an HTML body has to match dbGaP's own wording, and anything else is a failure
rather than an absent contract.

### Assist with the application; never author it

The boundary is not about effort, it is about who is making a claim.

**Reasonable to do here.** Assemble the checklist of what a given study requires. Extract
and tabulate the consent codes, use limitations, committee, and timelines. Draft a research
use statement for a human to edit, sharpen and take responsibility for — it is a
description of intended research, and a draft is a normal thing to hand a scientist.
Flag mismatches, loudly — a software or algorithm aim against a group whose text does
*not* permit methods development, an industry affiliation against `NPU`, a phenotype-only
analysis against a study that prohibits exactly that, a disease-specific group that does
not match the question. Quote the `UseLimitation` sentence you are flagging against so the
reader can check you rather than trust you.

**Never do here.** Do not fill in, draft, pre-populate or suggest wording for any
attestation. That means IRB status and approval numbers, local data security arrangements,
non-re-identification commitments, redistribution terms, and anything else in the Data Use
Certification. Those are statements of fact about an institution, signed by a named person,
and published. An agent that produces them fluently produces them carelessly, and the
failure mode is a real person attesting under their own name to something that is not true.
Say what the form asks and hand it back.

Do not attempt to obtain, reconstruct, join or infer individual-level data from any public
summary — `pheno_variable_summaries` are aggregates, and the certification's
non-re-identification term applies to anyone who reads them.

## Try it

A self-contained check that the routes this skill documents still behave as described.
Public metadata only, no account, no key.

**Data** — dbGaP study `phs000215`, the InCHIANTI + BLSA biomarker GWAS, and its metadata
document on the public study tree:

    https://ftp.ncbi.nlm.nih.gov/dbgap/studies/phs000215/phs000215.v2.p1/GapExchange_phs000215.v2.p1.xml

dbGaP **study metadata** is a work of the US federal government and carries no access
restriction — no account, no licence acceptance. The individual-level data the document
describes is controlled and is not touched here. This study is used because its consent
groups are recorded in only one of the two places they can appear, which is the trap most
likely to produce a confidently wrong answer. Three further studies appear as
counter-examples, each one a case where the obvious shortcut returns something that looks
like an answer: `phs000401` and `phs000313` on the same tree, and one call against the
catalogue API. Last confirmed reachable 2026-12-18.

```python
import json, posixpath, re, urllib.parse, urllib.request, xml.etree.ElementTree as ET

PHS = "phs000215"          # InCHIANTI + BLSA biomarker GWAS
FHIR_ROOT = "https://dbgap-api.ncbi.nlm.nih.gov/fhir/x1"
FHIR = FHIR_ROOT + "/ResearchStudy/"
FTP_ROOT = "https://ftp.ncbi.nlm.nih.gov/dbgap"
FTP = FTP_ROOT + "/studies"
# Blank means nothing, or nothing that RENDERS. str.strip() drops ASCII and Unicode
# whitespace but keeps U+200B and friends, which show as nothing and would pass as a code.
INVISIBLE = {ord(c): None for c in "\u200b\u200c\u200d\u2060\ufeff"}
blank = lambda v: v is None or not str(v).translate(INVISIBLE).strip()

def absolutise(url, root):
    """A protocol-relative `//host/path` inherits the scheme of the page that linked it. Fix
    it up HERE, once, so the same string is what gets checked and what gets sent: validating
    `//host/...` and then handing it to urllib raises ValueError instead of a diagnostic."""
    return urllib.parse.urlsplit(root).scheme + ":" + url if url.startswith("//") else url

def origin(url):
    """(scheme, host, port), case-folded, with the default port made explicit. Comparing URL
    strings instead refuses `HTTPS://FTP...` and `...:443/...` although the origin is
    identical. Userinfo is refused whether or not it is empty, and so is an explicit port 0:
    neither belongs in a URL this page sends, and both otherwise reach the transport."""
    u = urllib.parse.urlsplit(url)
    if "@" in u.netloc:
        raise RuntimeError(f"URL carries userinfo: {url}")
    try:
        port = u.port
    except ValueError as e:
        raise RuntimeError(f"URL has an unusable port: {url} ({e})") from None
    if port == 0:
        raise RuntimeError(f"URL names port 0: {url}")
    scheme, host = (u.scheme or "").lower(), (u.hostname or "").lower().rstrip(".")
    port = port or {"http": 80, "https": 443}.get(scheme)
    if not scheme or not host or port is None:
        raise RuntimeError(f"URL has no usable origin: {url}")
    return scheme, host, port

def within(url, root):
    """Same origin as `root`, and a path still under the root's once PERCENT-DECODED and
    then normalised. Order matters: `%2e%2e%2f` is `../` to the server and opaque to
    normpath, so normalising first leaves the escape intact and the comparison meaningless."""
    url = absolutise(url, root)
    if origin(url) != origin(root):
        return False
    norm = lambda p: posixpath.normpath(urllib.parse.unquote(p or "/"))
    base = norm(urllib.parse.urlsplit(root).path)
    got = norm(urllib.parse.urlsplit(url).path)
    return got == base or got.startswith(base.rstrip("/") + "/")

def opener_for(root):
    """urllib follows 301/302/303/307 on its own, so checking the URL you SEND does not
    constrain the URL you END UP AT. Pinned per service: a FHIR request may not be redirected
    onto the FTP tree either, and an intermediate foreign hop is refused even when the chain
    would come back."""
    class Pinned(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            if not within(newurl, root):
                raise RuntimeError(f"redirect leaves {root}: {newurl}")
            return super().redirect_request(req, fp, code, msg, headers, newurl)
    return urllib.request.build_opener(Pinned)

FHIR_OPENER, TREE_OPENER = opener_for(FHIR_ROOT), opener_for(FTP_ROOT)

def fetch(url, root, opener, budget=None, timeout=240, method="GET"):
    """The one door, for BOTH services. A server gets three chances to choose what you fetch
    — the URL it hands you, the Location it answers with, and the URL the body came from — so
    all three are checked, and the request budget is charged here, which is what makes a
    retry cost what a page costs. Enumerating the mechanisms inside one subsystem is not the
    same as enumerating the subsystems: this door exists because the FHIR path had one and
    the FTP path had ten unguarded calls.
    """
    if budget is not None:
        budget[0] += 1
        if budget[0] > 50:
            raise RuntimeError("paging exceeded 50 HTTP requests, retries included")
    url = absolutise(url, root)
    if not within(url, root):
        raise RuntimeError(f"refusing to fetch {url}: outside {root}")
    with opener.open(urllib.request.Request(url, method=method), timeout=timeout) as r:
        body, final = r.read(), r.geturl()
    if not within(final, root):
        raise RuntimeError(f"body came from {final}, outside {root}")
    return body

catalogue_get = lambda url, budget, timeout=240: fetch(url, FHIR_ROOT, FHIR_OPENER,
                                                      budget, timeout)
tree_get = lambda url, timeout=180, method="GET": fetch(url, FTP_ROOT, TREE_OPENER,
                                                        None, timeout, method)

def next_link(doc):
    """The one `next` URL, or None. Two of them is undecidable; a url that is missing, not a
    string, or blank is a malformed Bundle, not the end of the results."""
    nxt = [l for l in (doc.get("link") or []) if l.get("relation") == "next"]
    if not nxt:
        return None
    if len(nxt) > 1:
        raise RuntimeError(f"Bundle carries {len(nxt)} `next` links; which one continues the "
                           f"walk is not decidable")
    u = nxt[0].get("url")
    if not isinstance(u, str) or blank(u):
        raise RuntimeError(f"`next` carries {u!r} as its url, which is not a URL")
    return u.strip()

def bundle_entries(doc):
    """The entry list of a searchset Bundle. `entry` must BE a list: `{}` is falsy, so
    `doc.get("entry") or []` reads a malformed Bundle as an empty result."""
    if doc.get("resourceType") != "Bundle" or doc.get("type") != "searchset":
        raise RuntimeError(f"catalogue returned resourceType={doc.get('resourceType')!r} "
                           f"type={doc.get('type')!r}, not a searchset Bundle")
    t = doc.get("total")
    if isinstance(t, bool) or not isinstance(t, int) or t < 0:
        raise RuntimeError(f"catalogue Bundle declares total={t!r}, which is not a count")
    e = doc.get("entry", [])
    if not isinstance(e, list):
        raise RuntimeError(f"catalogue Bundle carries entry={e!r}, which is not a list")
    return t, e
read = lambda url, t=180: tree_get(url, t)
vnum = lambda acc: tuple(int(n) for n in re.search(r"\.v(\d+)\.p(\d+)", acc).groups())

FTP_HOST = "ftp.ncbi.nlm.nih.gov"
# `href`, not `data-href`: `[^>]*?href` matches the tail of any attribute ending in href,
# which is how a data-href came to be read as a link.
HREF = re.compile(r"""<a\s[^>]*?(?<![-\w])href\s*=\s*["']([^"']*)["']""", re.I)
PARENT_ANCHOR = re.compile(r"""<a\s[^>]*?(?<![-\w])href\s*=\s*["']([^"']*)["'][^>]*>"""
                           r"\s*Parent\s+Directory\s*</a>", re.I)

def strip_markup(html):
    """Comments, scripts AND CDATA out before anything is matched. Each of the three carries
    text that is not markup, and each was used to smuggle the expected anchor or a study
    link past a substring test."""
    html = re.sub(r"<!--.*?-->", "", html, flags=re.S)
    html = re.sub(r"<!\[CDATA\[.*?\]\]>", "", html, flags=re.S)
    return re.sub(r"<script\b.*?</script\s*>", "", html, flags=re.S | re.I)

def anchor_path(href):
    """The path an href points at, or None when it points at another host. A same-host
    protocol-relative `//host/path` inherits the scheme and is a real link; refusing it
    along with a foreign one is a false alarm."""
    if href.startswith("//"):
        href = "https:" + href
    u = urllib.parse.urlsplit(href)
    if u.netloc and (u.hostname or "").lower() != FTP_HOST:
        return None
    return u.path

def names_in(html):
    """The hrefs that name something IN this directory. Apache writes bare file names, so an
    href with a slash or a scheme points elsewhere and is not this directory's contents —
    counting those lets a body claim to be this index while listing a sibling's files."""
    return [h for h in HREF.findall(html) if "/" not in h and ":" not in h]

def identify(html, path):
    """Prove the body IS the index of `path`, or raise. The parent anchor is PARSED, because
    `<A HREF='...' class=x>` is valid markup and refusing it is a false alarm; and the body
    must NAME this path, because every sibling of a directory shares its parent anchor."""
    if not any(anchor_path(h) == path.rsplit("/", 1)[0] + "/" for h in PARENT_ANCHOR.findall(html)):
        raise RuntimeError(f"{path}/: HTTP 200, but no Parent Directory anchor pointing at "
                           f"this path's parent — an error page must not be read as an "
                           f"empty directory")
    if not re.search(r"<title>\s*Index of " + re.escape(path) + r"\s*</title>", html, re.I):
        raise RuntimeError(f"{path}/: HTTP 200 and an index of some other directory — the "
                           f"body does not name {path}")

def listing(path, t=60):
    """The Apache index for exactly `path`, comments removed, or a raised error. Every check
    below that reads something out of a directory listing concludes ABSENCE when nothing
    matches, and an error page served with HTTP 200 matches nothing either. Comments go first
    because a maintenance page carrying the expected markup inside `<!-- -->` satisfies any
    substring test; what is then required is the Parent Directory anchor for this path's
    parent, which Apache emits here and an error page has no reason to carry."""
    html = tree_get(f"https://ftp.ncbi.nlm.nih.gov{path}/", t).decode("utf-8", "replace")
    html = strip_markup(html)
    identify(html, path)
    return html

def ftp_versions(phs):
    """Inside a study directory the hrefs DO carry a trailing slash, and the version
    must be sorted numerically — v11 sorts before v2 as a string."""
    idx = listing(f"/dbgap/studies/{phs}")
    return sorted(set(re.findall(r'href="' + phs + r'\.v(\d+)\.p(\d+)/"', idx)),
                  key=lambda t: (int(t[0]), int(t[1])))

def bundle(url):
    """Every entry of a searchset Bundle, `next` followed to the end, with `total` matched
    against the entry count only once paging is exhausted. `total` counts matches across all
    pages: a first page declaring `total: 2` with one entry and a `next` link is truthful,
    and stopping there turns the study on page two into one with no catalogue record. The
    API declares charset=iso-8859-1 and means it; .decode('utf-8') raises on any study
    carrying a Latin-1 byte. `total: false` is rejected too — in Python `bool` is an `int`."""
    entries, by_id, seen, total, budget = [], {}, set(), None, [0]
    while url:
        if url in seen:
            raise RuntimeError(f"catalogue `next` link repeats: {url}")
        seen.add(url)
        doc = json.loads(catalogue_get(url, budget).decode("iso-8859-1"))
        t, page = bundle_entries(doc)
        if total is None:
            total = t
        elif t != total:
            raise RuntimeError(f"catalogue changed total from {total} to {t} "
                               f"between pages; the walk cannot be reconciled")
        for e in page:
            r = e.get("resource") or {}
            if r.get("resourceType") != "ResearchStudy":
                raise RuntimeError(f"Bundle carries a {r.get('resourceType')!r} "
                                   f"entry; this reader interprets ResearchStudy "
                                   f"and nothing else")
            rid = r.get("id")
            if rid in by_id:
                # FHIR paging may repeat an entry across pages. An identical repeat is
                # that; a DIFFERENT record under one accession is a catalogue that
                # cannot say which release is current, and is refused.
                if by_id[rid] != r:
                    raise RuntimeError(f"{rid}: two different records for one "
                                       f"accession; which is current cannot be "
                                       f"decided from the Bundle")
                continue
            by_id[rid] = r
            entries.append(e)
        if len(entries) > total:
            raise RuntimeError(f"catalogue declares total={total} and returned {len(entries)}")
        url = next_link(doc)
    if len(entries) != total:
        raise RuntimeError(f"catalogue declares total={total} and delivered {len(entries)} "
                           f"entries with no further `next` link")
    return entries

def catalogue(phs_ids):
    """Bare accessions only — see 4a. Everything that is not a searchset Bundle carrying a
    correctly identified record for every id RAISES: the counter-examples below are all
    comparisons AGAINST the catalogue, and a missing record, or one carrying some other
    study's accession, would quietly turn each of them into a comparison against nothing."""
    got = {}
    for e in bundle(FHIR + "?_count=100&_id=" + ",".join(phs_ids)):
        r = e["resource"]
        acc = (r.get("identifier") or [{}])[0].get("value")
        if blank(acc) or acc.split(".")[0] != r["id"]:
            raise RuntimeError(f"{r['id']}: record carries accession {acc!r}, not this study's")
        got[r["id"]] = r
    missing = [p for p in phs_ids if p not in got]
    if missing:
        raise RuntimeError(f"catalogue has no record for {missing}")
    return got

def walk(res):
    def rec(exts):
        for e in exts:
            if "extension" in e:
                yield from rec(e["extension"])
            else:
                yield e["url"].rsplit("/", 1)[-1], e
    return list(rec(res.get("extension", [])))

declared = lambda res: (res.get("identifier") or [{}])[0].get("value")
consents = lambda res: [e["valueCoding"]["display"] for t, e in walk(res)
                        if t.endswith("StudyConsents-StudyConsent")]
subjects = lambda res: next(e["valueCount"]["value"] for t, e in walk(res)
                            if t == "ResearchStudy-Content-NumSubjects")

# 1. Versions on the tree, and the accession dbGaP's own catalogue declares.
vs = ftp_versions(PHS)
ver = "%s.v%s.p%s" % (PHS, *vs[-1])
cat = catalogue([PHS, "phs000401", "phs000313"])

# 2. Study metadata. Public, no account, no key.
gx = ET.fromstring(read(f"{FTP}/{PHS}/{ver}/GapExchange_{ver}.xml"))
study = gx.find(".//Study")
cfg, aa = study.find("Configuration"), study.find("AuthorizedAccess")

# 3. Consent codes live in TWO places. On this study the Configuration list is ABSENT
#    and only AuthorizedAccess carries the code — read one and you get nothing.
cfg_groups = [c.get("shortName") for c in cfg.findall("./ConsentGroups/ConsentGroup")]
aa_groups = [p.findtext("ConsentAbbrev") for p in aa.findall("./ConsentGroups/ParticipantSet")]
limits = [re.sub(r"\s+", " ", (p.findtext("UseLimitation") or "").strip())
          for p in aa.findall("./ConsentGroups/ParticipantSet")]
pol = aa.find("Policy")

print("versions on tree  :", ["v%s.p%s" % v for v in vs])
print("newest on tree    :", ver)
print("declared by dbGaP :", declared(cat[PHS]))
print("study name        :", cfg.findtext("StudyNameEntrez"))
print("study types       :", [t.text for t in cfg.findall("./StudyTypes/StudyType")])
print("DAC               :", aa.findtext("./DacInfo/DacFullName"))
print("consent  (Config) :", cfg_groups)
print("consent  (AuthAcc):", aa_groups, "->", limits)
print("consent  (FHIR)   :", consents(cat[PHS]))
print("renewal / cancel  :", pol.findtext("YearsUntilRenewal"), "yr /",
      pol.findtext("WeeksCancelRequest"), "wk")
print("embargo (months)  :", pol.findtext("EmbargoLength"))
print("statement public  :", pol.findtext("DisplayResearchStatement"))
print("DUC pdf           :", next(d.get("FileName") for d in pol.iter("DataUseCertificate")))
# Count ELEMENTS as well as distinct ids. The claim below is about Pubmed elements against
# Publication elements; a count of distinct PMIDs is a different number, and two Publication
# entries repeating one PMID satisfy the distinct count while breaking the claim.
n_pubmed = len(list(cfg.iter("Pubmed")))
n_pmids = len({p.get("pmid") for p in cfg.iter("Pubmed") if p.get("pmid")})
n_pubs = len(cfg.find("Publications"))
print("linked PMIDs      :", n_pubmed, "Pubmed elements /", n_pmids, "distinct PMIDs of",
      n_pubs, "Publication entries")

# 4a. `_id` takes the BARE accession. The versioned form — what every dbGaP page, every
#     citation and this skill's own catalogue.tsv carry — comes back HTTP 200, a
#     well-formed Bundle, "total": 0. Nothing anywhere says it was dropped. Read it through
#     the same validator: an error OperationOutcome that happens to carry "total": 0 would
#     otherwise satisfy this check, which is the shortcut the check exists to catch.
versioned = bundle(FHIR + "?_id=" + ver)

# 4b. phs000401 is a child study of Framingham. Its own directory on the tree stopped at
#     v1.p1; the current release is filed under the parent's accession instead. The tree
#     answers, and its answer is a consent code dbGaP has since replaced. Read the XML from
#     whichever release the tree currently offers as newest, not from a hard-coded version:
#     pinning v1.p1 while printing v401[-1] puts one release's number beside another
#     release's codes, and the check then passes on a tree that has moved.
v401 = ftp_versions("phs000401")
ver401 = "phs000401.v%s.p%s" % v401[-1]
dec401, cons401 = declared(cat["phs000401"]), consents(cat["phs000401"])
# Establish the ORDERING before reading anything out of it. Staleness is an ordering, and
# `declared != newest-on-tree` is also satisfied by a tree that is AHEAD of the catalogue —
# 14 were on the 2026-08-18 sweep. That the record exists at all, and that its accession is
# this study's rather than another's, is settled in catalogue() above for all three studies;
# repeating either here would be an assertion that can no longer fail.
if not (vnum(ver401) < vnum(dec401)):
    raise AssertionError(("the tree must be BEHIND the catalogue here", ver401, dec401))
x401 = ET.fromstring(read(f"{FTP}/phs000401/{ver401}/GapExchange_{ver401}.xml"))
ftp401 = [p.findtext("ConsentAbbrev") for p in x401.iter("ParticipantSet")]

# 4c. This study publishes NO var_report at all. The directory is HTTP 200 and holds two
#     stylesheets, so reports[0] is an IndexError — not a subject count. Count the
#     stylesheets too: they are what distinguishes a real empty directory from an HTTP 200
#     error page, in which nothing matches either.
pv = listing(f"/dbgap/studies/{PHS}/{ver}/pheno_variable_summaries")
reports = [f for f in names_in(pv) if f.endswith("var_report.xml")]
xsl = [f for f in names_in(pv) if f.endswith(".xsl")]

# 4d. Per-consent-group Ns do NOT sum to the subject table's whole-study row when a study
#     has an NRUP group — NRUP subjects are in the whole-study row and get no row of
#     their own. They sum to what dbGaP declares as the study's subject count.
b313 = "/dbgap/studies/phs000313/phs000313.v4.p2/pheno_variable_summaries"
r313 = [f for f in names_in(listing(b313)) if f.endswith("Subject.var_report.xml")][0]
t313 = ET.fromstring(read(f"https://ftp.ncbi.nlm.nih.gov{b313}/{r313}"))
first = t313.find("variable").get("var_name")
rows313 = [v for v in t313.findall("variable") if v.get("var_name") == first]
# The whole-study row is the one whose id carries no .cN suffix; a group row is that SAME
# id plus a suffix. Matching any id that merely ENDS in .cN accepts a row belonging to some
# other variable entirely, which is how a group table can be assembled out of unrelated rows.
bare = [v.get("id") for v in rows313 if not re.search(r"\.c\d+$", v.get("id"))]
if len(bare) != 1:
    raise RuntimeError(f"expected exactly one whole-study row, found {bare}")
whole313, grp313 = None, {}
for v in rows313:
    n = int(v.find("./total/stats/stat").get("n"))
    m = re.fullmatch(re.escape(bare[0]) + r"\.(c\d+)", v.get("id"))
    if m:
        grp313[m.group(1)] = n
    elif v.get("id") == bare[0]:
        whole313 = n
    else:
        raise RuntimeError(f"row {v.get('id')} is neither {bare[0]} nor one of its groups")

print()
print("4a versioned _id  : HTTP 200, a searchset Bundle, %d entries" % len(versioned))
print("4b phs000401      : tree %s %s  ->  dbGaP declares %s %s"
      % (ver401, ftp401, dec401, cons401))
print("4c var_reports    : %d in %s, in a listing of %d .xsl stylesheets"
      % (len(reports), PHS, len(xsl)))
print("4d phs000313      : whole-study row %d, groups %s sum %d, dbGaP declares %d subjects"
      % (whole313, grp313, sum(grp313.values()), subjects(cat["phs000313"])))

if not (cfg_groups == []):
    raise AssertionError("Configuration/ConsentGroups is empty here — AuthorizedAccess must be read too")
if not (aa_groups == ["GRU"] == consents(cat[PHS])): raise AssertionError((aa_groups, consents(cat[PHS])))
# No separate blank-code assertion for THIS study: the line above pins both routes to
# the exact value "GRU", so a blank could never reach a later check. Where a blank can
# reach one — the phs000401 comparison, and the UseLimitation list — it is tested there.
if not (len(limits) == len(aa_groups) and not any(map(blank, limits))):
    raise AssertionError((
    "every group carries a UseLimitation — blank counts as missing", limits))
if not (1 <= int(pol.findtext("YearsUntilRenewal")) <= 3):
    raise AssertionError("schema bounds YearsUntilRenewal 1-3")
if not (1 <= int(pol.findtext("WeeksCancelRequest")) <= 8):
    raise AssertionError("schema bounds WeeksCancelRequest 1-8")
if not (0 <= int(pol.findtext("EmbargoLength")) <= 12):
    raise AssertionError("schema bounds EmbargoLength 0-12 months")
if not (pol.findtext("DisplayResearchStatement") in ("yes", "no")):
    raise AssertionError("must be present to be read")
if not (0 < n_pubmed < n_pubs):
    raise AssertionError(("fewer Pubmed ELEMENTS than Publication elements — counting "
                               "distinct PMIDs instead passes when two entries repeat one",
                               n_pubmed, n_pmids, n_pubs))
if not (ver == declared(cat[PHS])): raise AssertionError("agree with the catalogue before you trust the tree")
if not (versioned == []): raise AssertionError(("a versioned _id is a silent miss", versioned))
# 4b's ordering assertion ran above, before the XML it governs was read. What is left is the
# consent disagreement, which needs BOTH sides to carry actual codes: an empty list differs
# from any non-empty one, so `set(a) != set(b)` passes on a route that published nothing —
# and a list is truthy whatever is in it, so [None] and [""] pass a bare `if ftp401`.
if not (ftp401 and not any(map(blank, ftp401))):
    raise AssertionError((
    "the tree must publish real consent codes here; None, empty, whitespace and "
    "zero-width are all absence",
    ftp401))
if not (cons401 and not any(map(blank, cons401))):
    raise AssertionError((
    "the catalogue must publish real consent codes here", cons401))
if not (set(ftp401) != set(cons401)): raise AssertionError("and they must disagree about consent")
# 4c: the absence is the claim. `listing()` has already established that the body IS this
# directory's index, so zero var_reports is a fact about the study. The stylesheet count is
# reported, not asserted: an index with no stylesheets at all is still a real empty index.
if not (reports == []): raise AssertionError(("phs000215 publishes no var_report", reports))
# The bash blocks carry the same origin rule written in another language, so each side checks
# the spellings the other accepts — otherwise "one rule" is two rules that happen to agree.
# These two are controls on the rule, not observations about dbGaP.
if not (within("https://DBGAP-API.NCBI.NLM.NIH.GOV.:443/fhir/x1?x", FHIR_ROOT)):
    raise AssertionError("a trailing dot with an explicit port is the same origin")
if not (not within("https://dbgap-api.ncbi.nlm.nih.gov.evil.example/fhir/x1", FHIR_ROOT)):
    raise AssertionError("a host that merely starts with ours is not the same origin")
# 4d asserts a sum, so it must have rows to sum: `0 == 0 < 4718` satisfies the chain while
# proving nothing. Require the per-group rows to exist and to be non-empty first.
if not (grp313 and all(n > 0 for n in grp313.values())):
    raise AssertionError(("no non-empty .cN rows parsed", grp313))
if not (sum(grp313.values()) == subjects(cat["phs000313"]) < whole313):
    raise AssertionError((grp313, whole313))
print("\nMetadata only. No individual-level genotype or phenotype data was requested.")
```

**Expect**

Invariants — true regardless of which version dbGaP has released, so a failure means this
skill is wrong about the source:

- The version directory listing parses, and sorting numerically picks the newest release.
  Each listing is checked to be the Apache index for the path that was asked for, because
  every absence this block reports is read out of a listing in which nothing matched, and an
  error page served with HTTP 200 matches nothing either.
- `Configuration/ConsentGroups` is **empty** for this study while `AuthorizedAccess`
  carries the code. This is the assertion that matters: it is what proves the two-location
  merge is necessary and not defensive padding.
- Every consent group has a `UseLimitation` string, and it is the authoritative text —
  never the code alone.
- `Policy` values stay inside the exchange schema's ranges — `YearsUntilRenewal` 1–3,
  `WeeksCancelRequest` 1–8, `EmbargoLength` 0–12.
- `DisplayResearchStatement` is present, because whether a research statement is published
  is a fact a reader must know before drafting one.
- Fewer `Pubmed` **elements** than `Publication` elements — most studies mix PMID references
  with free-text journal citations, so counting `Publication` overstates what you can
  resolve. Elements, not distinct PMIDs: two `Publication` entries repeating one PMID leave
  the distinct count below the publication count while the claim above has stopped holding.
- Not one request in the block touches an individual-level file, and none can.

Each of those is asserted, not only printed. The reason is narrow: **an invariant that is
printed and not asserted is prose.** This block is a test only to the extent that it fails
when one of them stops holding. An empty `UseLimitation`, an embargo of 13 months and a
missing `DisplayResearchStatement` all passed an earlier version of it, because those three
lines printed a value and checked nothing.

Two things the block deliberately does **not** assert, because `catalogue()` has already
refused them for all three studies before any comparison runs: that a record exists for each
accession asked for, and that each record's identifier belongs to the study it was filed
under. An assertion repeating a check made upstream cannot fail, and an assertion that
cannot fail is not a check — it is a comment that looks like one.

The four counter-example assertions, each of which fails silently if the shortcut is
re-introduced:

- **4a** — `?_id=<versioned accession>` returns HTTP 200 with `"total": 0` and no error.
  Ask the catalogue with the accession dbGaP prints and the study disappears; in a batch
  it disappears without shrinking the batch. Split on the first `.` before you ask. The
  probe goes through the same reader as every other call, so an error `OperationOutcome`
  that happens to carry `"total": 0` is refused rather than counted as the expected
  emptiness — an error and an empty result are the two things this check exists to keep
  apart, and reading `doc["total"]` straight out of the body conflates them.
- **4b** — the FTP tree's newest version for `phs000401` is `v1.p1` while dbGaP declares
  `v19.p17`, and the two disagree about the consent groups. Trusting the tree here
  reports a study as general research use when dbGaP now publishes it as
  health/medical/biomedical only with IRB documentation required. Cross-check the
  accession or you will never see it. The assertion compares the two versions **in order**,
  because staleness is an ordering: `declared != newest-on-tree` is also satisfied by a tree
  that is *ahead* of the catalogue, and by a catalogue that answered with nothing at all. It
  runs before the XML it governs is read, so a tree that has moved fails on the ordering
  rather than on whatever the fetch happens to do next.
- **4c** — `phs000215` publishes **zero** `var_report` files behind an HTTP 200 directory
  listing, so any per-group subject count that indexes `[0]` raises `IndexError` rather
  than returning a number. Absence here is a real answer: this study's N is not published.
  The stylesheet count is **printed, not asserted**: an index with no files at all is still
  a real index and still establishes zero `var_report`s, so requiring the two stylesheets
  raised a false alarm on exactly that case. What carries the claim instead is `listing()`,
  which proves the body is this directory's index — a maintenance page returned with HTTP
  200 also holds no `var_report`, and would otherwise pass this off as a fact about the
  study.
- **4d** — `phs000313`'s subject table has 4,718 rows, its one consent group has 2,105,
  and dbGaP declares 2,105 subjects. The 2,613 difference is the `NRUP` group, which no
  applicant can ever reach. `sum(groups) == declared` is the check to make — a check, not an
  invariant. How often it holds across the catalogue has not been measured here, so do not
  carry a rate for it; what is known is that it fails in three distinct ways. `phs000145` has several subject
  tables and the wrong one is smaller; `phs003067` has a tree *ahead* of the catalogue, so
  the declared figure is the older release's; `phs000128` has multiple rows per subject, so
  neither the grouped sum nor the bare row matches. Report a mismatch, do not assert it away;
  `sum(groups) == whole-study row` is not, and asserting the second one raises a false
  alarm on every study with un-consented subjects in its pedigree. The assertion first
  requires the `.cN` rows to exist and to be non-empty, because `sum([]) == 0 < 4,718` is a
  chain that passes on a table from which nothing was parsed at all.

Observed 2026-12-18 against `phs000215.v2.p1`, `phs000401`, `phs000313` and dbGaP FHIR
API `x1` — the version strings and counts move when dbGaP re-versions a study, so a
mismatch there is drift to investigate; a failure of one of the four assertions above
means this skill is wrong about the source:

```
versions on tree  : ['v1.p1', 'v2.p1']
newest on tree    : phs000215.v2.p1
declared by dbGaP : phs000215.v2.p1
study name        : Genome-Wide Association Analysis of Biomarkers in the InCHIANTI and BLSA
study types       : ['Population', 'Longitudinal']
DAC               : NIA
consent  (Config) : []
consent  (AuthAcc): ['GRU'] -> ['Summary level data available for use.']
consent  (FHIR)   : ['GRU']
renewal / cancel  : 1 yr / 8 wk
embargo (months)  : 0
statement public  : yes
DUC pdf           : BLSA_and_InCHIANTI_GWAS_Iron_Level_Study_DUC.pdf
linked PMIDs      : 5 Pubmed elements / 5 distinct PMIDs of 6 Publication entries

4a versioned _id  : HTTP 200, a searchset Bundle, 0 entries
4b phs000401      : tree phs000401.v1.p1 ['GRU', 'NPU']  ->  dbGaP declares phs000401.v19.p17 ['HMB-IRB-MDS', 'HMB-IRB-NPU-MDS']
4c var_reports    : 0 in phs000215, in a listing of 2 .xsl stylesheets
4d phs000313      : whole-study row 4718, groups {'c1': 2105} sum 2105, dbGaP declares 2105 subjects

Metadata only. No individual-level genotype or phenotype data was requested.
```

## When not to use this

- **You need the data, and you have no institutional route to applying.** This skill will
  tell you precisely what you cannot have. That is genuinely useful for a feasibility memo
  and useless as a source of data.
- **You want open human genomic data now.** Aggregate allele frequencies, GWAS summary
  statistics and reference panels are published without an application by other resources.
  A summary-level question should not go through dbGaP's front door at all.
- **You want variable-level phenotype detail across many studies.** That lives in the
  `pheno_variable_summaries` data dictionaries, one file per dataset. This skill reads them
  for subject counts; harvesting thousands of them is a different job.
- **The cohort you want is not in dbGaP.** Absence is a real answer and worth reporting as
  one, rather than substituting a study that merely sounds similar. Report it as what it is:
  the terms you searched, the index you searched, and the date — a title search that found
  nothing is a fact about that search before it is a fact about dbGaP.

## Sources

- dbGaP — https://dbgap.ncbi.nlm.nih.gov/home
- Authorized Access system — https://dbgap.ncbi.nlm.nih.gov/aa/wga.cgi
- Public study tree — https://ftp.ncbi.nlm.nih.gov/dbgap/studies/
- Study catalogue API — https://dbgap-api.ncbi.nlm.nih.gov/fhir/x1/ResearchStudy/
- Exchange schema, published beside each study's XML — `dbGaPEx2.1.5.xsd`
- Mailman et al. (2007) *Nature Genetics* 39, 1181-1186 — https://doi.org/10.1038/ng1007-1181
- Tryka et al. (2014) *Nucleic Acids Research* 42, D975-D979 — https://doi.org/10.1093/nar/gkt1211

dbGaP study metadata is a work of the US federal government and is in the public domain.
The individual-level genotype and phenotype data it describes is not, and is governed by
each study's Data Use Certification.
