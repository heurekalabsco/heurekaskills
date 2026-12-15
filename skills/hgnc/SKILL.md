---
name: hgnc
description: Resolve human gene symbols with HGNC (CC0, no key) — case-sensitive, in HGNC's order (approved, then previous, then alias, then withdrawn), every gene a symbol can mean listed, Ambiguous raised only for several genes within one tier or a split; merged and split HGNC ids followed to every approved successor; gene groups from md5-pinned monthly files, plus the live REST API
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, human-genetics, gene-nomenclature]
covers: [hgnc, hugo gene nomenclature committee, genenames.org, gene symbol, approved symbol, official gene symbol, previous symbol, alias symbol, gene alias, symbol synonym, withdrawn symbol, merged gene, split gene, renamed gene, hgnc id, gene group, gene family, locus type, locus group, gene nomenclature, symbol resolution, symbol checker, human, protein-coding gene, pseudogene, non-coding rna, ensembl gene id, entrez gene id, uniprot accession, mane select]
papers: [PMID:41287213, PMID:32747822]
access: [open]
datasets: [https://storage.googleapis.com/public-download-files/hgnc/archive/archive/monthly/tsv/hgnc_complete_set_2026-12-01.txt, https://storage.googleapis.com/public-download-files/hgnc/archive/archive/monthly/tsv/withdrawn_2026-12-01.txt, https://rest.genenames.org/info, https://rest.genenames.org/fetch/symbol/TP53, https://rest.genenames.org/fetch/prev_symbol/TP53, https://rest.genenames.org/fetch/alias_symbol/TP53, https://rest.genenames.org/fetch/symbol/Tp53, https://rest.genenames.org/fetch/prev_symbol/Tp53, https://rest.genenames.org/fetch/alias_symbol/Tp53, https://rest.genenames.org/fetch/symbol/FANCD, https://rest.genenames.org/fetch/prev_symbol/FANCD, https://rest.genenames.org/fetch/alias_symbol/FANCD, https://rest.genenames.org/fetch/symbol/BCHEL1, https://rest.genenames.org/fetch/prev_symbol/BCHEL1, https://rest.genenames.org/fetch/alias_symbol/BCHEL1]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: HGNC monthly files of 2026-12-01 (md5-pinned) from storage.googleapis.com/public-download-files/hgnc; HGNC REST API, lastModified 2026-12-15T13:20:55Z / Python 3.14.6 standard library / macOS 27.2
  executed: 7
  unverified: 0
---

# HGNC — approved human gene symbols, their history and their groups

The HUGO Gene Nomenclature Committee (HGNC) assigns every human gene its approved symbol and
name, its permanent `HGNC:` id, and its place in gene groups. It also records each gene's
previous symbols and aliases, and every entry it has withdrawn or merged. That history is what
makes HGNC the authority for one everyday job: turning a symbol found in a paper, a spreadsheet
or an old annotation into today's gene. The data is **CC0**: no account, no key, and no
condition on reuse.

This skill reads the **2026-12-01 monthly files**, pinned by size and md5, and answers from them.
It also reads the live REST API when today's answer matters. The resolver never guesses.
`resolve()` lists every gene a symbol can mean. `current()` takes the first tier that matches, so
an approved symbol wins over the same string as another gene's alias or previous symbol. It raises
`Ambiguous` when that tier names several genes, or when a withdrawn entry leads to several.

What HGNC adds next to the registry's neighbours:

- **`ncbi-gene`** and **`ensembl`** carry each gene's symbol and their own synonym lists, but
  not HGNC's record of which symbols are *previous* (the gene was renamed) and which are
  *aliases*, not its withdrawn and merged entries, and not its gene groups. Use them for
  sequences, coordinates and transcripts; join to them on the ids HGNC records
  (`entrez_id`, `ensembl_gene_id`).
- **`uniprot`** is the source for proteins; HGNC lists each gene's UniProt accessions in
  `uniprot_ids`.
- **`gene-ontology`** and **`msigdb`** key many gene sets by symbol. Resolve the symbols here
  first, so that a renamed gene is not silently dropped from a set.
- Mouse symbols are a different nomenclature, owned by Mouse Genome Informatics. HGNC records
  each gene's MGI id in `mgd_id`; do not resolve a mouse symbol here.

## Terms of use

HGNC's licence page, checked 2026-12-15: "all data is released under the Creative Commons
Public Domain (CC0) License. This means that any form of reuse of the content is permitted."
Attribution is not required; HGNC asks for it, and recommends citing Seal et al. 2026,
*Nucleic Acids Research*, PMID 41287213. The nomenclature rules themselves are in Bruford et
al. 2020, *Nature Genetics*, PMID 32747822.

## The data model

Every HGNC entry has a permanent id, `HGNC:<digits>`, and one of three statuses:

| Status | Where it lives | What it means |
|---|---|---|
| `Approved` | the complete set; the REST API | a current gene with an approved symbol |
| `Entry Withdrawn` | the withdrawn file; the REST API | withdrawn with no successor (often a locus later shown not to exist) |
| `Merged/Split` | the withdrawn file only | merged into one gene, or split into several; the file names them |

An approved gene carries three kinds of symbol:

- **`symbol`**: the approved symbol. Unique across approved genes.
- **`prev_symbol`**: symbols the gene had before it was renamed (`C1orf112` → `FIRRM`).
- **`alias_symbol`**: other names in use that were never approved for this gene (`p53` for `TP53`).

The ids are the join key. Symbols change; an `HGNC:` id never does, and never moves to
another gene.

### Why a symbol is not an identifier

Measured on the 2026-12-01 files:

| | count |
|---|---|
| approved genes | 45,585 |
| withdrawn entries (1,802 withdrawn, 3,490 merged or split) | 5,292 |
| previous symbols | 15,765 |
| previous symbols that name more than one current gene | 86 |
| previous symbols that are now another gene's approved symbol | 230 |
| alias symbols | 43,492 |
| aliases that name more than one gene | 1,099 |
| aliases that are another gene's approved symbol | 477 |
| further alias collisions if case is ignored | 149 |
| withdrawn symbols reused as another gene's approved symbol | 14 |
| merges into an entry that was itself later withdrawn | 39 |

So `AK3` is the approved symbol of `HGNC:17376` *and* a previous symbol of `AK4`
(`HGNC:363`). `AK6` is approved for `HGNC:49151`, was a previous symbol of `AK3`, and was also
an entry withdrawn and merged into `AK3`. `ASP` is an alias of seven genes. Taking the first
match is wrong in every one of these cases, and nothing in the match itself tells you so.

### The order HGNC resolves in

`current(symbol)` follows HGNC's own precedence, one tier at a time:

1. an **approved** symbol: that gene, even if the same string is another gene's previous symbol
   or alias (`resolve()` still lists those, so you can see the clash);
2. otherwise a **previous** symbol: one gene, or `Ambiguous` if it names several;
3. otherwise an **alias**: one gene, or `Ambiguous`. At tiers 2 and 3, if the same string was
   also a withdrawn symbol that leads to a *different* approved gene, the answer is `Ambiguous`
   with both listed. Four symbols are like this in the 2026-12-01 files; `IGO1` is an alias of
   `HGNC:5767` and was also withdrawn into `HGNC:4640`;
4. otherwise a **withdrawn** symbol: its merges are followed, through any entries that were
   themselves merged later, to every approved gene they reach. One gene is the answer; several
   (a split, at any step) raise `Ambiguous` listing them all; none raises `Withdrawn`;
5. otherwise `NotFound`.

**Matching is case-sensitive.** HGNC symbols are case-sensitive (`C1orf112`, `MIR21`, and
aliases such as `p53`), and 149 more aliases collide if case is ignored. The mouse symbol `Tp53`
is therefore *not found* here, which is correct: it is a mouse gene. The REST API ignores case;
see below.

## Set up the helper

Standard library only. It downloads the two pinned files into `hgnc_2026-12-01/`:

1. The download is read with a bounded read whose `Content-Length` must equal the pinned size.
2. Its md5 must equal the md5 that Google Cloud Storage publishes for the file (also pinned
   here), or nothing is written.
3. It is written to a temporary file and moved into place, with a `.json` sidecar recording the
   URL, release, size, md5 and sha256.
4. A cached copy whose md5 no longer matches is downloaded again. The bytes that were checked
   are the bytes that are parsed; the file is never reopened between the two.

As the files are parsed, every row is checked: the exact header, 53 fields per row (4 in the
withdrawn file), the exact row count, `HGNC:` id syntax, unique ids and symbols, status
`Approved` in the complete set, gene group names in step with their ids, and every merge
report naming either an approved gene that the complete set holds under that symbol, or another
withdrawn entry. Anything else raises `HGNCError`, never a shorter answer.

List cells (aliases, previous symbols, gene groups and the like) are `|`-separated. HGNC wraps the
whole cell in quotes when it holds a list; the csv reader removes them, and on the 2026-12-01
files no item contains a `|` or a quote, so splitting on `|` is exact. An item containing a quote
raises, because it would mean the format has changed.

```bash
cat > hgnc.py <<'PYEOF'
"""HGNC human gene nomenclature: the pinned 2026-12-01 monthly files, and the live REST API."""
import csv, hashlib, http.client, io, json, os, re, tempfile, urllib.error, urllib.parse, urllib.request

RELEASE = "2026-12-01"
BASE = "https://storage.googleapis.com/public-download-files/hgnc/archive/archive/monthly/tsv/"
REST = "https://rest.genenames.org/"
UA = "heurekaskills-hgnc/1.0"
DEST = "hgnc_2026-12-01"
# name: (file, bytes, md5 as Google Cloud Storage publishes it, exact header, columns, data rows) -- measured 2026-12-15
FILES = {
    "complete": ("hgnc_complete_set_2026-12-01.txt", 17062111, "85dc565196c99c0326337db6a590c6e0",
                 "hgnc_id\tsymbol\tname\tlocus_group\tlocus_type\tstatus\tlocation\talias_symbol\talias_name\tprev_symbol"
                 "\tprev_name\tgene_group\tgene_group_id\tdate_approved_reserved\tdate_symbol_changed\tdate_name_changed"
                 "\tdate_modified\tentrez_id\tensembl_gene_id\tvega_id\tucsc_id\tena\trefseq_accession\tccds_id\tuniprot_ids"
                 "\tpubmed_id\tmgd_id\trgd_id\tlsdb\tcosmic\tomim_id\tmirbase\thomeodb\tsnornabase\tbioparadigms_slc\torphanet"
                 "\tpseudogene.org\thorde_id\tmerops\timgt\tiuphar\tkznf_gene_catalog\tmamit-trnadb\tcd\tlncrnadb\tenzyme_id"
                 "\tintermediate_filament_db\trna_central_id\tlncipedia\tgtrnadb\tagr\tmane_select\tgencc", 53, 45585),
    "withdrawn": ("withdrawn_2026-12-01.txt", 259064, "61db803363491efd39944f09865f1835",
                  "HGNC_ID\tSTATUS\tWITHDRAWN_SYMBOL\tMERGED_INTO_REPORT(S) (i.e HGNC_ID|SYMBOL|STATUS)", 4, 5292),
}
HGNC_ID = re.compile(r"HGNC:[0-9]+")
TARGET = re.compile(r"(HGNC:[0-9]+)\|([^|,]+)\|(Approved|Entry Withdrawn|Merged/Split)")
SAFE = re.compile(r"[A-Za-z0-9._@()\u2013-]+")   # characters fetch handles; '+', '/', '#', "'", '[', '*' it does not
MULTI = ("alias_symbol", "alias_name", "prev_symbol", "prev_name", "gene_group", "gene_group_id", "uniprot_ids",
         "ccds_id", "refseq_accession", "omim_id", "mgd_id", "rgd_id", "pubmed_id", "mane_select", "ena")


class HGNCError(Exception):
    """A download, checksum, format or API failure. Never means 'no such gene'."""


class NotFound(HGNCError):
    """The symbol or id is in neither pinned file (or the live API returned zero records for it)."""


class Ambiguous(HGNCError):
    """One answer was asked for and several current genes match. .matches lists them all."""
    def __init__(self, msg, matches):
        super().__init__(msg)
        self.matches = matches


class Withdrawn(HGNCError):
    """The id or symbol was withdrawn with no single approved successor. .entry is the withdrawn row."""
    def __init__(self, msg, entry):
        super().__init__(msg)
        self.entry = entry


def _get(url, accept=None, limit=None):
    """GET url; return (status, content type, body). Bounded read; raises HGNCError on transport failure."""
    headers = {"User-Agent": UA}
    if accept:
        headers["Accept"] = accept
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=120) as r:
            length = r.headers.get("Content-Length")
            if limit is not None and length is not None and int(length) != limit:
                raise HGNCError(f"{url}: Content-Length {length}, pinned {limit}")
            cap = (limit if limit is not None else 50_000_000) + 1
            chunks, got = [], 0
            while got < cap:
                b = r.read(min(1 << 20, cap - got))
                if not b:
                    break
                chunks.append(b)
                got += len(b)
            body = b"".join(chunks)
            if got >= cap:
                raise HGNCError(f"{url}: body larger than {cap - 1} bytes")
            if length is not None and got != int(length):
                raise HGNCError(f"{url}: {got} bytes received, Content-Length {length}")
            return r.status, r.headers.get("Content-Type", ""), body
    except urllib.error.HTTPError as e:
        raise HGNCError(f"{url}: HTTP {e.code}") from e
    except (urllib.error.URLError, http.client.HTTPException, OSError, ValueError) as e:
        raise HGNCError(f"{url}: {e}") from e


def _verified(name, data):
    return len(data) == FILES[name][1] and hashlib.md5(data).hexdigest() == FILES[name][2]


def fetch(name):
    """Return the verified bytes of a pinned file, downloading it if the cached copy is missing or bad."""
    fname, size, *_ = FILES[name]
    os.makedirs(DEST, exist_ok=True)
    path = os.path.join(DEST, fname)
    if os.path.exists(path):
        with open(path, "rb") as f:
            data = f.read(size + 1)
        if _verified(name, data):
            _sidecar(path, name, data)
            return data
    status, _, data = _get(BASE + fname, limit=size)
    if status != 200 or not _verified(name, data):
        raise HGNCError(f"{fname}: download did not match the pinned md5")
    fd, tmp = tempfile.mkstemp(dir=DEST, prefix=".part-")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
        os.replace(tmp, path)
    except OSError as e:
        if os.path.exists(tmp):
            os.remove(tmp)
        raise HGNCError(f"{fname}: could not save: {e}") from e
    _sidecar(path, name, data)
    return data


def _sidecar(path, name, data):
    """Record where a verified file came from; rewritten whenever it is missing or disagrees."""
    meta = {"url": BASE + FILES[name][0], "release": RELEASE, "bytes": len(data), "md5": FILES[name][2],
            "sha256": hashlib.sha256(data).hexdigest(), "licence": "CC0 1.0"}
    side = path + ".json"
    try:
        with open(side) as f:
            if json.load(f) == meta:
                return
    except (OSError, ValueError):
        pass
    fd, tmp = tempfile.mkstemp(dir=DEST, prefix=".part-")
    try:
        with os.fdopen(fd, "w") as f:
            json.dump(meta, f, indent=1)
        os.replace(tmp, side)
    except OSError as e:
        if os.path.exists(tmp):
            os.remove(tmp)
        raise HGNCError(f"{side}: could not write the sidecar: {e}") from e


def _rows(name, data):
    fname, _, _, header, ncol, nrows = FILES[name]
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError as e:
        raise HGNCError(f"{fname}: not UTF-8") from e
    lines = list(csv.reader(io.StringIO(text, newline=""), delimiter="\t"))
    if not lines or "\t".join(lines[0]) != header:
        raise HGNCError(f"{fname}: unexpected header")
    body = lines[1:]
    if len(body) != nrows:
        raise HGNCError(f"{fname}: {len(body)} rows, expected {nrows}")
    for i, row in enumerate(body, 2):
        if len(row) != ncol:
            raise HGNCError(f"{fname} line {i}: {len(row)} fields, expected {ncol}")
    return lines[0], body


_tables = {}


def tables():
    """Parse and index both pinned files once. Every row is checked; any surprise raises HGNCError."""
    if _tables:
        return _tables
    cols, body = _rows("complete", fetch("complete"))
    genes, by_symbol, prev, alias, groups = {}, {}, {}, {}, {}
    for row in body:
        g = dict(zip(cols, row))
        for k in MULTI:
            # HGNC quotes a whole cell when it holds a list; the csv reader removes those quotes, and
            # items never contain '|' or '"' (checked on the 2026-12-01 files), so a split on '|' is exact.
            g[k] = [v for v in g[k].split("|") if v]
            if any('"' in v for v in g[k]):
                raise HGNCError(f"{g['hgnc_id']}: a quote inside a {k} item; the list format has changed")
        hid, sym = g["hgnc_id"], g["symbol"]
        if not HGNC_ID.fullmatch(hid) or not sym or g["status"] != "Approved":
            raise HGNCError(f"complete set: bad row {hid!r} {sym!r} {g['status']!r}")
        if hid in genes or sym in by_symbol:
            raise HGNCError(f"complete set: duplicate {hid} or {sym}")
        if len(g["gene_group"]) != len(g["gene_group_id"]):
            raise HGNCError(f"{hid}: gene_group and gene_group_id differ in length")
        genes[hid], by_symbol[sym] = g, hid
        for s in g["prev_symbol"]:
            prev.setdefault(s, set()).add(hid)
        for s in g["alias_symbol"]:
            alias.setdefault(s, set()).add(hid)
        for gid, gname in zip(g["gene_group_id"], g["gene_group"]):
            groups.setdefault(gid, {"name": gname, "members": set()})["members"].add(hid)
    _, wbody = _rows("withdrawn", fetch("withdrawn"))
    withdrawn, wsym = {}, {}
    for hid, status, sym, report in wbody:
        targets = [t for t in report.split(", ")] if report else []
        parsed = [TARGET.fullmatch(t) for t in targets]
        if (not HGNC_ID.fullmatch(hid) or hid in genes or hid in withdrawn or not sym or not all(parsed)
                or status not in ("Entry Withdrawn", "Merged/Split")
                or (status == "Entry Withdrawn") != (not targets)):
            raise HGNCError(f"withdrawn: bad row {hid} {status} {sym} {report!r}")
        withdrawn[hid] = {"hgnc_id": hid, "status": status, "symbol": sym, "merged_into": [m.groups() for m in parsed]}
        wsym.setdefault(sym, set()).add(hid)
    for w in withdrawn.values():
        for tid, tsym, tstatus in w["merged_into"]:
            ok = (tid in genes and genes[tid]["symbol"] == tsym) if tstatus == "Approved" else tid in withdrawn
            if not ok:
                raise HGNCError(f"withdrawn: {w['hgnc_id']} merged into {tid}|{tsym}|{tstatus}, which neither file holds")
    _tables.update(genes=genes, by_symbol=by_symbol, prev=prev, alias=alias, groups=groups,
                   withdrawn=withdrawn, withdrawn_symbol=wsym)
    return _tables


def _check_id(hgnc_id):
    if not isinstance(hgnc_id, str) or not HGNC_ID.fullmatch(hgnc_id):
        raise ValueError(f"not an HGNC id: {hgnc_id!r} (write it as HGNC:<digits>)")


def gene(hgnc_id):
    """The approved record for an HGNC id. A withdrawn or merged id raises Withdrawn; an unknown one NotFound."""
    _check_id(hgnc_id)
    t = tables()
    if hgnc_id in t["genes"]:
        return t["genes"][hgnc_id]
    if hgnc_id in t["withdrawn"]:
        w = t["withdrawn"][hgnc_id]
        raise Withdrawn(f"{hgnc_id} ({w['symbol']}) is {w['status']}, not approved", w)
    raise NotFound(f"{hgnc_id} is in neither the {RELEASE} complete set nor its withdrawn file")


def endpoints(hgnc_id):
    """Every approved gene an id now leads to, following merge reports through withdrawn entries to the end."""
    t, seen, out, todo = tables(), set(), set(), [hgnc_id]
    while todo:
        hid = todo.pop()
        if hid in seen:
            continue
        seen.add(hid)
        if hid in t["genes"]:
            out.add(hid)
        else:
            todo.extend(tid for tid, _, _ in t["withdrawn"][hid]["merged_into"])
    return sorted(out, key=lambda h: int(h[5:]))


def _successors(ids):
    t = tables()
    return [{"match": "merged-into", "hgnc_id": h, "symbol": t["genes"][h]["symbol"]} for h in ids]


def current_id(hgnc_id):
    """The one approved id an id now stands for: itself, or the single approved gene its merges lead to.
    A split anywhere along the way raises Ambiguous listing every approved endpoint."""
    try:
        return gene(hgnc_id)["hgnc_id"]
    except Withdrawn as e:
        ends = endpoints(hgnc_id)
        if len(ends) == 1:
            return ends[0]
        if len(ends) > 1:
            raise Ambiguous(f"{hgnc_id} now leads to {len(ends)} approved genes", _successors(ends)) from None
        raise Withdrawn(f"{hgnc_id} ({e.entry['symbol']}) is {e.entry['status']} with no approved successor",
                        e.entry) from None


def resolve(symbol):
    """Every gene a symbol can mean, case-sensitive, as dicts with the match type:
    'approved', 'previous', 'alias' or 'withdrawn' (a withdrawn symbol, with what it was merged into)."""
    if not isinstance(symbol, str) or not symbol or symbol != symbol.strip():
        raise ValueError(f"not a symbol: {symbol!r}")
    t = tables()
    out = []
    if symbol in t["by_symbol"]:
        out.append({"match": "approved", "hgnc_id": t["by_symbol"][symbol], "symbol": symbol})
    for kind, index in (("previous", t["prev"]), ("alias", t["alias"])):
        for hid in sorted(index.get(symbol, ()), key=lambda h: int(h[5:])):
            out.append({"match": kind, "hgnc_id": hid, "symbol": t["genes"][hid]["symbol"]})
    for wid in sorted(t["withdrawn_symbol"].get(symbol, ()), key=lambda h: int(h[5:])):
        w = t["withdrawn"][wid]
        out.append({"match": "withdrawn", "hgnc_id": wid, "symbol": symbol, "status": w["status"],
                    "merged_into": w["merged_into"], "leads_to": endpoints(wid)})
    return out


def current(symbol):
    """One approved gene for a symbol, by HGNC's order: approved, then previous, then alias, then a withdrawn
    symbol whose merges lead to exactly one gene. The first tier with a match decides: an approved symbol wins
    even if it is also another gene's alias. Several genes within that tier, a split, or a previous or alias
    match whose same symbol was also withdrawn into a different gene, raise Ambiguous."""
    matches = resolve(symbol)
    t = tables()
    gone = [m for m in matches if m["match"] == "withdrawn"]
    approved = sorted({h for m in gone for h in m["leads_to"]}, key=lambda h: int(h[5:]))
    for kind in ("approved", "previous", "alias"):
        ids = [m["hgnc_id"] for m in matches if m["match"] == kind]
        if len(ids) > 1:
            raise Ambiguous(f"{symbol!r} is the {kind} symbol of {len(ids)} genes", [m for m in matches if m["match"] == kind])
        if len(ids) == 1:
            other = [h for h in approved if h != ids[0]]
            if kind != "approved" and other:
                # e.g. IGO1: a previous symbol of one gene, and a withdrawn entry merged into another
                raise Ambiguous(f"{symbol!r} is the {kind} symbol of {ids[0]} and was withdrawn into {', '.join(other)}",
                                [m for m in matches if m["match"] == kind] + _successors(other))
            return {**t["genes"][ids[0]], "match": kind}
    if len(approved) == 1:
        return {**t["genes"][approved[0]], "match": "withdrawn-merged"}
    if len(approved) > 1:
        raise Ambiguous(f"{symbol!r} was withdrawn and now leads to {len(approved)} genes", _successors(approved))
    if gone:
        raise Withdrawn(f"{symbol!r} was withdrawn with no approved successor", gone[0])
    raise NotFound(f"{symbol!r} is not an approved, previous, alias or withdrawn HGNC symbol in {RELEASE} "
                   f"(matching is case-sensitive)")


def group(group_id):
    """An HGNC gene group: its name and the approved ids directly in it (not its subgroups)."""
    gid = str(group_id)
    if not gid.isdigit():
        raise ValueError(f"not a gene group id: {group_id!r}")
    t = tables()
    if gid not in t["groups"]:
        raise NotFound(f"no approved gene is in gene group {gid} in {RELEASE}")
    g = t["groups"][gid]
    return {"group_id": gid, "name": g["name"], "members": sorted(g["members"], key=lambda h: int(h[5:]))}


def _is_json(ctype):
    return ctype.split(";")[0].strip().lower() == "application/json"


def rest(field, value):
    """Live REST fetch (https://rest.genenames.org/fetch/<field>/<value>). Returns the docs list.
    An unknown value is a 200 with zero docs, so [] here means 'no record has that value in that field'.
    Every record returned must carry the value in that field (the API compares without case)."""
    pattern = HGNC_ID if field == "hgnc_id" else SAFE
    if not re.fullmatch(r"[a-z_]+", field) or not isinstance(value, str) or not pattern.fullmatch(value):
        raise ValueError(f"{field}={value!r}: fetch can't look this up reliably ('+' returns no records, "
                         "'/' a 404, '[' or '*' an error); use resolve() on the pinned files")
    url = f"{REST}fetch/{field}/{urllib.parse.quote(value, safe='')}"
    status, ctype, body = _get(url, accept="application/json")
    # The API answers a bad request with HTTP 200, text/plain and '400 Bad Request' in the body.
    if status != 200 or not _is_json(ctype):
        raise HGNCError(f"{url}: {status} {ctype}: {body[:120]!r}")
    try:
        d = json.loads(body)
        head, n, docs = d["responseHeader"], d["response"]["numFound"], d["response"]["docs"]
        ok = (type(head["status"]) is int and head["status"] == 0 and not head.get("partialResults")
              and d["response"].get("numFoundExact", True) is True
              and type(n) is int and isinstance(docs, list) and len(docs) == n)
    except (ValueError, KeyError, TypeError) as e:
        raise HGNCError(f"{url}: unexpected reply") from e
    if not ok or not all(isinstance(x, dict) and HGNC_ID.fullmatch(str(x.get("hgnc_id", ""))) and x.get("symbol")
                         and x.get("status") in ("Approved", "Entry Withdrawn") for x in docs):
        raise HGNCError(f"{url}: reply failed its shape checks")
    for x in docs:
        got = x.get(field)
        got = got if isinstance(got, list) else [got]
        if not any(isinstance(v, str) and v.casefold() == value.casefold() for v in got):
            raise HGNCError(f"{url}: {x['hgnc_id']} came back without {field}={value!r}")
    return docs


def live(symbol):
    """Today's answer from the REST API, split like resolve(). The API matches case-insensitively, so records
    that match only when case is ignored are returned under 'case_only', never mixed into the other lists.
    The API holds approved and 'Entry Withdrawn' records only; a merged id or symbol is visible only in the
    pinned withdrawn file (or as a previous symbol of the gene it was merged into)."""
    out = {"approved": [], "previous": [], "alias": [], "withdrawn": [], "case_only": []}
    for kind, field in (("approved", "symbol"), ("previous", "prev_symbol"), ("alias", "alias_symbol")):
        for doc in rest(field, symbol):
            values = [doc["symbol"]] if field == "symbol" else doc.get(field, [])
            if not isinstance(values, list):
                raise HGNCError(f"{doc['hgnc_id']}: {field} is not a list")
            row = {"hgnc_id": doc["hgnc_id"], "symbol": doc["symbol"], "status": doc["status"]}
            if symbol in values:
                # fetch/symbol also returns 'Entry Withdrawn' records under their old symbol
                out["withdrawn" if doc["status"] != "Approved" else kind].append(row)
            else:  # rest() has checked the value is there ignoring case
                out["case_only"].append({**row, "field": field})
    return out


def info():
    """The live API's lastModified time and record count."""
    status, ctype, body = _get(REST + "info", accept="application/json")
    try:
        d = json.loads(body)
        ok = (status == 200 and _is_json(ctype) and type(d["numDoc"]) is int and d["numDoc"] > 0
              and re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z", d["lastModified"]))
    except (ValueError, KeyError, TypeError) as e:
        raise HGNCError("info: unexpected reply") from e
    if not ok:
        raise HGNCError("info: unexpected reply")
    return {"lastModified": d["lastModified"], "numDoc": d["numDoc"]}
PYEOF
```

## Get the files

Resolve a list of symbols and write the table to disk, beside a sidecar recording the release,
sources and licence. Ambiguous symbols keep every candidate in `candidates`, the reason in
`note`, and leave `hgnc_id` empty; nothing is chosen on the reader's behalf.

```bash
cat > getfiles.py <<'PYEOF'
import csv, json, os, tempfile
import hgnc

queries = ["TP53", "p53", "A1S9T", "FANCD", "ASP", "IGO1", "AK6", "ACAD", "Tp53", "C1orf112"]
rows, counts = [], {}
for q in queries:
    row = {"query": q, "hgnc_id": "", "symbol": "", "match": "", "candidates": "", "note": ""}
    try:
        g = hgnc.current(q)
        row.update(hgnc_id=g["hgnc_id"], symbol=g["symbol"], match=g["match"])
        others = [m for m in hgnc.resolve(q) if m["hgnc_id"] != g["hgnc_id"] and m["match"] != "withdrawn"]
        if others:
            row["note"] = "also " + "; ".join(f"{m['match']} symbol of {m['hgnc_id']} {m['symbol']}" for m in others)
    except hgnc.Ambiguous as e:
        row.update(match="ambiguous", candidates="|".join(f"{m['hgnc_id']} {m['symbol']}" for m in e.matches),
                   note=str(e))
    except hgnc.Withdrawn as e:
        row.update(match="withdrawn", note=f"{e.entry['hgnc_id']} {e.entry['status']}")
    except hgnc.NotFound:
        row.update(match="not-found", note="no HGNC symbol matches (matching is case-sensitive)")
    counts[row["match"]] = counts.get(row["match"], 0) + 1
    rows.append(row)

fd, tmp = tempfile.mkstemp(dir=".", prefix=".part-")
with os.fdopen(fd, "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0]), delimiter="\t", lineterminator="\n")
    w.writeheader()
    w.writerows(rows)
os.replace(tmp, "hgnc_resolved.tsv")
with open("hgnc_resolved.tsv.json", "w") as f:
    json.dump({"release": hgnc.RELEASE, "sources": [hgnc.BASE + v[0] for v in hgnc.FILES.values()],
               "licence": "CC0 1.0", "queries": len(queries), "by_match": counts}, f, indent=1)
print(open("hgnc_resolved.tsv").read())
print(counts)
PYEOF
python3 getfiles.py
```

Output (2026-12-01 files):

```text
query	hgnc_id	symbol	match	candidates	note
TP53	HGNC:11998	TP53	approved		
p53	HGNC:11998	TP53	alias		
A1S9T	HGNC:12469	UBA1	previous		
FANCD			ambiguous	HGNC:1101 BRCA2|HGNC:3585 FANCD2	'FANCD' is the previous symbol of 2 genes
ASP			ambiguous	HGNC:589 ATG5|HGNC:745 ASIP|HGNC:756 ASPA|HGNC:19048 ASPM|HGNC:24059 TMPRSS11D|HGNC:24060 ROPN1L|HGNC:24086 A1CF	'ASP' is the alias symbol of 7 genes
IGO1			ambiguous	HGNC:5767 IGKV1OR2-108|HGNC:4640 GSTP1P1	'IGO1' is the alias symbol of HGNC:5767 and was withdrawn into HGNC:4640
AK6	HGNC:49151	AK6	approved		also previous symbol of HGNC:17376 AK3
ACAD			withdrawn		HGNC:86 Entry Withdrawn
Tp53			not-found		no HGNC symbol matches (matching is case-sensitive)
C1orf112	HGNC:25565	FIRRM	previous		

{'approved': 2, 'alias': 1, 'previous': 2, 'ambiguous': 3, 'withdrawn': 1, 'not-found': 1}
```

`hgnc_2026-12-01/` now holds the two pinned files and their sidecars; `hgnc_resolved.tsv` and
`hgnc_resolved.tsv.json` hold the table and what it came from. Every row is one of: resolved
(`approved`, `previous`, `alias`, `withdrawn-merged`), `ambiguous`, `withdrawn` or `not-found`.
`AK6` resolves to its own approved gene, and the note records that the same string was a
previous symbol of `AK3`.

## Resolve a symbol

`resolve()` returns every gene a symbol can mean; each withdrawn match carries `leads_to`, the
approved genes its merges reach. `current()` applies the order above and returns one gene or
raises.

```bash
python3 - <<'PYEOF'
import hgnc
for q in ["AK3", "AK6", "CBBM"]:
    print(q, hgnc.resolve(q))
for q in ["CBBM", "ADCR", "Tp53"]:
    try:
        print(q, hgnc.current(q)["hgnc_id"])
    except hgnc.HGNCError as e:
        print(q, type(e).__name__, e)
PYEOF
```

```text
AK3 [{'match': 'approved', 'hgnc_id': 'HGNC:17376', 'symbol': 'AK3'}, {'match': 'previous', 'hgnc_id': 'HGNC:363', 'symbol': 'AK4'}]
AK6 [{'match': 'approved', 'hgnc_id': 'HGNC:49151', 'symbol': 'AK6'}, {'match': 'previous', 'hgnc_id': 'HGNC:17376', 'symbol': 'AK3'}, {'match': 'withdrawn', 'hgnc_id': 'HGNC:366', 'symbol': 'AK6', 'status': 'Merged/Split', 'merged_into': [('HGNC:17376', 'AK3', 'Approved')], 'leads_to': ['HGNC:17376']}]
CBBM [{'match': 'previous', 'hgnc_id': 'HGNC:4206', 'symbol': 'OPN1MW'}, {'match': 'previous', 'hgnc_id': 'HGNC:9936', 'symbol': 'OPN1LW'}, {'match': 'withdrawn', 'hgnc_id': 'HGNC:1531', 'symbol': 'CBBM', 'status': 'Merged/Split', 'merged_into': [('HGNC:4206', 'OPN1MW', 'Approved'), ('HGNC:9936', 'OPN1LW', 'Approved')], 'leads_to': ['HGNC:4206', 'HGNC:9936']}]
CBBM Ambiguous 'CBBM' is the previous symbol of 2 genes
ADCR Withdrawn 'ADCR' was withdrawn with no approved successor
Tp53 NotFound 'Tp53' is not an approved, previous, alias or withdrawn HGNC symbol in 2026-12-01 (matching is case-sensitive)
```

`CBBM` is a previous symbol of both `OPN1LW` and `OPN1MW`, and its own withdrawn entry was
split into the same two genes. `ADCR` was merged into `WT2`, which was itself later withdrawn
with no successor, so no approved gene remains.

## HGNC ids: withdrawn, merged and split entries

`gene(id)` returns an approved record and refuses anything else. `current_id(id)` follows
merges, through any withdrawn entries along the way, to the single approved gene the id now
stands for. `endpoints(id)` lists every approved gene the id leads to.

```bash
python3 - <<'PYEOF'
import hgnc
g = hgnc.gene("HGNC:11998")
print({k: g[k] for k in ("symbol", "name", "locus_type", "location", "entrez_id", "ensembl_gene_id", "uniprot_ids", "mgd_id")})
for i in ["HGNC:6", "HGNC:1531", "HGNC:86", "HGNC:99999999"]:
    try:
        print(i, "->", hgnc.current_id(i))
    except hgnc.HGNCError as e:
        print(i, type(e).__name__, e)
PYEOF
```

```text
{'symbol': 'TP53', 'name': 'tumor protein p53', 'locus_type': 'gene with protein product', 'location': '17p13.1', 'entrez_id': '7157', 'ensembl_gene_id': 'ENSG00000141510', 'uniprot_ids': ['P04637'], 'mgd_id': ['MGI:98834']}
HGNC:6 -> HGNC:12469
HGNC:1531 Ambiguous HGNC:1531 now leads to 2 approved genes
HGNC:86 Withdrawn HGNC:86 (ACAD) is Entry Withdrawn with no approved successor
HGNC:99999999 NotFound HGNC:99999999 is in neither the 2026-12-01 complete set nor its withdrawn file
```

The REST API does not hold merged or split entries at all: `fetch/hgnc_id/HGNC:6` returns zero
records. Only the withdrawn file says that `HGNC:6` became `HGNC:12469` (`UBA1`). A join keyed
on old HGNC ids must go through `current_id()` and keep the `Ambiguous` and `Withdrawn` rows
with their reason, never drop them.

## Gene groups and locus types

Each approved gene lists its groups in `gene_group` and `gene_group_id`, in step. `group(id)`
returns a group's name and its direct members. Subgroups are not expanded: HGNC publishes the
group hierarchy separately, and this skill does not read it.

```bash
python3 - <<'PYEOF'
import collections, hgnc
print(hgnc.group(4068))
t = hgnc.tables()
print(collections.Counter(g["locus_group"] for g in t["genes"].values()).most_common())
PYEOF
```

```text
{'group_id': '4068', 'name': 'p53 transcription factor family', 'members': ['HGNC:11998', 'HGNC:12003', 'HGNC:15979']}
[('protein-coding gene', 19300), ('pseudogene', 14697), ('non-coding RNA', 10585), ('other', 1003)]
```

## The live REST API

The pinned files are dated; the API is today's data. `live(symbol)` asks the API the same three
questions (approved, previous, alias) and splits the answer the same way. Three things about the
API, each measured on 2026-12-15:

- **It needs `Accept: application/json`.** Without it the reply is XML. With a bad request it
  still answers HTTP 200, as `text/plain`, with `400 Bad Request` in the body. The helper
  requires a JSON content type and a well-formed reply, so neither reads as "no gene".
- **It matches case-insensitively.** `fetch/symbol/Tp53` returns `TP53`. `live()` puts records
  that match only when case is ignored under `case_only`, never among the real matches.
- **Some values cannot be fetched.** A value containing `+` returns zero records (`RCD1+` is an
  alias of `RCD1`), `/` returns a 404, and `[`, `*` or `#` return errors. `rest()` refuses those
  characters before asking; resolve such values from the pinned files. `HGNC:` ids are allowed
  for `fetch/hgnc_id`.

`rest()` also requires the media type to be exactly `application/json`, a body as long as its
`Content-Length`, an integer status of 0, no `partialResults`, `numFoundExact` true (the API sends
it on every reply), `numFound` equal to the records returned, and every record to carry the value
asked for in that field.

Withdrawn entries come back under their old symbol with status `Entry Withdrawn`, and `live()`
lists them under `withdrawn`. Merged entries are not in the API at all.

```bash
python3 - <<'PYEOF'
import hgnc
print(hgnc.info())
for q in ["TP53", "Tp53", "FANCD", "BCHEL1"]:
    print(q, {k: [r["hgnc_id"] + " " + r["symbol"] for r in v] for k, v in hgnc.live(q).items() if v})
PYEOF
```

```text
{'lastModified': '2026-12-15T13:20:55.912Z', 'numDoc': 47433}
TP53 {'approved': ['HGNC:11998 TP53']}
Tp53 {'case_only': ['HGNC:11998 TP53']}
FANCD {'previous': ['HGNC:3585 FANCD2', 'HGNC:1101 BRCA2']}
BCHEL1 {'withdrawn': ['HGNC:984 BCHEL1']}
```

Fifty-six symbols drawn at random (20 previous, 20 alias, 8 withdrawn, 8 approved) gave the same
genes from the API on 2026-12-15 as from the 2026-12-01 files. Expect differences to appear as
HGNC renames genes; the files are the reproducible answer, the API the current one.

## Joining to other skills

- **Join on `HGNC:` ids, or on the ids HGNC records**, never on symbols. Each approved record
  carries `entrez_id` (`ncbi-gene`), `ensembl_gene_id` (`ensembl`), `uniprot_ids` (`uniprot`),
  `mgd_id` (the MGI mouse gene), `omim_id` and `mane_select`.
- **Resolve symbols before a join**, with `current()`, and keep every `Ambiguous`, `Withdrawn`
  and `NotFound` row with its reason. A table that silently loses the 1,099 ambiguous aliases
  looks complete and is not.
- **`alliance-genome`** keys human genes on `HGNC:` ids, so its results join directly.
- **Do not lowercase or uppercase before matching.** The 149 extra collisions are real genes.

## Try it

Self-contained: it makes its own directory, writes the helper, downloads the two pinned files
(about 17 MB), checks exact facts of the 2026-12-01 release and today's live answers, and then
feeds each check a stubbed bad reply, download or file so that a broken check fails here.

The pinned files never change, so these values are exact (invariants):

- 45,585 approved genes, 5,292 withdrawn entries, 3,490 of them merged or split;
- every approved symbol resolves to itself;
- `TP53` is `HGNC:11998`, `p53` is its alias, `A1S9T` resolves to `UBA1` and `C1orf112` to `FIRRM`;
- `FANCD` is ambiguous between `BRCA2` and `FANCD2`, and `ASP` among seven genes;
- `IGO1` is ambiguous: an alias of `HGNC:5767`, and withdrawn into `HGNC:4640`;
- `HGNC:6` was merged into `HGNC:12469`, and `HGNC:1531` was split in two;
- gene group 4068 is `TP53`, `TP63` and `TP73`.

The live checks use identifiers that do not move; the record count and the `lastModified` time
are observed values and are printed, not asserted (47,433 records on 2026-12-15).

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > hgnc.py <<'PYEOF'
"""HGNC human gene nomenclature: the pinned 2026-12-01 monthly files, and the live REST API."""
import csv, hashlib, http.client, io, json, os, re, tempfile, urllib.error, urllib.parse, urllib.request

RELEASE = "2026-12-01"
BASE = "https://storage.googleapis.com/public-download-files/hgnc/archive/archive/monthly/tsv/"
REST = "https://rest.genenames.org/"
UA = "heurekaskills-hgnc/1.0"
DEST = "hgnc_2026-12-01"
# name: (file, bytes, md5 as Google Cloud Storage publishes it, exact header, columns, data rows) -- measured 2026-12-15
FILES = {
    "complete": ("hgnc_complete_set_2026-12-01.txt", 17062111, "85dc565196c99c0326337db6a590c6e0",
                 "hgnc_id\tsymbol\tname\tlocus_group\tlocus_type\tstatus\tlocation\talias_symbol\talias_name\tprev_symbol"
                 "\tprev_name\tgene_group\tgene_group_id\tdate_approved_reserved\tdate_symbol_changed\tdate_name_changed"
                 "\tdate_modified\tentrez_id\tensembl_gene_id\tvega_id\tucsc_id\tena\trefseq_accession\tccds_id\tuniprot_ids"
                 "\tpubmed_id\tmgd_id\trgd_id\tlsdb\tcosmic\tomim_id\tmirbase\thomeodb\tsnornabase\tbioparadigms_slc\torphanet"
                 "\tpseudogene.org\thorde_id\tmerops\timgt\tiuphar\tkznf_gene_catalog\tmamit-trnadb\tcd\tlncrnadb\tenzyme_id"
                 "\tintermediate_filament_db\trna_central_id\tlncipedia\tgtrnadb\tagr\tmane_select\tgencc", 53, 45585),
    "withdrawn": ("withdrawn_2026-12-01.txt", 259064, "61db803363491efd39944f09865f1835",
                  "HGNC_ID\tSTATUS\tWITHDRAWN_SYMBOL\tMERGED_INTO_REPORT(S) (i.e HGNC_ID|SYMBOL|STATUS)", 4, 5292),
}
HGNC_ID = re.compile(r"HGNC:[0-9]+")
TARGET = re.compile(r"(HGNC:[0-9]+)\|([^|,]+)\|(Approved|Entry Withdrawn|Merged/Split)")
SAFE = re.compile(r"[A-Za-z0-9._@()\u2013-]+")   # characters fetch handles; '+', '/', '#', "'", '[', '*' it does not
MULTI = ("alias_symbol", "alias_name", "prev_symbol", "prev_name", "gene_group", "gene_group_id", "uniprot_ids",
         "ccds_id", "refseq_accession", "omim_id", "mgd_id", "rgd_id", "pubmed_id", "mane_select", "ena")


class HGNCError(Exception):
    """A download, checksum, format or API failure. Never means 'no such gene'."""


class NotFound(HGNCError):
    """The symbol or id is in neither pinned file (or the live API returned zero records for it)."""


class Ambiguous(HGNCError):
    """One answer was asked for and several current genes match. .matches lists them all."""
    def __init__(self, msg, matches):
        super().__init__(msg)
        self.matches = matches


class Withdrawn(HGNCError):
    """The id or symbol was withdrawn with no single approved successor. .entry is the withdrawn row."""
    def __init__(self, msg, entry):
        super().__init__(msg)
        self.entry = entry


def _get(url, accept=None, limit=None):
    """GET url; return (status, content type, body). Bounded read; raises HGNCError on transport failure."""
    headers = {"User-Agent": UA}
    if accept:
        headers["Accept"] = accept
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=120) as r:
            length = r.headers.get("Content-Length")
            if limit is not None and length is not None and int(length) != limit:
                raise HGNCError(f"{url}: Content-Length {length}, pinned {limit}")
            cap = (limit if limit is not None else 50_000_000) + 1
            chunks, got = [], 0
            while got < cap:
                b = r.read(min(1 << 20, cap - got))
                if not b:
                    break
                chunks.append(b)
                got += len(b)
            body = b"".join(chunks)
            if got >= cap:
                raise HGNCError(f"{url}: body larger than {cap - 1} bytes")
            if length is not None and got != int(length):
                raise HGNCError(f"{url}: {got} bytes received, Content-Length {length}")
            return r.status, r.headers.get("Content-Type", ""), body
    except urllib.error.HTTPError as e:
        raise HGNCError(f"{url}: HTTP {e.code}") from e
    except (urllib.error.URLError, http.client.HTTPException, OSError, ValueError) as e:
        raise HGNCError(f"{url}: {e}") from e


