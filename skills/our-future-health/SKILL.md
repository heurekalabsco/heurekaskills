---
name: our-future-health
description: Navigate Our Future Health, the UK cohort of 2.8 million consented adults, from its openly published documentation — what each data release contains and when, participant counts by data type, and the 1,209 variables of the v15 data dictionary with types, units and joins — and report how to apply for Trusted Research Environment access. Never fetches participant data.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [our-future-health, cohort, epidemiology, controlled-access, public-data]
covers: [our future health, ofh, uk cohort, trusted research environment, tre, dnanexus, data release, data dictionary, codings, questionnaire, clinic measurements, blood pressure, point of care lipids, lipids, clinical chemistry, plasma biomarkers, genotype array, imputed genotypes, genetic ancestry, polygenic risk score, linked health records, hospital episode statistics, cancer registry, national diabetes audit, death registration, lsoa, msoa, participant counts, access application, registered researcher]
papers: [doi:10.1093/ije/dyaf171]
access: [open, controlled]
datasets: [https://ourfuturehealth.gitbook.io/our-future-health/llms.txt, https://ourfuturehealth.gitbook.io/our-future-health/data-releases/current-data-release.md, https://ourfuturehealth.gitbook.io/our-future-health/data-releases/2026-data-releases/release-15.md, https://a.storyblok.com/f/228028/x/f5648cb489/our_future_health_data_dictionary_v15.xlsx]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-13
  against: Our Future Health documentation (GitBook Markdown pages and llms.txt, 59 index entries) and research site of 2026-12-13 / data release 15 (released 2026-12-03) / data dictionary v15 (137,448 bytes, last modified 2026-11-23, 1,209 variables in 8 sheets) / Python 3.14.6 standard library / macOS
  executed: 4
  unverified: 0
---

# Our Future Health — releases, data dictionary and the access route

Our Future Health (OFH) is a UK research programme recruiting up to 5 million adults. Consented
participants complete a baseline questionnaire; many attend a clinic appointment (blood pressure,
anthropometry, a finger-prick lipid profile, a blood sample); a subset has genotype array data,
imputed genotypes and polygenic risk scores; and most are linked to NHS England hospital, cancer,
prescribing, diabetes-audit and death records.

**Participant data is controlled.** It is analysed only inside the OFH Trusted Research
Environment (TRE), a DNAnexus platform, by approved registered researchers. This skill works only
on what OFH publishes openly: the documentation site, the release notes and the data dictionary.
It tells you what exists, how big it is, how the tables join and how to apply. It never fetches,
and cannot fetch, a participant's data.

Use it to plan a study before applying: which variables exist, in which table, with which units
and codings; how many participants have each data type in the current release; and what the
application involves.

## Terms of use

The documentation and the dictionary are published openly for researchers, and the docs site
offers a Markdown version of every page and an `llms.txt` index for agents. Neither carries an
open-data licence: the research site says © Our Future Health, and no licence is stated on the
dictionary or the docs. So read them, plan with them and cite them, but **do not redistribute**
the dictionary or copy the documentation wholesale. Point readers to OFH's own pages instead.

Access to participant data is governed separately, by the Registered Researcher Terms and
Conditions and the Resource Terms and Conditions signed when applying (see
[Requesting access](#requesting-access)).

## The data model

- **Releases.** Data reaches the TRE in numbered releases, listed from Release 4 (October 2023) to
  Release 15 (3 December 2026). Each release has its own page. The current-release summary and the
  Release 15 page list headline counts as bullets ("2,256,064 participants with completed baseline
  health questionnaires"); older release pages state them in prose, which the helper does not
  parse.
- **Entities.** Each table in the TRE is an *entity*: `participant`, `questionnaire`,
  `clinic_measurements`, `poct_lipid_profile`, `lipids_clinical_chemistry`, five geography tables
  (`country_region`, `lsoa`, `msoa`, `data_zones`, `intermediate_zones`), fifteen NHS England linked
  tables (`nhse_eng_inpat`, `nhse_eng_outpat`, `nhse_eng_ecds`, the cancer registry and pathway
  tables, `nhse_eng_primcare_meds`, three National Diabetes Audit tables, `nhse_engwal_deaths`
  and others), and the genetic datasets.
- **Joins.** `participant.PID` is the global key. Every other table carries `PID` with
  `referenced_entity_field = participant:PID` and `relationship = many_to_one`: all 24 of them in
  the v15 dictionary. A participant can have many rows in a linked table.
- **The data dictionary** is an Excel workbook, one sheet per data area, read with the standard
  library: cells are mapped by column letter, a blank header cell raises rather than shifting
  columns, phonetic annotations in rich text are ignored, Excel's `_xHHHH_` escapes are decoded,
  and date-formatted cells are converted to ISO dates using the workbook's 1900 or 1904 epoch
  (v15 has none). Seven sheets share one
  13-column layout for table variables: `entity, name, type, primary_key_type, coding_name,
  is_sparse_coding, is_multi_select, referenced_entity_field, relationship, folder_path, title,
  units, description`. The `genetic_data` sheet has its own 14-column layout, describing files
  (`file_name`, `vcf_field`, `level`) rather than table columns. Categorical variables name a
  `coding_name`, whose values are in the separate codings workbook.
- **Counts drift.** Every release adds participants. The figures on this page are dated; the
  helper reads the live pages.

Release 15, read 2026-12-13:

| Data | Participants |
|---|---|
| Completed baseline questionnaire | 2,256,064 |
| Geographical data | 2,213,747 |
| Clinic measurements | 1,610,113 |
| POCT lipid profile | 1,162,677 |
| Lipids and clinical chemistry (plasma) | 265,990 |
| Genotype array and imputed genotypes | 753,861 |
| Linked to an NHS number (of whom 2,475,189 have at least one record) | 2,520,368 |

## Find what a release contains

Write the helper once (Python standard library only):

```bash
cat > ofh.py <<'PYEOF'
"""Our Future Health open documentation: release pages, the docs index, the data dictionary.
Standard library only. Reads what OFH publishes openly; never touches participant data."""
import datetime, hashlib, html.parser, http.client, json, os, re, socket, tempfile, time, urllib.error, urllib.request, zipfile
import xml.etree.ElementTree as ET

DOCS = "https://ourfuturehealth.gitbook.io/our-future-health"
DATA_PAGE = "https://research.ourfuturehealth.org.uk/data-and-cohort/"
UA = {"User-Agent": "heurekaskills-our-future-health/1.0 (python urllib)"}
MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August",
          "September", "October", "November", "December"]
ENTITY_COLS = ["entity", "name", "type", "primary_key_type", "coding_name", "is_sparse_coding",
               "is_multi_select", "referenced_entity_field", "relationship", "folder_path",
               "title", "units", "description"]
GENETIC_COLS = ["Dataset", "name", "type", "category", "entity", "file", "file_name",
                "coding_name", "level", "field_type", "vcf_field", "units", "values", "description"]
XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
CURRENT = f"{DOCS}/data-releases/current-data-release.md"
SHEETS = {"participant", "questionnaire", "clinic_measurements", "poct_lipid_profile", "lipids_clinical_chemistry",
          "participant_geographies", "linked_nhse_health_records", "genetic_data"}  # the v15 sheet set
MIN_VARIABLES = 1000  # v15 has 1,209; a much smaller workbook is not the dictionary
HEADLINE = {"participants with completed baseline health questionnaires", "participants with clinic measurements data",
            "participants with genotype array data and imputed genotype data", "participants successfully linked to an NHS number"}


class NotFound(Exception):
    """The docs site answered with its own 'Page Not Found' page (served as HTTP 200)."""


class RequestFailed(Exception):
    """No usable answer: HTTP error, timeout, truncated or wrong-type body."""


class LayoutChanged(Exception):
    """The page or file no longer has the structure this helper parses. Re-read it by hand."""


def fetch(url, kind, tries=3):
    """Body of a complete 200 response. kind: 'md' or 'html' (text) or 'xlsx' (bytes)."""
    last = None
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                if r.status != 200:
                    raise RequestFailed(f"{url}: HTTP {r.status}, expected 200")
                ctype = (r.headers.get("Content-Type") or "").split(";")[0].strip().lower()
                length = r.headers.get("Content-Length")
                body = r.read()
                if length is not None and len(body) != int(length):
                    raise RequestFailed(f"{url}: truncated body ({len(body)} of {length} bytes)")
                headers = {k.lower(): v for k, v in r.headers.items()}
            break
        except urllib.error.HTTPError as e:
            last = RequestFailed(f"{url}: HTTP {e.code}")
            if e.code < 500 and e.code != 429:
                raise last
        except (urllib.error.URLError, socket.timeout, http.client.HTTPException, OSError) as e:
            last = RequestFailed(f"{url}: {e}")
        time.sleep(2 ** attempt)
    else:
        raise last
    want = {"md": ("text/markdown", "text/plain"), "html": ("text/html",), "xlsx": (XLSX,)}[kind]
    if ctype not in want:
        raise RequestFailed(f"{url}: expected {want[0]}, got {ctype or 'no content type'}")
    if kind == "xlsx":
        if not body.startswith(b"PK"):
            raise RequestFailed(f"{url}: not a zip/xlsx body")
        return body, headers
    try:
        text = body.decode("utf-8-sig")  # drops a leading BOM, which would hide the checks below
    except UnicodeDecodeError as e:
        raise RequestFailed(f"{url}: not UTF-8 ({e})")
    if kind == "md":
        if text.lstrip().startswith("<"):
            raise RequestFailed(f"{url}: HTML where Markdown was expected")
        if re.search(r"^# Page Not Found\s*$", text, re.M):
            raise NotFound(url)
    return text


ENTRY = re.compile(r"^(?P<indent> *)- \[(?P<title>[^\]]+)\]\((?P<url>https://[^)\s]+)\)(?::\s*(?P<desc>.+))?$")


def index(text=None):
    """The docs index (llms.txt) as rows: title, url, description, depth. Every line is accounted for."""
    text = fetch(f"{DOCS}/llms.txt", "md") if text is None else text
    lines, rows, seen_pages = text.splitlines(), [], False
    for n, line in enumerate(lines, 1):
        if not line.strip() or line.startswith("> "):
            continue
        if line == "# Our Future Health" and n == 1:
            continue
        if line == "## Pages":
            seen_pages = True
            continue
        m = ENTRY.match(line)
        if not m or not seen_pages or len(m["indent"]) % 2:
            raise LayoutChanged(f"llms.txt line {n} not understood: {line[:80]!r}")
        rows.append({"title": m["title"].strip(), "url": m["url"],
                     "description": (m["desc"] or "").strip(), "depth": len(m["indent"]) // 2})
    cur = [r for r in rows if r["title"] == "Current data release"]
    if len(cur) != 1 or cur[0]["url"] != CURRENT:
        raise LayoutChanged(f"llms.txt: expected one 'Current data release' entry pointing to {CURRENT}")
    return rows


def page(url):
    """A docs page as Markdown, without the index note GitBook prepends."""
    if not (url.startswith(DOCS + "/") and url.endswith(".md")):
        raise ValueError(f"not a docs Markdown URL: {url}")
    text = fetch(url, "md")
    return "\n".join(l for l in text.splitlines() if not l.startswith("> For the complete documentation index"))


def _date(day, month, year):
    if month not in MONTHS:
        raise LayoutChanged(f"unknown month {month!r}")
    try:
        return datetime.date(int(year), MONTHS.index(month) + 1, int(day)).isoformat()
    except ValueError as e:
        raise LayoutChanged(f"impossible date {day} {month} {year}: {e}")


BULLET = re.compile(r"^\s*(?:[*-]|\d+[.)])\s+(.*)$")
COUNT = re.compile(r"^(?:\*\*)?(\d{1,3}(?:,\d{3})*)(?:\*\*)? (participants? .+?)(?:&#x20;)?\s*$")  # Release 14 bolds the number


def _counts(lines):
    """Every bullet in a block must be '<number> participants ...'; anything else raises. Returns label -> count."""
    out = {}
    for line in lines:
        b = BULLET.match(line)
        if not b:
            continue
        m = COUNT.match(b[1].strip())
        if not m:
            raise LayoutChanged(f"count bullet not understood: {line.strip()[:80]!r}")
        label = m[2].split(",")[0].strip()  # the clause before any qualifier; the two pages word qualifiers differently
        if label in out:
            raise LayoutChanged(f"count label repeated: {label!r}")
        out[label] = int(m[1].replace(",", ""))
    return out


def _block(lines, start):
    """Lines from start up to (not including) the next heading, horizontal rule or file embed."""
    out = []
    for line in lines[start:]:
        if line.startswith("#") or line.strip() in ("***", "---") or line.startswith("{%"):
            break
        out.append(line)
    return out


def current_release(text=None):
    """Release number, page URL, release date and headline counts from 'Current data release'."""
    text = page(CURRENT) if text is None else text
    lines = text.splitlines()
    hits = [i for i, l in enumerate(lines) if re.search(r"The current data release is \[Release \d+\]", l)]
    if len(hits) != 1:
        raise LayoutChanged(f"current-release page: expected one release sentence, found {len(hits)}")
    m = re.search(r"The current data release is \[Release (\d+)\]\((https://[^)\s]+\.md)\) \(([A-Z][a-z]+) (\d{4})\)", lines[hits[0]])
    if not m:
        raise LayoutChanged("current-release page: release sentence not in the expected form")
    section = _block(lines, hits[0] + 1)
    dates = [re.search(r"(?:was |It was )?released on (?:the )?(\d{1,2})(?:st|nd|rd|th)? of ([A-Z][a-z]+) (\d{4})", l)
             for l in section if not re.search(r"\bdue\b", l)]
    dates = [d for d in dates if d]
    if len(dates) != 1:
        raise LayoutChanged(f"current-release section: expected one release date, found {len(dates)}")
    released = _date(*dates[0].groups())
    if (dates[0][2], dates[0][3]) != (m[3], m[4]):
        raise LayoutChanged(f"release date {released} disagrees with the release month {m[3]} {m[4]}")
    counts = _counts(section)
    missing = HEADLINE - set(counts)
    if missing:
        raise LayoutChanged(f"current-release section lacks headline counts: {sorted(missing)}")
    return {"number": int(m[1]), "url": m[2], "month": f"{m[3]} {m[4]}", "released": released, "counts": counts}


def release(number, rows=None):
    """One release page, found through the index: its URL, release date and headline counts."""
    rows = index() if rows is None else rows
    hits = [r for r in rows if r["title"] == f"Release {number}"]
    if len(hits) != 1:
        raise NotFound(f"Release {number}: {len(hits)} index entries")
    lines = page(hits[0]["url"]).splitlines()
    title = [i for i, l in enumerate(lines) if l.strip() == f"# Release {number}"]
    if len(title) != 1:
        raise LayoutChanged(f"Release {number}: page title not found")
    intro = " ".join(_block(lines, title[0] + 1))
    found = re.findall(r"(?:available to researchers on|released on) (\d{1,2})(?:st|nd|rd|th)? (?:of )?([A-Z][a-z]+) (\d{4})", intro)
    ordinals = {int(o) for o in re.findall(r"\b(\d+)(?:st|nd|rd|th) data releas", intro)}
    if len(found) != 1 or (ordinals and ordinals != {number}):
        raise LayoutChanged(f"Release {number}: expected one release date for this release in the opening line, "
                            f"found {len(found)} (ordinals {sorted(ordinals)})")
    d = found[0]
    inc = [i for i, l in enumerate(lines) if l.startswith("### What data is included")]
    if len(inc) != 1:
        raise LayoutChanged(f"Release {number}: no 'What data is included' section")
    try:
        counts = _counts(_block(lines, inc[0] + 1))
    except LayoutChanged:
        counts = None  # this page's bullets are not all "<number> participants ..." (Release 14): read it by hand
    return {"number": number, "url": hits[0]["url"], "released": _date(*d), "counts": counts}


class _Links(html.parser.HTMLParser):
    """Collects href values of real <a> elements (comments and data-href are ignored by construction)."""
    def __init__(self):
        super().__init__()
        self.hrefs = []

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            self.hrefs += [v for k, v in attrs if k == "href" and v]


def dictionary_link(html_text=None):
    """(version, URL) of the data dictionary linked from the research site's Data and cohort page."""
    html_text = fetch(DATA_PAGE, "html") if html_text is None else html_text
    p = _Links()
    p.feed(html_text)
    links = sorted({(int(m[2]), m[1]) for m in (re.fullmatch(r"(https://\S+/our_future_health_data_dictionary_v(\d+)\.xlsx)", h) for h in p.hrefs) if m})
    if len(links) != 1:
        raise LayoutChanged(f"expected one data-dictionary link, found {len(links)}")
    return links[0]


def _sha(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def _valid(path):
    """True if the file parses as a dictionary with the expected sheets."""
    try:
        fields = dictionary(path)
        return SHEETS <= {f["sheet"] for f in fields} and len(fields) >= MIN_VARIABLES
    except (LayoutChanged, zipfile.BadZipFile, KeyError, ET.ParseError, OSError):
        return False


def download(url, path):
    """Save the dictionary once. Reused only if its digest matches and it parses; else fetched again.
    A new copy is validated in full before it replaces anything."""
    side = path + ".sha256.json"
    if os.path.exists(path) and os.path.exists(side):
        try:
            meta = json.load(open(side))
            if (isinstance(meta, dict) and meta.get("url") == url and meta.get("size") == os.path.getsize(path)
                    and meta.get("sha256") == _sha(path) and _valid(path)):
                return path
        except (ValueError, OSError):
            pass
    body, headers = fetch(url, "xlsx")
    folder = os.path.dirname(os.path.abspath(path))
    fd, tmp = tempfile.mkstemp(dir=folder, suffix=".part")
    tmp2 = None
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(body)
        if not _valid(tmp):
            raise RequestFailed(f"{url}: not a readable data dictionary")
        meta = {"url": url, "size": len(body), "sha256": hashlib.sha256(body).hexdigest(),
                "etag": headers.get("etag"), "last_modified": headers.get("last-modified")}
        fd2, tmp2 = tempfile.mkstemp(dir=folder, suffix=".json")
        with os.fdopen(fd2, "w") as f:
            json.dump(meta, f)
        # Workbook first, then its digest. If the second step fails, the digest no longer matches
        # the workbook, so the next call fetches again: a mismatched pair is never reused.
        os.replace(tmp, path)
        os.replace(tmp2, side)
    finally:
        for t in (tmp, tmp2):
            if t and os.path.exists(t):
                os.unlink(t)
    return path


M = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
REL = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"


def _col(ref):
    letters = re.match(r"[A-Z]+", ref or "")
    if not letters:
        raise LayoutChanged(f"cell without a column reference: {ref!r}")
    n = 0
    for ch in letters.group():
        n = n * 26 + ord(ch) - 64
    return n - 1


def _text(node):
    """Visible text of a shared or inline string: plain <t> and rich-run <r><t>, never phonetic <rPh>.
    Excel's _xHHHH_ escapes (e.g. _x000D_ for a carriage return) are decoded."""
    parts = [t.text or "" for t in node.findall(M + "t")]
    parts += [t.text or "" for r in node.findall(M + "r") for t in r.findall(M + "t")]
    return re.sub(r"_x([0-9A-Fa-f]{4})_", lambda m: chr(int(m[1], 16)), "".join(parts))


DATE_FMTS = set(range(14, 23)) | {45, 46, 47}


def _date_styles(z):
    if "xl/styles.xml" not in z.namelist():
        return set()
    st = ET.fromstring(z.read("xl/styles.xml"))
    custom = {int(n.get("numFmtId")) for n in st.iter(M + "numFmt")
              if re.search(r"[dmy]", re.sub(r'"[^"]*"|\[[^]]*\]', "", n.get("formatCode") or ""), re.I)}
    xfs = st.find(M + "cellXfs")
    return {i for i, x in enumerate(xfs if xfs is not None else []) if int(x.get("numFmtId", 0)) in DATE_FMTS | custom}


def _target(t):
    return t.lstrip("/") if t.startswith("/") else "xl/" + t


def dictionary(path):
    """Every documented variable as a dict: sheet plus that sheet's header fields. Layout is checked:
    a blank header, a value under no header, or an unknown header layout raises LayoutChanged."""
    with zipfile.ZipFile(path) as z:
        names = set(z.namelist())
        shared = [_text(si) for si in ET.fromstring(z.read("xl/sharedStrings.xml"))] if "xl/sharedStrings.xml" in names else []
        dates = _date_styles(z)
        rels = {r.get("Id"): r.get("Target") for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))}
        wb = ET.fromstring(z.read("xl/workbook.xml"))
        pr = wb.find(M + "workbookPr")
        epoch = datetime.date(1904, 1, 1) if pr is not None and pr.get("date1904") in ("1", "true") else datetime.date(1899, 12, 30)
        out = []
        for sheet in wb.find(M + "sheets"):
            name, rid = sheet.get("name"), sheet.get(REL + "id")
            if rid not in rels or _target(rels[rid]) not in names:
                raise LayoutChanged(f"sheet {name!r}: worksheet part not found")
            grid = []
            for row in ET.fromstring(z.read(_target(rels[rid]))).iter(M + "row"):
                cells = {}
                for c in row.findall(M + "c"):
                    v, t = c.find(M + "v"), c.get("t")
                    if t == "s" and v is not None:
                        val = shared[int(v.text)]
                    elif t == "inlineStr":
                        isn = c.find(M + "is")
                        val = _text(isn) if isn is not None else ""
                    elif v is not None and c.get("s") and int(c.get("s")) in dates and t in (None, "n"):
                        val = (epoch + datetime.timedelta(days=float(v.text))).isoformat()
                    else:
                        val = v.text if v is not None else None
                    cells[_col(c.get("r"))] = (val or "").strip()
                grid.append(cells)
            if name == "README":
                continue
            head = grid[0] if grid else {}
            used = sorted(k for k, v in head.items() if v)
            if used != list(range(len(used))):
                raise LayoutChanged(f"sheet {name!r}: blank or missing header cell")
            header = [head[k] for k in used]
            if header not in (ENTITY_COLS, GENETIC_COLS):
                raise LayoutChanged(f"sheet {name!r}: header {header[:4]}... not a known layout")
            for i, cells in enumerate(grid[1:], 2):
                if not any(cells.values()):
                    continue
                stray = [k for k, v in cells.items() if v and k >= len(header)]
                if stray:
                    raise LayoutChanged(f"sheet {name!r} row {i}: value outside the header columns")
                rec = {h: cells.get(k, "") for k, h in enumerate(header)}
                if not rec["name"] or not rec["type"]:
                    raise LayoutChanged(f"sheet {name!r} row {i}: missing name or type")
                rec["sheet"] = name
                out.append(rec)
    if not out:
        raise LayoutChanged("dictionary has no variables")
    return out


def find(fields, entity=None, text=None):
    """Variables in one entity and/or whose name, title or description contains text (case-insensitive)."""
    t = (text or "").lower()
    return [f for f in fields
            if (entity is None or f.get("entity") == entity)
            and (not t or t in " ".join([f["name"], f.get("title", ""), f.get("description", "")]).lower())]
PYEOF
python3 -c "import ofh; print('helper ready')"
```

Three traps the helper handles:

- **A missing page answers HTTP 200.** GitBook serves `# Page Not Found` as Markdown with status
  200. `fetch` turns that into `NotFound`; a plain status check would read it as a real page.
- **The headline counts are prose, not data.** The helper reads only the current release's own
  section (from its release sentence to the next heading). Every bullet there (`*`, `-` or
  numbered) must be "<number> participants ..." with properly grouped digits, the four headline
  labels (questionnaire, clinic measurements, genotype, NHS linkage) must all be present, and
  anything else raises `LayoutChanged`. Counts are keyed by label (the clause
  before any comma, because the two pages word the qualifiers differently). The date must be the
  section's own explicit "released on" statement (a "due" date is ignored) and a real calendar
  date; on a release page, the opening line must name only that release. It does not guess.
- **The dictionary link changes every release.** It is a hashed URL on OFH's file host, linked
  from the research site's *Data and cohort* page. `dictionary_link()` reads real `<a href>` links
  only and expects exactly one. The workbook itself carries no version string (its README sheet
  has none, and its properties hold only a sensitivity label), so the version is the filename's;
  the helper instead checks, before caching, that the file parses as a dictionary with every v15
  sheet and at least 1,000 variables.
- **Only a complete answer counts.** `fetch` accepts HTTP 200 only, checks the length, strips a
  byte-order mark before its HTML and Page Not Found checks, and the index's *Current data release*
  entry must point to the expected page.

```python
import ofh

rows = ofh.index()
cur = ofh.current_release()
print(f"Release {cur['number']} ({cur['month']}), released {cur['released']}")
for label, n in cur["counts"].items():
    print(f"  {n:>10,}  {label}")

# the release page should agree with the summary page, label by label
rel = ofh.release(cur["number"], rows)
print("release page agrees:", rel["released"] == cur["released"] and rel["counts"] == cur["counts"])

# when did recent releases land?
for n in range(cur["number"], cur["number"] - 4, -1):
    print(f"  Release {n}: {ofh.release(n, rows)['released']}")
```

Output, 2026-12-13:

```text
Release 15 (December 2026), released 2026-12-03
   2,256,064  participants with completed baseline health questionnaires
   1,610,113  participants with clinic measurements data
   1,162,677  participants with POCT lipid profile data
     265,990  participants with lipids and clinical chemistry data
   2,213,747  participants with geographical data
     753,861  participants with genotype array data and imputed genotype data
   2,520,368  participants successfully linked to an NHS number
release page agrees: True
  Release 15: 2026-12-03
  Release 14: 2026-05-28
  Release 13: 2025-12-11
  Release 12: 2025-09-17
```

`release(n)` parses the release date for Release 5 onward. Its `counts` are a dict only when every
bullet in the page's "What data is included" section is a participant count: `{}` for Releases
5–13, which state counts in prose, and `None` for Release 14, whose bullets mix counts with
sentences. Read those pages by hand. Release 4's page has no "What data is included" section and
raises `LayoutChanged`. `current_release()` is strict: a bullet that is not a count raises.

## Find variables in the data dictionary

```python
import collections, ofh

version, url = ofh.dictionary_link()
fields = ofh.dictionary(ofh.download(url, f"ofh_data_dictionary_v{version}.xlsx"))
print(f"dictionary v{version}: {len(fields)} variables")
for sheet, n in collections.Counter(f["sheet"] for f in fields).most_common():
    print(f"  {sheet:28} {n}")

# variables in one table, with units
for f in ofh.find(fields, entity="lipids_clinical_chemistry")[2:6]:
    print(f"  {f['name']:6} {f['type']:7} {f['units']:8} {f['description'][:60]}")

# search across tables
for f in ofh.find(fields, text="hba1c")[:4]:
    print(f"  {f['entity']}.{f['name']}: {f['description'][:60]}")
```

Output, 2026-12-13:

```text
dictionary v15: 1209 variables
  linked_nhse_health_records   659
  questionnaire                359
  genetic_data                 90
  clinic_measurements          34
  poct_lipid_profile           19
  lipids_clinical_chemistry    18
  participant_geographies      16
  participant                  14
  TC     float   mmol/L   Total cholesterol (TC) concentration in millimoles per litre
  TG     float   mmol/L   Triglyceride (TG) concentration in millimoles per litre (mmo
  HDL    float   mmol/L   High-Density Lipoprotein (HDL) cholesterol concentration in 
  LDL    float   mmol/L   Low-Density Lipoprotein (LDL) cholesterol concentration in m
  nhse_eng_nda_core.ALL_3_TREATMENT_TARGETS: Flag for whether the person met all 3 targets for HBA1c (58m
  nhse_eng_nda_core.ALL_8_CARE_PROCESSES: Flag for whether the person received all 8 care processes in
  nhse_eng_nda_core.CLEAN_MMOL_HBA1C_VALUE: Latest HbA1c reading during the period.
  nhse_eng_nda_core.CLEAN_PERCENTAGE_HBA1C_VALUE: HBA1c value converted to HBA1c percentage
```

Search matches substrings, so `hba1c` finds flags *about* HbA1c as well as the measurement itself.
Read the descriptions, and check `units`, before choosing a variable. The dictionary documents
variables; it says nothing about how many participants have a non-missing value for each.

## Requesting access

Participant data is reached only through the TRE. The route, as published on OFH's
[Apply to access the data](https://research.ourfuturehealth.org.uk/apply-to-access-the-data/) page
(read 2026-12-13):

1. **Create a researcher account** on the OFH researcher portal.
2. **Become a registered researcher.** You must work for, or be a supervised student of, a
   university, a charity, the NHS, or an organisation involved in health research, and the
   organisation must meet OFH's eligible-organisations policy. The application asks for a form,
   agreement to the Registered Researcher Terms and Conditions, and evidence of
   information-governance training covering UK GDPR within the last 12 months. OFH aims to reply
   within 2 weeks. Check OFH's list of countries from which access is accepted before applying.
3. **Apply for the study.** The study application (data requested, plain-language summary,
   collaborators, a signature from an authorised representative of the organisation) goes to
   OFH's Access Board, which aims to reply within 60 days. Approved study summaries are published
   on the HDR UK Innovation Gateway. Each collaborating organisation signs the Resource Terms and
   Conditions. Access from outside the UK, the EEA and countries covered by UK adequacy
   regulations may need an International Data Transfer Agreement.
4. **Pay the access fee** once approved. For commercial research organisations the fee depends on
   the type and size of the organisation; OFH's partnerships team quotes it.
5. **Analyse in the TRE.** Data stays in the TRE. Annual study reports, a publication submission
   form and an end-of-study declaration follow.

The application text and signatures are the researcher's own; this skill drafts none of them. It
can help find the variables to list in the study application.

## Get the files

| File | Where | Size (v15) | Notes |
|---|---|---|---|
| Docs index | `https://ourfuturehealth.gitbook.io/our-future-health/llms.txt` | ~16 KB | every docs page, with a description |
| Current release summary | `…/our-future-health/data-releases/current-data-release.md` | ~4 KB | names the current release and its counts |
| Data dictionary | linked from [Data and cohort](https://research.ourfuturehealth.org.uk/data-and-cohort/) | 137 KB | xlsx; one sheet per data area |
| Codings | linked from the same page | 13.5 MB | xlsx; the values of every `coding_name` |
| Self-reported disease and medication prevalence | linked from the same page | — | xlsx summary tables |
| Synthetic data generator | [github.com/ourfuturehealth/ofh-synthetic-data-generator](https://github.com/ourfuturehealth/ofh-synthetic-data-generator) | — | not statistically representative |

The Data and cohort page is HTML. It is not in `datasets:`, because the nightly link check reads
an HTML answer as a login page; Try it fetches it live, so a broken page fails Try it.

## Joining to other skills

- **uk-biobank**: the other large UK cohort. Its field catalogue is open and its participant data
  controlled, like OFH's. Variable names differ; join on concepts, never on names.
- **all-of-us**: the US equivalent, also analysed in a controlled cloud workbench.
- **dbgap**: US controlled-access studies. OFH data is not on dbGaP.

## Try it

**Data:** OFH's live documentation pages, the research site's Data and cohort page and the data
dictionary it links. **Run:** the block writes its own copy of the helper and the checks into a
fresh directory. **Expect:** the invariants below hold across releases; a new release changes the
counts, not the checks. If the dictionary lags behind a new release, Try it says so and fails:
that is drift to report, not a bug in the skill.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > ofh.py <<'PYEOF'
"""Our Future Health open documentation: release pages, the docs index, the data dictionary.
Standard library only. Reads what OFH publishes openly; never touches participant data."""
import datetime, hashlib, html.parser, http.client, json, os, re, socket, tempfile, time, urllib.error, urllib.request, zipfile
import xml.etree.ElementTree as ET

DOCS = "https://ourfuturehealth.gitbook.io/our-future-health"
DATA_PAGE = "https://research.ourfuturehealth.org.uk/data-and-cohort/"
UA = {"User-Agent": "heurekaskills-our-future-health/1.0 (python urllib)"}
MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August",
          "September", "October", "November", "December"]
ENTITY_COLS = ["entity", "name", "type", "primary_key_type", "coding_name", "is_sparse_coding",
               "is_multi_select", "referenced_entity_field", "relationship", "folder_path",
               "title", "units", "description"]
GENETIC_COLS = ["Dataset", "name", "type", "category", "entity", "file", "file_name",
                "coding_name", "level", "field_type", "vcf_field", "units", "values", "description"]
XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
CURRENT = f"{DOCS}/data-releases/current-data-release.md"
SHEETS = {"participant", "questionnaire", "clinic_measurements", "poct_lipid_profile", "lipids_clinical_chemistry",
          "participant_geographies", "linked_nhse_health_records", "genetic_data"}  # the v15 sheet set
MIN_VARIABLES = 1000  # v15 has 1,209; a much smaller workbook is not the dictionary
HEADLINE = {"participants with completed baseline health questionnaires", "participants with clinic measurements data",
            "participants with genotype array data and imputed genotype data", "participants successfully linked to an NHS number"}


class NotFound(Exception):
    """The docs site answered with its own 'Page Not Found' page (served as HTTP 200)."""


class RequestFailed(Exception):
    """No usable answer: HTTP error, timeout, truncated or wrong-type body."""


class LayoutChanged(Exception):
    """The page or file no longer has the structure this helper parses. Re-read it by hand."""


def fetch(url, kind, tries=3):
    """Body of a complete 200 response. kind: 'md' or 'html' (text) or 'xlsx' (bytes)."""
    last = None
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                if r.status != 200:
                    raise RequestFailed(f"{url}: HTTP {r.status}, expected 200")
                ctype = (r.headers.get("Content-Type") or "").split(";")[0].strip().lower()
                length = r.headers.get("Content-Length")
                body = r.read()
                if length is not None and len(body) != int(length):
                    raise RequestFailed(f"{url}: truncated body ({len(body)} of {length} bytes)")
                headers = {k.lower(): v for k, v in r.headers.items()}
            break
        except urllib.error.HTTPError as e:
            last = RequestFailed(f"{url}: HTTP {e.code}")
            if e.code < 500 and e.code != 429:
                raise last
        except (urllib.error.URLError, socket.timeout, http.client.HTTPException, OSError) as e:
            last = RequestFailed(f"{url}: {e}")
        time.sleep(2 ** attempt)
    else:
        raise last
    want = {"md": ("text/markdown", "text/plain"), "html": ("text/html",), "xlsx": (XLSX,)}[kind]
    if ctype not in want:
        raise RequestFailed(f"{url}: expected {want[0]}, got {ctype or 'no content type'}")
    if kind == "xlsx":
        if not body.startswith(b"PK"):
            raise RequestFailed(f"{url}: not a zip/xlsx body")
        return body, headers
    try:
        text = body.decode("utf-8-sig")  # drops a leading BOM, which would hide the checks below
    except UnicodeDecodeError as e:
        raise RequestFailed(f"{url}: not UTF-8 ({e})")
    if kind == "md":
        if text.lstrip().startswith("<"):
            raise RequestFailed(f"{url}: HTML where Markdown was expected")
        if re.search(r"^# Page Not Found\s*$", text, re.M):
            raise NotFound(url)
    return text


ENTRY = re.compile(r"^(?P<indent> *)- \[(?P<title>[^\]]+)\]\((?P<url>https://[^)\s]+)\)(?::\s*(?P<desc>.+))?$")


def index(text=None):
    """The docs index (llms.txt) as rows: title, url, description, depth. Every line is accounted for."""
    text = fetch(f"{DOCS}/llms.txt", "md") if text is None else text
    lines, rows, seen_pages = text.splitlines(), [], False
    for n, line in enumerate(lines, 1):
        if not line.strip() or line.startswith("> "):
            continue
        if line == "# Our Future Health" and n == 1:
            continue
        if line == "## Pages":
            seen_pages = True
            continue
        m = ENTRY.match(line)
        if not m or not seen_pages or len(m["indent"]) % 2:
            raise LayoutChanged(f"llms.txt line {n} not understood: {line[:80]!r}")
        rows.append({"title": m["title"].strip(), "url": m["url"],
                     "description": (m["desc"] or "").strip(), "depth": len(m["indent"]) // 2})
    cur = [r for r in rows if r["title"] == "Current data release"]
    if len(cur) != 1 or cur[0]["url"] != CURRENT:
        raise LayoutChanged(f"llms.txt: expected one 'Current data release' entry pointing to {CURRENT}")
    return rows


def page(url):
    """A docs page as Markdown, without the index note GitBook prepends."""
    if not (url.startswith(DOCS + "/") and url.endswith(".md")):
        raise ValueError(f"not a docs Markdown URL: {url}")
    text = fetch(url, "md")
    return "\n".join(l for l in text.splitlines() if not l.startswith("> For the complete documentation index"))


def _date(day, month, year):
    if month not in MONTHS:
        raise LayoutChanged(f"unknown month {month!r}")
    try:
        return datetime.date(int(year), MONTHS.index(month) + 1, int(day)).isoformat()
    except ValueError as e:
        raise LayoutChanged(f"impossible date {day} {month} {year}: {e}")


BULLET = re.compile(r"^\s*(?:[*-]|\d+[.)])\s+(.*)$")
COUNT = re.compile(r"^(?:\*\*)?(\d{1,3}(?:,\d{3})*)(?:\*\*)? (participants? .+?)(?:&#x20;)?\s*$")  # Release 14 bolds the number


def _counts(lines):
    """Every bullet in a block must be '<number> participants ...'; anything else raises. Returns label -> count."""
    out = {}
    for line in lines:
        b = BULLET.match(line)
        if not b:
            continue
        m = COUNT.match(b[1].strip())
        if not m:
            raise LayoutChanged(f"count bullet not understood: {line.strip()[:80]!r}")
        label = m[2].split(",")[0].strip()  # the clause before any qualifier; the two pages word qualifiers differently
        if label in out:
            raise LayoutChanged(f"count label repeated: {label!r}")
        out[label] = int(m[1].replace(",", ""))
    return out


def _block(lines, start):
    """Lines from start up to (not including) the next heading, horizontal rule or file embed."""
    out = []
    for line in lines[start:]:
        if line.startswith("#") or line.strip() in ("***", "---") or line.startswith("{%"):
            break
        out.append(line)
    return out


def current_release(text=None):
    """Release number, page URL, release date and headline counts from 'Current data release'."""
    text = page(CURRENT) if text is None else text
    lines = text.splitlines()
    hits = [i for i, l in enumerate(lines) if re.search(r"The current data release is \[Release \d+\]", l)]
    if len(hits) != 1:
        raise LayoutChanged(f"current-release page: expected one release sentence, found {len(hits)}")
    m = re.search(r"The current data release is \[Release (\d+)\]\((https://[^)\s]+\.md)\) \(([A-Z][a-z]+) (\d{4})\)", lines[hits[0]])
    if not m:
        raise LayoutChanged("current-release page: release sentence not in the expected form")
    section = _block(lines, hits[0] + 1)
    dates = [re.search(r"(?:was |It was )?released on (?:the )?(\d{1,2})(?:st|nd|rd|th)? of ([A-Z][a-z]+) (\d{4})", l)
             for l in section if not re.search(r"\bdue\b", l)]
    dates = [d for d in dates if d]
    if len(dates) != 1:
        raise LayoutChanged(f"current-release section: expected one release date, found {len(dates)}")
    released = _date(*dates[0].groups())
    if (dates[0][2], dates[0][3]) != (m[3], m[4]):
        raise LayoutChanged(f"release date {released} disagrees with the release month {m[3]} {m[4]}")
    counts = _counts(section)
    missing = HEADLINE - set(counts)
    if missing:
        raise LayoutChanged(f"current-release section lacks headline counts: {sorted(missing)}")
    return {"number": int(m[1]), "url": m[2], "month": f"{m[3]} {m[4]}", "released": released, "counts": counts}


def release(number, rows=None):
    """One release page, found through the index: its URL, release date and headline counts."""
    rows = index() if rows is None else rows
    hits = [r for r in rows if r["title"] == f"Release {number}"]
    if len(hits) != 1:
        raise NotFound(f"Release {number}: {len(hits)} index entries")
    lines = page(hits[0]["url"]).splitlines()
    title = [i for i, l in enumerate(lines) if l.strip() == f"# Release {number}"]
    if len(title) != 1:
        raise LayoutChanged(f"Release {number}: page title not found")
    intro = " ".join(_block(lines, title[0] + 1))
    found = re.findall(r"(?:available to researchers on|released on) (\d{1,2})(?:st|nd|rd|th)? (?:of )?([A-Z][a-z]+) (\d{4})", intro)
    ordinals = {int(o) for o in re.findall(r"\b(\d+)(?:st|nd|rd|th) data releas", intro)}
    if len(found) != 1 or (ordinals and ordinals != {number}):
        raise LayoutChanged(f"Release {number}: expected one release date for this release in the opening line, "
                            f"found {len(found)} (ordinals {sorted(ordinals)})")
    d = found[0]
    inc = [i for i, l in enumerate(lines) if l.startswith("### What data is included")]
    if len(inc) != 1:
        raise LayoutChanged(f"Release {number}: no 'What data is included' section")
    try:
        counts = _counts(_block(lines, inc[0] + 1))
    except LayoutChanged:
        counts = None  # this page's bullets are not all "<number> participants ..." (Release 14): read it by hand
    return {"number": number, "url": hits[0]["url"], "released": _date(*d), "counts": counts}


class _Links(html.parser.HTMLParser):
    """Collects href values of real <a> elements (comments and data-href are ignored by construction)."""
    def __init__(self):
        super().__init__()
        self.hrefs = []

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            self.hrefs += [v for k, v in attrs if k == "href" and v]


def dictionary_link(html_text=None):
    """(version, URL) of the data dictionary linked from the research site's Data and cohort page."""
    html_text = fetch(DATA_PAGE, "html") if html_text is None else html_text
    p = _Links()
    p.feed(html_text)
    links = sorted({(int(m[2]), m[1]) for m in (re.fullmatch(r"(https://\S+/our_future_health_data_dictionary_v(\d+)\.xlsx)", h) for h in p.hrefs) if m})
    if len(links) != 1:
        raise LayoutChanged(f"expected one data-dictionary link, found {len(links)}")
    return links[0]


def _sha(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def _valid(path):
    """True if the file parses as a dictionary with the expected sheets."""
    try:
        fields = dictionary(path)
        return SHEETS <= {f["sheet"] for f in fields} and len(fields) >= MIN_VARIABLES
    except (LayoutChanged, zipfile.BadZipFile, KeyError, ET.ParseError, OSError):
        return False


def download(url, path):
    """Save the dictionary once. Reused only if its digest matches and it parses; else fetched again.
    A new copy is validated in full before it replaces anything."""
    side = path + ".sha256.json"
    if os.path.exists(path) and os.path.exists(side):
        try:
            meta = json.load(open(side))
            if (isinstance(meta, dict) and meta.get("url") == url and meta.get("size") == os.path.getsize(path)
                    and meta.get("sha256") == _sha(path) and _valid(path)):
                return path
        except (ValueError, OSError):
            pass
    body, headers = fetch(url, "xlsx")
    folder = os.path.dirname(os.path.abspath(path))
    fd, tmp = tempfile.mkstemp(dir=folder, suffix=".part")
    tmp2 = None
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(body)
        if not _valid(tmp):
            raise RequestFailed(f"{url}: not a readable data dictionary")
        meta = {"url": url, "size": len(body), "sha256": hashlib.sha256(body).hexdigest(),
                "etag": headers.get("etag"), "last_modified": headers.get("last-modified")}
        fd2, tmp2 = tempfile.mkstemp(dir=folder, suffix=".json")
        with os.fdopen(fd2, "w") as f:
            json.dump(meta, f)
        # Workbook first, then its digest. If the second step fails, the digest no longer matches
        # the workbook, so the next call fetches again: a mismatched pair is never reused.
        os.replace(tmp, path)
        os.replace(tmp2, side)
    finally:
        for t in (tmp, tmp2):
            if t and os.path.exists(t):
                os.unlink(t)
    return path


M = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
REL = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"


def _col(ref):
    letters = re.match(r"[A-Z]+", ref or "")
    if not letters:
        raise LayoutChanged(f"cell without a column reference: {ref!r}")
    n = 0
    for ch in letters.group():
        n = n * 26 + ord(ch) - 64
    return n - 1


def _text(node):
    """Visible text of a shared or inline string: plain <t> and rich-run <r><t>, never phonetic <rPh>.
    Excel's _xHHHH_ escapes (e.g. _x000D_ for a carriage return) are decoded."""
    parts = [t.text or "" for t in node.findall(M + "t")]
    parts += [t.text or "" for r in node.findall(M + "r") for t in r.findall(M + "t")]
    return re.sub(r"_x([0-9A-Fa-f]{4})_", lambda m: chr(int(m[1], 16)), "".join(parts))


DATE_FMTS = set(range(14, 23)) | {45, 46, 47}


def _date_styles(z):
    if "xl/styles.xml" not in z.namelist():
        return set()
    st = ET.fromstring(z.read("xl/styles.xml"))
    custom = {int(n.get("numFmtId")) for n in st.iter(M + "numFmt")
              if re.search(r"[dmy]", re.sub(r'"[^"]*"|\[[^]]*\]', "", n.get("formatCode") or ""), re.I)}
    xfs = st.find(M + "cellXfs")
    return {i for i, x in enumerate(xfs if xfs is not None else []) if int(x.get("numFmtId", 0)) in DATE_FMTS | custom}


def _target(t):
    return t.lstrip("/") if t.startswith("/") else "xl/" + t


def dictionary(path):
    """Every documented variable as a dict: sheet plus that sheet's header fields. Layout is checked:
    a blank header, a value under no header, or an unknown header layout raises LayoutChanged."""
    with zipfile.ZipFile(path) as z:
        names = set(z.namelist())
        shared = [_text(si) for si in ET.fromstring(z.read("xl/sharedStrings.xml"))] if "xl/sharedStrings.xml" in names else []
        dates = _date_styles(z)
        rels = {r.get("Id"): r.get("Target") for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))}
        wb = ET.fromstring(z.read("xl/workbook.xml"))
        pr = wb.find(M + "workbookPr")
        epoch = datetime.date(1904, 1, 1) if pr is not None and pr.get("date1904") in ("1", "true") else datetime.date(1899, 12, 30)
        out = []
        for sheet in wb.find(M + "sheets"):
            name, rid = sheet.get("name"), sheet.get(REL + "id")
            if rid not in rels or _target(rels[rid]) not in names:
                raise LayoutChanged(f"sheet {name!r}: worksheet part not found")
            grid = []
            for row in ET.fromstring(z.read(_target(rels[rid]))).iter(M + "row"):
                cells = {}
                for c in row.findall(M + "c"):
                    v, t = c.find(M + "v"), c.get("t")
                    if t == "s" and v is not None:
                        val = shared[int(v.text)]
                    elif t == "inlineStr":
                        isn = c.find(M + "is")
                        val = _text(isn) if isn is not None else ""
                    elif v is not None and c.get("s") and int(c.get("s")) in dates and t in (None, "n"):
                        val = (epoch + datetime.timedelta(days=float(v.text))).isoformat()
                    else:
                        val = v.text if v is not None else None
                    cells[_col(c.get("r"))] = (val or "").strip()
                grid.append(cells)
            if name == "README":
                continue
            head = grid[0] if grid else {}
            used = sorted(k for k, v in head.items() if v)
            if used != list(range(len(used))):
                raise LayoutChanged(f"sheet {name!r}: blank or missing header cell")
            header = [head[k] for k in used]
            if header not in (ENTITY_COLS, GENETIC_COLS):
                raise LayoutChanged(f"sheet {name!r}: header {header[:4]}... not a known layout")
            for i, cells in enumerate(grid[1:], 2):
                if not any(cells.values()):
                    continue
                stray = [k for k, v in cells.items() if v and k >= len(header)]
                if stray:
                    raise LayoutChanged(f"sheet {name!r} row {i}: value outside the header columns")
                rec = {h: cells.get(k, "") for k, h in enumerate(header)}
                if not rec["name"] or not rec["type"]:
                    raise LayoutChanged(f"sheet {name!r} row {i}: missing name or type")
                rec["sheet"] = name
                out.append(rec)
    if not out:
        raise LayoutChanged("dictionary has no variables")
    return out


def find(fields, entity=None, text=None):
    """Variables in one entity and/or whose name, title or description contains text (case-insensitive)."""
    t = (text or "").lower()
    return [f for f in fields
            if (entity is None or f.get("entity") == entity)
            and (not t or t in " ".join([f["name"], f.get("title", ""), f.get("description", "")]).lower())]
PYEOF
cat > checks.py <<'PYEOF'
"""Try it checks for the our-future-health skill: live invariants, then stubbed failure paths."""
import datetime, io, json, os, re, sys, tempfile, zipfile
import ofh

ok = lambda msg: print("ok  ", msg)


def expect(exc, fn, why):
    try:
        fn()
    except exc:
        ok(why)
        return
    except Exception as e:
        raise SystemExit(f"FAIL {why}: raised {type(e).__name__}: {e}")
    raise SystemExit(f"FAIL {why}: nothing raised")


def check(cond, why):
    if not cond:
        raise SystemExit(f"FAIL {why}")
    ok(why)


# ---- live -------------------------------------------------------------------------------------------
rows = ofh.index()
cur = ofh.current_release()
n = cur["number"]
entry = [r for r in rows if r["title"] == f"Release {n}"]
released = datetime.date.fromisoformat(cur["released"])
check(n >= 15 and released >= datetime.date(2026, 12, 3) and cur["month"].endswith(str(released.year)),
      f"current release {n}, released {cur['released']} (a real date, in the stated month)")
check(all(r["url"].startswith(ofh.DOCS + "/") for r in rows) and len(entry) == 1 and entry[0]["url"] == cur["url"]
      and [r["url"] for r in rows if r["title"] == "Current data release"] == [ofh.CURRENT],
      "every index link is on the docs site; 'Current data release' and the Release entry point where expected")
labels = ["participants with completed baseline health questionnaires", "participants with clinic measurements data",
          "participants with genotype array data and imputed genotype data", "participants successfully linked to an NHS number"]
check(all(cur["counts"].get(k, 0) > 0 for k in labels)
      and cur["counts"][labels[2]] < cur["counts"][labels[1]] < cur["counts"][labels[0]],
      f"{len(cur['counts'])} headline counts by label, genotype < clinic < questionnaire")
rel = ofh.release(n, rows)
check(rel["released"] == cur["released"] and rel["counts"] == cur["counts"],
      "the release page carries the same date and the same count under every label")
expect(ofh.NotFound, lambda: ofh.page(f"{ofh.DOCS}/data-releases/2026-data-releases/release-99.md"),
       "a missing page (HTTP 200 'Page Not Found') raises NotFound")
v, url = ofh.dictionary_link()
check(v == n, f"the linked data dictionary is v{v}, matching release {n}")
work = tempfile.mkdtemp()
fields = ofh.dictionary(ofh.download(url, os.path.join(work, f"dict_v{v}.xlsx")))
sheets = {f["sheet"] for f in fields}
check(len(fields) >= 1000 and {"participant", "questionnaire", "genetic_data"} <= sheets,
      f"{len(fields)} variables across {len(sheets)} sheets")
pid = [f for f in fields if f.get("entity") == "participant" and f["name"] == "PID"]
check(len(pid) == 1 and pid[0]["primary_key_type"] == "global", "participant.PID is the global key")
ents = {f["entity"] for f in fields if f["sheet"] != "genetic_data"} - {"participant"}
joined = {e for e in ents if sum(1 for f in fields if f.get("entity") == e and f["name"] == "PID"
                                 and f["referenced_entity_field"] == "participant:PID" and f["relationship"] == "many_to_one") == 1}
check(ents and joined == ents, f"all {len(ents)} other tables join to participant on PID (many_to_one)")
tc = [f for f in ofh.find(fields, entity="lipids_clinical_chemistry") if f["name"] == "TC"]
check(len(tc) == 1 and tc[0]["units"] == "mmol/L", "lipids_clinical_chemistry.TC is documented in mmol/L")

# ---- stubbed failure paths -----------------------------------------------------------------------------
real_fetch = ofh.fetch


class Resp(io.BytesIO):
    def __init__(self, body, ctype, length=None, status=200):
        super().__init__(body)
        self.headers = {"Content-Type": ctype}
        if length is not None:
            self.headers["Content-Length"] = str(length)
        self.status = status

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


def with_urlopen(resp, fn):
    real = ofh.urllib.request.urlopen
    ofh.urllib.request.urlopen = lambda *a, **k: resp
    try:
        return fn()
    finally:
        ofh.urllib.request.urlopen = real


expect(ofh.RequestFailed, lambda: with_urlopen(Resp(b"<!doctype html><p>hi", "text/html"),
       lambda: ofh.fetch(ofh.DOCS + "/x.md", "md")), "HTML served for a Markdown page raises RequestFailed")
expect(ofh.RequestFailed, lambda: with_urlopen(Resp(b"# Release 15", "application/octet-stream"),
       lambda: ofh.fetch(ofh.DOCS + "/x.md", "md")), "a body with the wrong content type raises RequestFailed")
expect(ofh.RequestFailed, lambda: with_urlopen(Resp(b"<html><body>error</body></html>", "text/markdown"),
       lambda: ofh.fetch(ofh.DOCS + "/x.md", "md")), "an HTML body labelled as Markdown raises RequestFailed")
expect(ofh.RequestFailed, lambda: with_urlopen(Resp(b"# Release", "text/markdown", length=500),
       lambda: ofh.fetch(ofh.DOCS + "/x.md", "md")), "a truncated body raises RequestFailed")
expect(ofh.RequestFailed, lambda: with_urlopen(Resp(b"# Our Future Health\n", "text/markdown", status=206),
       lambda: ofh.fetch(ofh.DOCS + "/llms.txt", "md")), "a 206 partial response raises RequestFailed")
expect(ofh.NotFound, lambda: with_urlopen(Resp("\ufeff# Page Not Found\n".encode(), "text/markdown"),
       lambda: ofh.fetch(ofh.DOCS + "/x.md", "md")), "'Page Not Found' behind a BOM still raises NotFound")
expect(ofh.RequestFailed, lambda: with_urlopen(Resp("\ufeff<html>x</html>".encode(), "text/markdown"),
       lambda: ofh.fetch(ofh.DOCS + "/x.md", "md")), "HTML behind a BOM still raises RequestFailed")
expect(ofh.RequestFailed, lambda: with_urlopen(Resp(b"not a zip", ofh.XLSX),
       lambda: ofh.fetch("https://example.org/d.xlsx", "xlsx")), "a non-zip body for an xlsx raises RequestFailed")
good_index = f"# Our Future Health\n\n## Pages\n\n- [Current data release]({ofh.CURRENT}): y\n"
check(len(ofh.index(good_index)) == 1, "a minimal well-formed index parses")
expect(ofh.LayoutChanged, lambda: ofh.index(good_index + "Something new\n"), "an unknown index line raises LayoutChanged")
expect(ofh.LayoutChanged, lambda: ofh.index(good_index.replace("Current data release", "Releases")),
       "an index without 'Current data release' raises LayoutChanged")
expect(ofh.LayoutChanged, lambda: ofh.index(good_index.replace(ofh.CURRENT, ofh.DOCS + "/welcome.md")),
       "a 'Current data release' entry pointing elsewhere raises LayoutChanged")
H = sorted(ofh.HEADLINE)
page_ok = ("Release 14 was released on 28th of May 2026.\n\n"
           "The current data release is [Release 16](https://ourfuturehealth.gitbook.io/our-future-health/r.md) (May 2027).\n"
           "The next release is due to be released on 1st of November 2027.\n"
           "It was released on 2nd of May 2027 and includes:\n\n"
           f"* 1,000 {H[0]}\n- 2 {H[1]}\n1. 3 {H[2]}\n* 4 {H[3]}, of which 3 have a record\n\n"
           "### 2026 data releases\n\n* 9 participants in an older release\n")
got = ofh.current_release(page_ok)
check(got["released"] == "2027-05-02" and got["counts"] == {H[0]: 1000, H[1]: 2, H[2]: 3, H[3]: 4},
      "a current-release page parses: its own released date (not 'due'), *, - and numbered bullets, nothing from later headings")
expect(ofh.LayoutChanged, lambda: ofh.current_release(page_ok.replace(f"* 4 {H[3]}, of which 3 have a record\n", "")),
       "a missing headline count raises LayoutChanged")
expect(ofh.LayoutChanged, lambda: ofh.current_release(page_ok.replace("1,000", "10,00")),
       "a badly grouped number raises LayoutChanged")
expect(ofh.LayoutChanged, lambda: ofh.current_release(page_ok.replace("2nd of May 2027", "31st of June 2027").replace("(May 2027)", "(June 2027)")),
       "an impossible release date (31 June) raises LayoutChanged")
expect(ofh.LayoutChanged, lambda: ofh.current_release(page_ok.replace("1. 3 ", "1. 3 ").replace("\n\n### 2026", "\n* about three more participants\n\n### 2026")),
       "a bullet that is not a count raises LayoutChanged (it is not skipped)")
expect(ofh.LayoutChanged, lambda: ofh.current_release(page_ok.replace("current data release is", "latest is")),
       "a current-release page without the release sentence raises LayoutChanged")
one = '<a href="https://a.storyblok.com/f/1/x/aa/our_future_health_data_dictionary_v16.xlsx">'
check(ofh.dictionary_link(one) == (16, "https://a.storyblok.com/f/1/x/aa/our_future_health_data_dictionary_v16.xlsx"),
      "one dictionary link parses")
expect(ofh.LayoutChanged, lambda: ofh.dictionary_link(""), "no dictionary link raises LayoutChanged")
expect(ofh.LayoutChanged, lambda: ofh.dictionary_link("<!-- " + one + " -->"), "a commented-out link is not a dictionary link")
expect(ofh.LayoutChanged, lambda: ofh.dictionary_link(one.replace("<a href=", "<span data-href=")), "a data-href attribute is not a dictionary link")
expect(ofh.LayoutChanged, lambda: ofh.dictionary_link(one + one.replace("v16", "v17")),
       "two dictionary links raise LayoutChanged")
expect(ValueError, lambda: ofh.page("https://example.org/x.md"), "page() refuses a URL off the docs site")
real_page = ofh.page
stub_rows = [{"title": "Release 16", "url": ofh.DOCS + "/r16.md", "description": "", "depth": 1}]
ofh.page = lambda u: "# Release 16\n\nInformation about the 15th data release, made available to researchers on 3 December 2026\n\n### What data is included\n"
expect(ofh.LayoutChanged, lambda: ofh.release(16, stub_rows), "a release page whose opening line names another release raises")
ofh.page = lambda u: "# Release 16\n\nMade available to researchers on 3 May 2027; the previous data was released on 3 December 2026\n\n### What data is included\n"
expect(ofh.LayoutChanged, lambda: ofh.release(16, stub_rows), "two release dates in the opening line raise (ambiguous)")
ofh.page = real_page


def make_xlsx(path, header, rows, target="worksheets/sheet1.xml", extra_sheets=(), date1904=False, raw_cells=""):
    cell = lambda ref, v: "" if v is None else f'<c r="{ref}" t="inlineStr"><is><t>{v}</t></is></c>'
    col = lambda i: chr(65 + i)
    body = "".join(f'<row r="{r + 1}">' + "".join(cell(f"{col(i)}{r + 1}", v) for i, v in enumerate(vals))
                   + (raw_cells if r == 1 else "") + "</row>" for r, vals in enumerate([header] + rows))
    sheets = '<sheet name="participant" sheetId="1" r:id="rId1"/>' + "".join(
        f'<sheet name="{n}" sheetId="{i + 2}" r:id="rId{i + 2}"/>' for i, n in enumerate(extra_sheets))
    relx = f'<Relationship Id="rId1" Target="{target}"/>' + "".join(
        f'<Relationship Id="rId{i + 2}" Target="worksheets/sheet1.xml"/>' for i, _ in enumerate(extra_sheets))
    ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
    with zipfile.ZipFile(path, "w") as z:
        pr = '<workbookPr date1904="1"/>' if date1904 else ""
        z.writestr("xl/workbook.xml", f'<workbook {ns}>{pr}<sheets>{sheets}</sheets></workbook>')
        if raw_cells:
            z.writestr("xl/styles.xml", '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
                       '<cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>')
        z.writestr("xl/_rels/workbook.xml.rels", '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                   f'{relx}</Relationships>')
        z.writestr("xl/worksheets/sheet1.xml", f'<worksheet {ns}><sheetData>{body}</sheetData></worksheet>')


x = os.path.join(work, "stub.xlsx")
make_xlsx(x, ofh.ENTITY_COLS, [["participant", "PID", "string", "global"] + [""] * 9])
check(len(ofh.dictionary(x)) == 1, "a minimal well-formed dictionary parses")
make_xlsx(x, ofh.ENTITY_COLS[:-1] + ["notes"], [["participant", "PID", "string"]])
expect(ofh.LayoutChanged, lambda: ofh.dictionary(x), "a changed sheet header raises LayoutChanged")
make_xlsx(x, ofh.ENTITY_COLS, [["participant", "", "string"]])
expect(ofh.LayoutChanged, lambda: ofh.dictionary(x), "a variable row without a name raises LayoutChanged")
make_xlsx(x, ofh.ENTITY_COLS[:3] + [None] + ofh.ENTITY_COLS[3:], [["participant", "PID", "string", "", "global"]])
expect(ofh.LayoutChanged, lambda: ofh.dictionary(x), "a blank header cell raises (columns are never shifted)")
make_xlsx(x, ofh.ENTITY_COLS, [["participant", "PID", "string", "global"] + [""] * 9], target="/xl/worksheets/sheet1.xml")
check(ofh.dictionary(x)[0]["primary_key_type"] == "global", "an absolute worksheet target resolves")
rich = os.path.join(work, "rich.xlsx")
with zipfile.ZipFile(x) as zin, zipfile.ZipFile(rich, "w") as zout:
    for item in zin.namelist():
        data = zin.read(item)
        if item.endswith("sheet1.xml"):
            data = data.replace(b"<is><t>PID</t></is>", b"<is><r><t>P</t></r><r><t>ID</t></r><rPh sb=\"0\" eb=\"1\"><t>PHON</t></rPh></is>", 1)
        zout.writestr(item, data)
check([f["name"] for f in ofh.dictionary(rich)] == ["PID"], "rich-text runs join and phonetic runs are ignored")
row = ["participant", "PID", "string", "global", "", "", "", "", "", "", "", ""]
make_xlsx(x, ofh.ENTITY_COLS, [row], raw_cells='<c r="M2" s="1"><v>0</v></c>')
check(ofh.dictionary(x)[0]["description"] == "1899-12-30", "a date-formatted cell uses the 1900 epoch by default")
make_xlsx(x, ofh.ENTITY_COLS, [row], raw_cells='<c r="M2" s="1"><v>0</v></c>', date1904=True)
check(ofh.dictionary(x)[0]["description"] == "1904-01-01", "date1904 workbooks use the 1904 epoch")
make_xlsx(x, ofh.ENTITY_COLS, [["participant", "PID", "string", "global"] + [""] * 8 + ["line one_x000D__x000A_line two"]])
check(ofh.dictionary(x)[0]["description"] == "line one\r\nline two", "Excel _xHHHH_ escapes are decoded")

# cache: only a full dictionary is cached; a corrupt copy is replaced; a failed refresh never leaves a usable bad pair
target = os.path.join(work, "cache.xlsx")
make_xlsx(target, ofh.ENTITY_COLS, [["participant", "PID", "string", "global"] + [""] * 9],
          extra_sheets=("questionnaire", "genetic_data_skip"))
bad_layout = open(target, "rb").read()
make_xlsx(target + ".few", ofh.ENTITY_COLS, [["participant", "PID", "string", "global"] + [""] * 9],
          extra_sheets=tuple(sorted(ofh.SHEETS - {"participant"})))
check(not ofh._valid(target + ".few"), "a workbook with every v15 sheet but too few variables is not valid")
ofh.fetch = lambda u, kind, tries=3: (bad_layout, {})
expect(ofh.RequestFailed, lambda: ofh.download("https://example.org/c.xlsx", target + ".new"),
       "a workbook missing the expected sheets is refused before caching")
check(not os.path.exists(target + ".new"), "and nothing is cached")
real_valid = ofh._valid
ofh._valid = lambda p: zipfile.is_zipfile(p)
good = open(target, "rb").read()
ofh.fetch = lambda u, kind, tries=3: (good, {"etag": "e1"})
ofh.download("https://example.org/c.xlsx", target)
with open(target, "r+b") as f:
    f.seek(40)
    f.write(b"XX")
ofh.download("https://example.org/c.xlsx", target)
check(open(target, "rb").read() == good, "a corrupt cached copy (hash mismatch) is downloaded again")
real_replace = ofh.os.replace
calls = []


def flaky(a, b):
    calls.append(b)
    if b.endswith(".sha256.json"):
        raise OSError("stub: disk full on the second rename")
    return real_replace(a, b)


newer = good.replace(b"PID", b"PIX", 1)
ofh.fetch = lambda u, kind, tries=3: (newer, {"etag": "e2"})
ofh.os.replace = flaky
expect(OSError, lambda: ofh.download("https://example.org/c2.xlsx", target), "a failure on the digest rename propagates")
check(open(target, "rb").read() == newer and json.load(open(target + ".sha256.json"))["sha256"] != ofh._sha(target),
      "it leaves the new workbook beside the old digest, a pair that no longer matches")
ofh.os.replace = real_replace
fetched = []
ofh.fetch = lambda u, kind, tries=3: (fetched.append(u), (newer, {"etag": "e2"}))[1]
ofh.download("https://example.org/c2.xlsx", target)
check(fetched and json.load(open(target + ".sha256.json"))["sha256"] == ofh._sha(target),
      "after a half-finished refresh the next call fetches again and the pair agrees")
with open(target, "r+b") as f:
    f.seek(40)
    f.write(b"YY")
damaged = open(target, "rb").read()


def fail(*a, **k):
    raise ofh.RequestFailed("stub outage")


ofh.fetch = fail
expect(ofh.RequestFailed, lambda: ofh.download("https://example.org/c2.xlsx", target), "a failed refresh raises RequestFailed")
check(open(target, "rb").read() == damaged and not [p for p in os.listdir(work) if p.endswith((".part", ".json")) and "sha256" not in p],
      "and leaves the existing file and no temp file behind")
ofh._valid = real_valid
ofh.fetch = real_fetch
print("all checks passed")
PYEOF
PYTHONDONTWRITEBYTECODE=1 python3 -B checks.py
```

Expected output (the release number, date and counts in the first lines are dated observations):

```text
ok   current release 15, released 2026-12-03 (a real date, in the stated month)
ok   every index link is on the docs site; 'Current data release' and the Release entry point where expected
ok   7 headline counts by label, genotype < clinic < questionnaire
ok   the release page carries the same date and the same count under every label
ok   a missing page (HTTP 200 'Page Not Found') raises NotFound
ok   the linked data dictionary is v15, matching release 15
ok   1209 variables across 8 sheets
ok   participant.PID is the global key
ok   all 24 other tables join to participant on PID (many_to_one)
ok   lipids_clinical_chemistry.TC is documented in mmol/L
...
all checks passed
```

Each guard in the helper was broken in turn (34 mutations, among them: HTTP 200 only, truncation,
content type, zip magic, BOM stripping, HTML labelled as Markdown, Page Not Found, unknown index
line, the current-release entry's path, real calendar dates, non-count bullets, `-` bullets, the
section boundary, a date from the section's own sentence, the headline-label set, numbered
bullets, comma grouping, ignoring "due" dates, the release page's own ordinal, real `<a href>`
links only, a blank header cell, absolute worksheet targets, phonetic runs, `_xHHHH_` escapes,
the 1904 epoch, the variable floor, validating before caching, the cache hash and deleting the
cache before a refresh). Try it failed on every one.

## Sources

- Our Future Health documentation: <https://ourfuturehealth.gitbook.io/our-future-health/welcome>
- Current data release: <https://ourfuturehealth.gitbook.io/our-future-health/data-releases/current-data-release>
- Data and cohort (dictionary and codings): <https://research.ourfuturehealth.org.uk/data-and-cohort/>
- Apply to access the data: <https://research.ourfuturehealth.org.uk/apply-to-access-the-data/>
- TRE documentation (DNAnexus): <https://dnanexus.gitbook.io/ofh>
- Cohort profile: Our Future Health. *International Journal of Epidemiology* 54(6), 2025.
  doi:10.1093/ije/dyaf171