def _verified(name, data):
    return len(data) == FILES[name][1] and hashlib.md5(data).hexdigest() == FILES[name][2]


def fetch(name):
    """Return the verified bytes of a pinned file, downloading it if the cached copy is missing or bad."""
    fname, size, *_ = FILES[name]
    os.makedirs(DEST, exist_ok=True)
    path = os.path.join(DEST, fname)
    if os.path.exists(path):
        with open(path, "rb") as f:
            data = f.read(size + 1)
        if _verified(name, data):
            _sidecar(path, name, data)
            return data
    status, _, data = _get(BASE + fname, limit=size)
    if status != 200 or not _verified(name, data):
        raise HGNCError(f"{fname}: download did not match the pinned md5")
    fd, tmp = tempfile.mkstemp(dir=DEST, prefix=".part-")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
        os.replace(tmp, path)
    except OSError as e:
        if os.path.exists(tmp):
            os.remove(tmp)
        raise HGNCError(f"{fname}: could not save: {e}") from e
    _sidecar(path, name, data)
    return data


def _sidecar(path, name, data):
    """Record where a verified file came from; rewritten whenever it is missing or disagrees."""
    meta = {"url": BASE + FILES[name][0], "release": RELEASE, "bytes": len(data), "md5": FILES[name][2],
            "sha256": hashlib.sha256(data).hexdigest(), "licence": "CC0 1.0"}
    side = path + ".json"
    try:
        with open(side) as f:
            if json.load(f) == meta:
                return
    except (OSError, ValueError):
        pass
    fd, tmp = tempfile.mkstemp(dir=DEST, prefix=".part-")
    try:
        with os.fdopen(fd, "w") as f:
            json.dump(meta, f, indent=1)
        os.replace(tmp, side)
    except OSError as e:
        if os.path.exists(tmp):
            os.remove(tmp)
        raise HGNCError(f"{side}: could not write the sidecar: {e}") from e


def _rows(name, data):
    fname, _, _, header, ncol, nrows = FILES[name]
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError as e:
        raise HGNCError(f"{fname}: not UTF-8") from e
    lines = list(csv.reader(io.StringIO(text, newline=""), delimiter="\t"))
    if not lines or "\t".join(lines[0]) != header:
        raise HGNCError(f"{fname}: unexpected header")
    body = lines[1:]
    if len(body) != nrows:
        raise HGNCError(f"{fname}: {len(body)} rows, expected {nrows}")
    for i, row in enumerate(body, 2):
        if len(row) != ncol:
            raise HGNCError(f"{fname} line {i}: {len(row)} fields, expected {ncol}")
    return lines[0], body


_tables = {}


def tables():
    """Parse and index both pinned files once. Every row is checked; any surprise raises HGNCError."""
    if _tables:
        return _tables
    cols, body = _rows("complete", fetch("complete"))
    genes, by_symbol, prev, alias, groups = {}, {}, {}, {}, {}
    for row in body:
        g = dict(zip(cols, row))
        for k in MULTI:
            # HGNC quotes a whole cell when it holds a list; the csv reader removes those quotes, and
            # items never contain '|' or '"' (checked on the 2026-12-01 files), so a split on '|' is exact.
            g[k] = [v for v in g[k].split("|") if v]
            if any('"' in v for v in g[k]):
                raise HGNCError(f"{g['hgnc_id']}: a quote inside a {k} item; the list format has changed")
        hid, sym = g["hgnc_id"], g["symbol"]
        if not HGNC_ID.fullmatch(hid) or not sym or g["status"] != "Approved":
            raise HGNCError(f"complete set: bad row {hid!r} {sym!r} {g['status']!r}")
        if hid in genes or sym in by_symbol:
            raise HGNCError(f"complete set: duplicate {hid} or {sym}")
        if len(g["gene_group"]) != len(g["gene_group_id"]):
            raise HGNCError(f"{hid}: gene_group and gene_group_id differ in length")
        genes[hid], by_symbol[sym] = g, hid
        for s in g["prev_symbol"]:
            prev.setdefault(s, set()).add(hid)
        for s in g["alias_symbol"]:
            alias.setdefault(s, set()).add(hid)
        for gid, gname in zip(g["gene_group_id"], g["gene_group"]):
            groups.setdefault(gid, {"name": gname, "members": set()})["members"].add(hid)
    _, wbody = _rows("withdrawn", fetch("withdrawn"))
    withdrawn, wsym = {}, {}
    for hid, status, sym, report in wbody:
        targets = [t for t in report.split(", ")] if report else []
        parsed = [TARGET.fullmatch(t) for t in targets]
        if (not HGNC_ID.fullmatch(hid) or hid in genes or hid in withdrawn or not sym or not all(parsed)
                or status not in ("Entry Withdrawn", "Merged/Split")
                or (status == "Entry Withdrawn") != (not targets)):
            raise HGNCError(f"withdrawn: bad row {hid} {status} {sym} {report!r}")
        withdrawn[hid] = {"hgnc_id": hid, "status": status, "symbol": sym, "merged_into": [m.groups() for m in parsed]}
        wsym.setdefault(sym, set()).add(hid)
    for w in withdrawn.values():
        for tid, tsym, tstatus in w["merged_into"]:
            ok = (tid in genes and genes[tid]["symbol"] == tsym) if tstatus == "Approved" else tid in withdrawn
            if not ok:
                raise HGNCError(f"withdrawn: {w['hgnc_id']} merged into {tid}|{tsym}|{tstatus}, which neither file holds")
    _tables.update(genes=genes, by_symbol=by_symbol, prev=prev, alias=alias, groups=groups,
                   withdrawn=withdrawn, withdrawn_symbol=wsym)
    return _tables


def _check_id(hgnc_id):
    if not isinstance(hgnc_id, str) or not HGNC_ID.fullmatch(hgnc_id):
        raise ValueError(f"not an HGNC id: {hgnc_id!r} (write it as HGNC:<digits>)")


def gene(hgnc_id):
    """The approved record for an HGNC id. A withdrawn or merged id raises Withdrawn; an unknown one NotFound."""
    _check_id(hgnc_id)
    t = tables()
    if hgnc_id in t["genes"]:
        return t["genes"][hgnc_id]
    if hgnc_id in t["withdrawn"]:
        w = t["withdrawn"][hgnc_id]
        raise Withdrawn(f"{hgnc_id} ({w['symbol']}) is {w['status']}, not approved", w)
    raise NotFound(f"{hgnc_id} is in neither the {RELEASE} complete set nor its withdrawn file")


def endpoints(hgnc_id):
    """Every approved gene an id now leads to, following merge reports through withdrawn entries to the end."""
    t, seen, out, todo = tables(), set(), set(), [hgnc_id]
    while todo:
        hid = todo.pop()
        if hid in seen:
            continue
        seen.add(hid)
        if hid in t["genes"]:
            out.add(hid)
        else:
            todo.extend(tid for tid, _, _ in t["withdrawn"][hid]["merged_into"])
    return sorted(out, key=lambda h: int(h[5:]))


def _successors(ids):
    t = tables()
    return [{"match": "merged-into", "hgnc_id": h, "symbol": t["genes"][h]["symbol"]} for h in ids]


def current_id(hgnc_id):
    """The one approved id an id now stands for: itself, or the single approved gene its merges lead to.
    A split anywhere along the way raises Ambiguous listing every approved endpoint."""
    try:
        return gene(hgnc_id)["hgnc_id"]
    except Withdrawn as e:
        ends = endpoints(hgnc_id)
        if len(ends) == 1:
            return ends[0]
        if len(ends) > 1:
            raise Ambiguous(f"{hgnc_id} now leads to {len(ends)} approved genes", _successors(ends)) from None
        raise Withdrawn(f"{hgnc_id} ({e.entry['symbol']}) is {e.entry['status']} with no approved successor",
                        e.entry) from None


def resolve(symbol):
    """Every gene a symbol can mean, case-sensitive, as dicts with the match type:
    'approved', 'previous', 'alias' or 'withdrawn' (a withdrawn symbol, with what it was merged into)."""
    if not isinstance(symbol, str) or not symbol or symbol != symbol.strip():
        raise ValueError(f"not a symbol: {symbol!r}")
    t = tables()
    out = []
    if symbol in t["by_symbol"]:
        out.append({"match": "approved", "hgnc_id": t["by_symbol"][symbol], "symbol": symbol})
    for kind, index in (("previous", t["prev"]), ("alias", t["alias"])):
        for hid in sorted(index.get(symbol, ()), key=lambda h: int(h[5:])):
            out.append({"match": kind, "hgnc_id": hid, "symbol": t["genes"][hid]["symbol"]})
    for wid in sorted(t["withdrawn_symbol"].get(symbol, ()), key=lambda h: int(h[5:])):
        w = t["withdrawn"][wid]
        out.append({"match": "withdrawn", "hgnc_id": wid, "symbol": symbol, "status": w["status"],
                    "merged_into": w["merged_into"], "leads_to": endpoints(wid)})
    return out


def current(symbol):
    """One approved gene for a symbol, by HGNC's order: approved, then previous, then alias, then a withdrawn
    symbol whose merges lead to exactly one gene. The first tier with a match decides: an approved symbol wins
    even if it is also another gene's alias. Several genes within that tier, a split, or a previous or alias
    match whose same symbol was also withdrawn into a different gene, raise Ambiguous."""
    matches = resolve(symbol)
    t = tables()
    gone = [m for m in matches if m["match"] == "withdrawn"]
    approved = sorted({h for m in gone for h in m["leads_to"]}, key=lambda h: int(h[5:]))
    for kind in ("approved", "previous", "alias"):
        ids = [m["hgnc_id"] for m in matches if m["match"] == kind]
        if len(ids) > 1:
            raise Ambiguous(f"{symbol!r} is the {kind} symbol of {len(ids)} genes", [m for m in matches if m["match"] == kind])
        if len(ids) == 1:
            other = [h for h in approved if h != ids[0]]
            if kind != "approved" and other:
                # e.g. IGO1: a previous symbol of one gene, and a withdrawn entry merged into another
                raise Ambiguous(f"{symbol!r} is the {kind} symbol of {ids[0]} and was withdrawn into {', '.join(other)}",
                                [m for m in matches if m["match"] == kind] + _successors(other))
            return {**t["genes"][ids[0]], "match": kind}
    if len(approved) == 1:
        return {**t["genes"][approved[0]], "match": "withdrawn-merged"}
    if len(approved) > 1:
        raise Ambiguous(f"{symbol!r} was withdrawn and now leads to {len(approved)} genes", _successors(approved))
    if gone:
        raise Withdrawn(f"{symbol!r} was withdrawn with no approved successor", gone[0])
    raise NotFound(f"{symbol!r} is not an approved, previous, alias or withdrawn HGNC symbol in {RELEASE} "
                   f"(matching is case-sensitive)")


def group(group_id):
    """An HGNC gene group: its name and the approved ids directly in it (not its subgroups)."""
    gid = str(group_id)
    if not gid.isdigit():
        raise ValueError(f"not a gene group id: {group_id!r}")
    t = tables()
    if gid not in t["groups"]:
        raise NotFound(f"no approved gene is in gene group {gid} in {RELEASE}")
    g = t["groups"][gid]
    return {"group_id": gid, "name": g["name"], "members": sorted(g["members"], key=lambda h: int(h[5:]))}


def _is_json(ctype):
    return ctype.split(";")[0].strip().lower() == "application/json"


def rest(field, value):
    """Live REST fetch (https://rest.genenames.org/fetch/<field>/<value>). Returns the docs list.
    An unknown value is a 200 with zero docs, so [] here means 'no record has that value in that field'.
    Every record returned must carry the value in that field (the API compares without case)."""
    pattern = HGNC_ID if field == "hgnc_id" else SAFE
    if not re.fullmatch(r"[a-z_]+", field) or not isinstance(value, str) or not pattern.fullmatch(value):
        raise ValueError(f"{field}={value!r}: fetch can't look this up reliably ('+' returns no records, "
                         "'/' a 404, '[' or '*' an error); use resolve() on the pinned files")
    url = f"{REST}fetch/{field}/{urllib.parse.quote(value, safe='')}"
    status, ctype, body = _get(url, accept="application/json")
    # The API answers a bad request with HTTP 200, text/plain and '400 Bad Request' in the body.
    if status != 200 or not _is_json(ctype):
        raise HGNCError(f"{url}: {status} {ctype}: {body[:120]!r}")
    try:
        d = json.loads(body)
        head, n, docs = d["responseHeader"], d["response"]["numFound"], d["response"]["docs"]
        ok = (type(head["status"]) is int and head["status"] == 0 and not head.get("partialResults")
              and d["response"].get("numFoundExact", True) is True
              and type(n) is int and isinstance(docs, list) and len(docs) == n)
    except (ValueError, KeyError, TypeError) as e:
        raise HGNCError(f"{url}: unexpected reply") from e
    if not ok or not all(isinstance(x, dict) and HGNC_ID.fullmatch(str(x.get("hgnc_id", ""))) and x.get("symbol")
                         and x.get("status") in ("Approved", "Entry Withdrawn") for x in docs):
        raise HGNCError(f"{url}: reply failed its shape checks")
    for x in docs:
        got = x.get(field)
        got = got if isinstance(got, list) else [got]
        if not any(isinstance(v, str) and v.casefold() == value.casefold() for v in got):
            raise HGNCError(f"{url}: {x['hgnc_id']} came back without {field}={value!r}")
    return docs


def live(symbol):
    """Today's answer from the REST API, split like resolve(). The API matches case-insensitively, so records
    that match only when case is ignored are returned under 'case_only', never mixed into the other lists.
    The API holds approved and 'Entry Withdrawn' records only; a merged id or symbol is visible only in the
    pinned withdrawn file (or as a previous symbol of the gene it was merged into)."""
    out = {"approved": [], "previous": [], "alias": [], "withdrawn": [], "case_only": []}
    for kind, field in (("approved", "symbol"), ("previous", "prev_symbol"), ("alias", "alias_symbol")):
        for doc in rest(field, symbol):
            values = [doc["symbol"]] if field == "symbol" else doc.get(field, [])
            if not isinstance(values, list):
                raise HGNCError(f"{doc['hgnc_id']}: {field} is not a list")
            row = {"hgnc_id": doc["hgnc_id"], "symbol": doc["symbol"], "status": doc["status"]}
            if symbol in values:
                # fetch/symbol also returns 'Entry Withdrawn' records under their old symbol
                out["withdrawn" if doc["status"] != "Approved" else kind].append(row)
            else:  # rest() has checked the value is there ignoring case
                out["case_only"].append({**row, "field": field})
    return out


def info():
    """The live API's lastModified time and record count."""
    status, ctype, body = _get(REST + "info", accept="application/json")
    try:
        d = json.loads(body)
        ok = (status == 200 and _is_json(ctype) and type(d["numDoc"]) is int and d["numDoc"] > 0
              and re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z", d["lastModified"]))
    except (ValueError, KeyError, TypeError) as e:
        raise HGNCError("info: unexpected reply") from e
    if not ok:
        raise HGNCError("info: unexpected reply")
    return {"lastModified": d["lastModified"], "numDoc": d["numDoc"]}
PYEOF
cat > tryit.py <<'PYEOF'
import hashlib, io, json, os, sys
sys.path.insert(0, os.getcwd())
import hgnc

n = 0
def check(ok, label):
    global n
    if not ok:
        sys.exit(f"FAIL: {label}")
    n += 1
    print("ok  ", label)

def raises(exc, fn, label):
    """The exact exception class, not a subclass: a failure must never come back as NotFound."""
    try:
        fn()
    except Exception as e:
        if type(e) is exc:
            return check(True, label)
        sys.exit(f"FAIL: {label}: raised {type(e).__name__}: {e}")
    sys.exit(f"FAIL: {label}: nothing raised")

# --- invariants of the pinned 2026-12-01 release (exact; the files never change)
t = hgnc.tables()
check((len(t["genes"]), len(t["withdrawn"])) == (45585, 5292), "45,585 approved genes and 5,292 withdrawn entries")
check(sum(w["status"] == "Merged/Split" for w in t["withdrawn"].values()) == 3490, "3,490 merged or split entries")
check(all(hgnc.current(s)["hgnc_id"] == h for s, h in t["by_symbol"].items()), "every approved symbol resolves to itself")
g = hgnc.current("TP53")
check((g["hgnc_id"], g["match"], g["locus_type"], g["location"]) == ("HGNC:11998", "approved", "gene with protein product", "17p13.1"),
      "TP53 is HGNC:11998, a protein-coding gene at 17p13.1")
check((hgnc.current("p53")["hgnc_id"], hgnc.current("p53")["match"]) == ("HGNC:11998", "alias"), "p53 is an alias of TP53")
check((hgnc.current("A1S9T")["hgnc_id"], hgnc.current("A1S9T")["match"]) == ("HGNC:12469", "previous"),
      "A1S9T is a previous symbol of UBA1")
check(hgnc.current("C1orf112")["symbol"] == "FIRRM", "C1orf112 was renamed FIRRM")
try:
    hgnc.current("FANCD"); check(False, "FANCD is ambiguous")
except hgnc.Ambiguous as e:
    check(sorted(m["hgnc_id"] for m in e.matches) == ["HGNC:1101", "HGNC:3585"], "FANCD is a previous symbol of BRCA2 and FANCD2")
try:
    hgnc.current("ASP"); check(False, "ASP is ambiguous")
except hgnc.Ambiguous as e:
    check(len(e.matches) == 7 and {m["match"] for m in e.matches} == {"alias"}, "ASP is an alias of 7 genes")
check(hgnc.resolve("AK3") == [{"match": "approved", "hgnc_id": "HGNC:17376", "symbol": "AK3"},
                              {"match": "previous", "hgnc_id": "HGNC:363", "symbol": "AK4"}],
      "AK3 is current for HGNC:17376 and a previous symbol of AK4")
ak6 = hgnc.resolve("AK6")
check(hgnc.current("AK6")["hgnc_id"] == "HGNC:49151" and
      {"match": "withdrawn", "hgnc_id": "HGNC:366", "symbol": "AK6", "status": "Merged/Split",
       "merged_into": [("HGNC:17376", "AK3", "Approved")], "leads_to": ["HGNC:17376"]} in ak6, "AK6 is current, and was also a withdrawn symbol merged into AK3")
raises(hgnc.Withdrawn, lambda: hgnc.current("ACAD"), "ACAD was withdrawn with no successor")
try:
    hgnc.current("IGO1"); check(False, "IGO1 is ambiguous")
except hgnc.Ambiguous as e:
    check([m["hgnc_id"] for m in e.matches] == ["HGNC:5767", "HGNC:4640"],
          "IGO1 is an alias of HGNC:5767 and was also withdrawn into HGNC:4640: Ambiguous, both listed")
check([m.get("leads_to") for m in hgnc.resolve("IGO1") if m["match"] == "withdrawn"] == [["HGNC:4640"]],
      "resolve() shows where the withdrawn IGO1 leads")
raises(hgnc.NotFound, lambda: hgnc.current("Tp53"), "matching is case-sensitive: the mouse symbol Tp53 is not found")
raises(ValueError, lambda: hgnc.current(" TP53"), "a padded symbol is refused, not stripped")
check(hgnc.current_id("HGNC:6") == "HGNC:12469", "HGNC:6 was merged into HGNC:12469")
try:
    hgnc.current_id("HGNC:1531"); check(False, "HGNC:1531 was split")
except hgnc.Ambiguous as e:
    check([m["hgnc_id"] for m in e.matches] == ["HGNC:4206", "HGNC:9936"], "HGNC:1531 was split into OPN1MW and OPN1LW")
raises(hgnc.Withdrawn, lambda: hgnc.current_id("HGNC:231"), "HGNC:231 was merged into an entry later withdrawn")
raises(hgnc.Withdrawn, lambda: hgnc.gene("HGNC:6"), "gene() refuses a merged id instead of returning the successor")
raises(hgnc.NotFound, lambda: hgnc.current_id("HGNC:99999999"), "an unknown id is NotFound")
raises(ValueError, lambda: hgnc.gene("11998"), "an id without the HGNC: prefix is refused")
check(hgnc.group(4068) == {"group_id": "4068", "name": "p53 transcription factor family",
                           "members": ["HGNC:11998", "HGNC:12003", "HGNC:15979"]}, "group 4068 is TP53, TP63 and TP73")
raises(hgnc.NotFound, lambda: hgnc.group(99999999), "an unknown gene group is NotFound")
side = json.load(open(os.path.join(hgnc.DEST, "withdrawn_2026-12-01.txt.json")))
check(side["sha256"] == "7bb6d1188de1ad822fa09babc1f6187cb2f24d487c567994f928061269663127", "the sidecar records the sha256")

# --- live API (today's data; these identifiers are durable)
live = hgnc.live("TP53")
check([r["hgnc_id"] for r in live["approved"]] == ["HGNC:11998"], "live: TP53 is HGNC:11998")
check([(r["hgnc_id"], r["field"]) for r in hgnc.live("Tp53")["case_only"]] == [("HGNC:11998", "symbol")],
      "live: the API matches Tp53 to TP53 only case-insensitively, and it is reported as case_only")
check(sorted(r["hgnc_id"] for r in hgnc.live("FANCD")["previous"]) == ["HGNC:1101", "HGNC:3585"], "live: FANCD has two genes")
check([r["hgnc_id"] for r in hgnc.live("BCHEL1")["withdrawn"]] == ["HGNC:984"], "live: a withdrawn symbol is labelled withdrawn")
info = hgnc.info()
check(info["numDoc"] > 45000 and info["lastModified"][:2] == "20", f"live: {info['numDoc']} records, last modified {info['lastModified']}")
raises(ValueError, lambda: hgnc.rest("alias_symbol", "RCD1+"), "a value the API cannot fetch ('+') is refused")
check([d["symbol"] for d in hgnc.rest("hgnc_id", "HGNC:11998")] == ["TP53"], "live: lookup by HGNC id")
check(hgnc.rest("hgnc_id", "HGNC:6") == [], "live: a merged id is not in the API at all")

# --- stubbed failures: each must raise, never read as 'no gene'
real_get = hgnc._get
def stub(status, ctype, body):
    hgnc._get = lambda url, accept=None, limit=None: (status, ctype, body)
ok = {"responseHeader": {"status": 0}, "response": {"numFound": 1, "docs": [
      {"hgnc_id": "HGNC:11998", "symbol": "TP53", "status": "Approved"}]}}
for label, reply in [
    ("a 200 carrying '400 Bad Request' as text/plain", (200, "text/plain; charset=UTF-8", b"400 Bad Request\n\nUnrecognised field")),
    ("an XML reply (no Accept header honoured)", (200, "text/xml;charset=utf-8", b"<?xml version='1.0'?><response/>")),
    ("valid JSON sent as text/html", (200, "text/html", json.dumps(ok).encode())),
    ("valid JSON sent as application/jsonp", (200, "application/jsonp", json.dumps(ok).encode())),
    ("status false", (200, "application/json", json.dumps({**ok, "responseHeader": {"status": False}}).encode())),
    ("numFoundExact false", (200, "application/json", json.dumps({**ok, "response": {**ok["response"], "numFoundExact": False}}).encode())),
    ("partialResults true", (200, "application/json", json.dumps({**ok, "responseHeader": {"status": 0, "partialResults": True}}).encode())),
    ("a record for another gene", (200, "application/json", json.dumps({**ok, "response": {"numFound": 1, "docs": [{**ok["response"]["docs"][0], "symbol": "BRCA1"}]}}).encode())),
    ("JSON that is not the expected shape", (200, "application/json", b'{"error": "x"}')),
    ("numFound disagreeing with the docs", (200, "application/json", json.dumps({**ok, "response": {"numFound": 2, "docs": ok["response"]["docs"]}}).encode())),
    ("a non-zero responseHeader status", (200, "application/json", json.dumps({**ok, "responseHeader": {"status": 1}}).encode())),
    ("a doc without an hgnc_id", (200, "application/json", json.dumps({**ok, "response": {"numFound": 1, "docs": [{"symbol": "TP53", "status": "Approved"}]}}).encode())),
    ("a doc with an unknown status", (200, "application/json", json.dumps({**ok, "response": {"numFound": 1, "docs": [{**ok["response"]["docs"][0], "status": "Merged"}]}}).encode())),
]:
    stub(*reply)
    raises(hgnc.HGNCError, lambda: hgnc.rest("symbol", "TP53"), f"stub: {label}")
for label, body, ctype in [("sent as text/html", {"lastModified": "2026-12-15T13:20:55.912Z", "numDoc": 47433}, "text/html"),
                           ("with a negative count", {"lastModified": "2026-12-15T13:20:55.912Z", "numDoc": -1}, "application/json"),
                           ("with an object as its time", {"lastModified": {"t": 1}, "numDoc": 47433}, "application/json")]:
    stub(200, ctype, json.dumps(body).encode())
    raises(hgnc.HGNCError, hgnc.info, f"stub: info {label}")

# downloads: a bad body never lands, and a good cache is not refetched
hgnc.DEST = "stubdest"
stub(200, "text/plain", b"x" * 259064)
raises(hgnc.HGNCError, lambda: hgnc.fetch("withdrawn"), "stub: a download of the right size with the wrong bytes")
check(not os.path.exists(os.path.join("stubdest", "withdrawn_2026-12-01.txt")) and
      not [f for f in os.listdir("stubdest") if f.startswith(".part-")], "stub: nothing was saved, no temp file left")
good = open(os.path.join("hgnc_2026-12-01", "withdrawn_2026-12-01.txt"), "rb").read()
bad = bytearray(good); bad[100] ^= 1
open(os.path.join("stubdest", "withdrawn_2026-12-01.txt"), "wb").write(bad)
stub(200, "text/plain", good)
check(hgnc.fetch("withdrawn") == good and open(os.path.join("stubdest", "withdrawn_2026-12-01.txt"), "rb").read() == good,
      "stub: a same-size corrupt cache is downloaded again and replaced")
check(json.load(open(os.path.join("stubdest", "withdrawn_2026-12-01.txt.json")))["sha256"] ==
      "7bb6d1188de1ad822fa09babc1f6187cb2f24d487c567994f928061269663127", "stub: the new file's sidecar records its sha256")
os.remove(os.path.join("stubdest", "withdrawn_2026-12-01.txt"))
stub(206, "text/plain", good)
raises(hgnc.HGNCError, lambda: hgnc.fetch("withdrawn"), "stub: a 206 partial-content reply, even with the right bytes")
check(sorted(os.listdir("stubdest")) == ["withdrawn_2026-12-01.txt.json"], "stub: the 206 reply stored nothing")
open(os.path.join("stubdest", "withdrawn_2026-12-01.txt"), "wb").write(good)
hgnc._get = lambda *a, **k: (_ for _ in ()).throw(AssertionError("refetched"))
check(hgnc.fetch("withdrawn") == good, "a good cache is used without a request")
os.remove(os.path.join("stubdest", "withdrawn_2026-12-01.txt.json"))
os.mkdir(os.path.join("stubdest", "withdrawn_2026-12-01.txt.json"))
raises(hgnc.HGNCError, lambda: hgnc.fetch("withdrawn"), "stub: a sidecar that cannot be written raises HGNCError")
check(not [f for f in os.listdir("stubdest") if f.startswith(".part-")], "stub: the failed sidecar left no temp file")
real_pin = hgnc.FILES["withdrawn"]
hgnc.FILES["withdrawn"] = (real_pin[0], 20, hashlib.md5(b"z" * 10).hexdigest()) + real_pin[3:]
hgnc.DEST = "stubdest2"
stub(200, "text/plain", b"z" * 10)
raises(hgnc.HGNCError, lambda: hgnc.fetch("withdrawn"), "stub: a body whose md5 matches but whose size differs from the pin")
hgnc.FILES["withdrawn"] = real_pin
hgnc._get = real_get
hgnc.DEST = "hgnc_2026-12-01"

# bounded read: Content-Length must equal the pin, and a body past the pin is refused
class Resp(io.BytesIO):
    def __init__(self, body, length):
        super().__init__(body); self.status = 200
        self.headers = {"Content-Length": length} if length is not None else {}
    def __enter__(self): return self
    def __exit__(self, *a): return False
real_urlopen = hgnc.urllib.request.urlopen
big = Resp(b"y" * 20, "20")
hgnc.urllib.request.urlopen = lambda req, timeout=None: big
raises(hgnc.HGNCError, lambda: hgnc._get("https://x/", limit=10), "stub: Content-Length differing from the pin")
check(big.tell() == 0, "stub: that reply was refused before any of its body was read")
hgnc.urllib.request.urlopen = lambda req, timeout=None: Resp(b"y" * 21, None)
raises(hgnc.HGNCError, lambda: hgnc._get("https://x/", limit=20), "stub: a body longer than the pin, sent without a length")
hgnc.urllib.request.urlopen = lambda req, timeout=None: Resp(b'{"response": {}}', "27")
raises(hgnc.HGNCError, lambda: hgnc._get("https://x/"), "stub: a body shorter than its Content-Length")
hgnc.urllib.request.urlopen = real_urlopen

# parsing: every structural surprise in a file raises (pins bypassed so only the parser is tested)
real_fetch = hgnc.fetch
files = {k: real_fetch(k).decode() for k in hgnc.FILES}
def parse_with(name, edit):
    data = dict(files); data[name] = edit(data[name])
    hgnc.fetch = lambda k: data[k].encode()
    hgnc._tables.clear()
    return hgnc.tables()
lines = {k: v.split("\n") for k, v in files.items()}
def swap(name, i, new):
    return lambda text: "\n".join(lines[name][:i] + [new] + lines[name][i + 1:])
tp53 = next(i for i, l in enumerate(lines["complete"]) if l.startswith("HGNC:11998\t"))
w6 = next(i for i, l in enumerate(lines["withdrawn"]) if l.startswith("HGNC:6\t"))
w1 = next(i for i, l in enumerate(lines["withdrawn"]) if l.startswith("HGNC:1\t"))
w231 = next(i for i, l in enumerate(lines["withdrawn"]) if l.startswith("HGNC:231\t"))
f = lines["complete"][tp53].split("\t")
for label, name, edit in [
    ("a changed header", "complete", swap("complete", 0, lines["complete"][0].replace("prev_symbol", "previous_symbol"))),
    ("a row missing a field", "complete", swap("complete", tp53, "\t".join(f[:-1]))),
    ("a dropped row", "complete", lambda t: "\n".join(lines["complete"][:tp53] + lines["complete"][tp53 + 1:])),
    ("a status other than Approved", "complete", swap("complete", tp53, "\t".join(f[:5] + ["Entry Withdrawn"] + f[6:]))),
    ("a duplicated symbol", "complete", swap("complete", tp53, "\t".join([f[0], "BRCA2"] + f[2:]))),
    ("gene groups out of step with their ids", "complete", swap("complete", tp53, "\t".join(f[:12] + ["4068|1"] + f[13:]))),
    ("an id without the HGNC: prefix", "complete", swap("complete", tp53, "\t".join(["11998"] + f[1:]))),
    ("a malformed merge report", "withdrawn", swap("withdrawn", w6, "HGNC:6\tMerged/Split\tA1S9T\tHGNC:12469 UBA1 Approved")),
    ("a merge into a gene the complete set lacks", "withdrawn", swap("withdrawn", w6, "HGNC:6\tMerged/Split\tA1S9T\tHGNC:99999999|UBA1|Approved")),
    ("a merge naming the wrong symbol", "withdrawn", swap("withdrawn", w6, "HGNC:6\tMerged/Split\tA1S9T\tHGNC:12469|UBA2|Approved")),
    ("an Entry Withdrawn row with a merge report", "withdrawn", swap("withdrawn", w1, "HGNC:1\tEntry Withdrawn\tA12M1\tHGNC:12469|UBA1|Approved")),
    ("a withdrawn id that is also approved", "withdrawn", swap("withdrawn", w1, "HGNC:11998\tEntry Withdrawn\tA12M1\t")),
    ("a Merged/Split target that is not a withdrawn entry", "withdrawn", swap("withdrawn", w231, "HGNC:231\tMerged/Split\tADCR\tHGNC:12469|UBA1|Merged/Split")),
    ("a quote inside a list item", "complete", swap("complete", tp53, "\t".join(f[:7] + ['p53|"LFS1"'] + f[8:]))),
]:
    raises(hgnc.HGNCError, lambda: parse_with(name, edit), f"stub file: {label}")
# merge chains, followed through withdrawn entries to every approved gene
parse_with("withdrawn", swap("withdrawn", w231, "HGNC:231\tMerged/Split\tADCR\tHGNC:6|A1S9T|Merged/Split"))
check(hgnc.current_id("HGNC:231") == "HGNC:12469" and hgnc.current("ADCR")["hgnc_id"] == "HGNC:12469",
      "stub chain: ADCR -> A1S9T (merged) -> UBA1 is followed to UBA1")
parse_with("withdrawn", swap("withdrawn", w231, "HGNC:231\tMerged/Split\tADCR\tHGNC:12469|UBA1|Approved, HGNC:1531|CBBM|Merged/Split"))
for fn, label in [(lambda: hgnc.current_id("HGNC:231"), "id"), (lambda: hgnc.current("ADCR"), "symbol")]:
    try:
        fn(); check(False, f"stub chain: a split one step down is Ambiguous ({label})")
    except hgnc.Ambiguous as e:
        check([m["hgnc_id"] for m in e.matches] == ["HGNC:4206", "HGNC:9936", "HGNC:12469"],
              f"stub chain: a direct and an indirect split list all three approved genes ({label})")
parse_with("withdrawn", swap("withdrawn", w231, "HGNC:231\tMerged/Split\tADCR\tHGNC:1531|CBBM|Merged/Split"))
check([m["leads_to"] for m in hgnc.resolve("ADCR")] == [["HGNC:4206", "HGNC:9936"]],
      "stub chain: resolve() expands a merge-then-split to both approved genes")
parse_with("withdrawn", swap("withdrawn", w231, "HGNC:231\tMerged/Split\tADCR\tHGNC:231|ADCR|Merged/Split"))
raises(hgnc.Withdrawn, lambda: hgnc.current_id("HGNC:231"), "stub chain: a merge into itself ends as Withdrawn, not a loop")
hgnc.fetch = real_fetch
hgnc._tables.clear()
check(hgnc.current("TP53")["hgnc_id"] == "HGNC:11998", "the real files parse again after the stubs")
print(f"all {n} checks passed")
PYEOF
python3 -I tryit.py
```

Expect 83 `ok` lines ending in `all 83 checks passed`. On 2026-12-15 it took about
20 seconds, most of it downloading. Each of 53 single-check mutations of the helper makes it
fail.

## Sources

- HGNC licence: https://www.genenames.org/about/license/
- Download files: https://www.genenames.org/download/statistics-and-files/
- REST API help: https://www.genenames.org/help/rest/
- Seal RL et al. (2026) Genenames.org: the HGNC and PGNC resources in 2026. *Nucleic Acids
  Research*. doi:10.1093/nar/gkaf1229. PMID 41287213.
- Bruford EA et al. (2020) Guidelines for human gene nomenclature. *Nature Genetics*
  52:754–758. PMID 32747822.
