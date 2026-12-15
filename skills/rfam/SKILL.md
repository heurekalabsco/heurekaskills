---
name: rfam
description: Look up RNA families in Rfam (CC0) — family records by RF accession or id, clans, gathering thresholds, PDB structure mappings, full-alignment regions, paged member sequences, covariance models and seed alignments — via the open API and versioned FTP files, with identity, release and completeness checks on every reply
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, rna, non-coding-rna, rna-families, ebi]
covers: [rfam, rna family, rf accession, non-coding rna, ncrna, riboswitch, trna, snrna, mirna family, covariance model, infernal, cmscan, cmsearch, seed alignment, stockholm, gathering threshold, trusted cutoff, noise cutoff, clan, rfam clan, full region, rfamseq, pdb mapping, rna 3d structure, secondary structure, sam riboswitch, rfam release, embl-ebi, cc0, rfam.cm]
papers: [PMID:39526405, PMID:33211869, PMID:24008419]
access: [open]
datasets: ["https://rfam.org/family/RF00162?content-type=application/json", "https://rfam.org/family/SAM/acc?content-type=text/plain", "https://rfam.org/clan/CL00012?content-type=application/json", "https://rfam.org/family/RF00162/structures?content-type=application/json", "https://rfam.org/family/RF00162/regions?content-type=text/plain", "https://rfam.org/family/RF01725/sequences?content-type=application/json&page=1&page_size=200", "https://rfam.org/family/RF00162/cm?content-type=text/plain", "https://rfam.org/family/RF00162/alignment/stockholm?content-type=text/plain", https://ftp.ebi.ac.uk/pub/databases/Rfam/15.1/Rfam.pdb.gz]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-14
  against: Rfam 15.1 (released 2026-01-16) via rfam.org and ftp.ebi.ac.uk/pub/databases/Rfam/15.1 / Python 3.14.6 standard library / macOS
  executed: 6
  unverified: 0
---

# Rfam — RNA families, covariance models and structure mappings

Rfam is the EMBL-EBI database of non-coding RNA families. Each family has a stable accession
(`RF#####`) and a short id (`SAM`, `tRNA`), a hand-curated **seed alignment** with a consensus
secondary structure, a **covariance model** (CM) built from that seed with Infernal, a
**gathering threshold** (the bit score above which a hit belongs to the family), and the
**full alignment**: every region in Rfam's sequence collection that scores above the threshold.
Related families are grouped into **clans** (`CL#####`). Release 15.1 (2026-01-16) has 4,227
families. Everything is **CC0**, with no account or key.

What Rfam adds next to the registry's neighbours:

- [`interpro`](../interpro/SKILL.md) classifies **proteins** into families and domains; Rfam is
  the equivalent for **RNA**: families defined by sequence *and* conserved secondary structure,
  searched with covariance models rather than profile HMMs.
- RNAcentral (a separate, sequence-centred ncRNA database) collects ncRNA sequences from many
  member databases and uses Rfam to annotate them; Rfam is where the family definitions,
  thresholds and models live.
- [`rcsb-pdb`](../rcsb-pdb/SKILL.md) holds the 3D structures; Rfam tells you which PDB chains
  carry a member of a given family, and where on the model they align.

## Terms of use

The rfam.org footer reads "All Rfam data freely available under the Creative Commons Zero
licence (CC0)" (checked 2026-12-14). CC0 places no conditions on reuse; cite the Rfam paper
(PMID 39526405) as a courtesy. The PDB structures and the sequences Rfam annotates come from
other archives, which keep their own terms when you fetch them there.

## The data model

| Thing | Identifier | Where |
|---|---|---|
| Family | `RF00162` (accession), `SAM` (id) | `/family/<acc or id>` |
| Clan | `CL00012` | `/clan/<acc>` |
| Seed alignment | per family, Stockholm | `/family/<acc>/alignment/stockholm` |
| Covariance model | per family, Infernal 1.1 | `/family/<acc>/cm`; all families in `Rfam.cm.gz` (44 MB) |
| Full-alignment regions | sequence accession + start/end | `/family/<acc>/regions` (one table) or `/family/<acc>/sequences` (paged) |
| PDB mapping | PDB id + chain + residue range | `/family/<acc>/structures`; all families in `Rfam.pdb.gz` |

Points that trip people up, all measured on 2026-12-14:

- **Format is chosen with a `content-type=` query parameter.** Rfam answers **406** to the header
  `Accept: text/plain`, so the helper sends `Accept: */*` for text and lets the parameter pick.
- **Unknown ids answer HTTP 404 with JSON** `{"detail": "Family 'RF99999' not found"}` (and
  `Clan '…' not found`). The helper treats only that exact reply, for the id you asked for, as
  `NotFound`; any other 404, a 500, an HTML page or malformed JSON is `RfamError`. Once the
  family record has been found, a 404 from one of its sub-resources (structures, regions,
  sequences, model, seed) is an `RfamError`, never `NotFound`.
- **Big families don't fit in one regions table.** tRNA (RF00005) has about 5.3 million regions,
  and `/regions` answers **413**. The helper raises `TooMany`; page through `/sequences` instead.
- **`/sequences` caps `page_size` at 200** whatever you ask for, and reports `total`, `page` and
  `page_size`. The helper pages until it has `total` rows and refuses a short page before the
  last, a repeated row, a changing total or page size, and rows without integer coordinates.
- **`/sequences` and `/regions` count different things.** For RF01725, `/sequences` lists 417
  seed and 567 full rows (984 in all) while the regions table has 579 rows; for RF00162,
  `/sequences` has 457 seed and 9,804 full rows against 9,625 regions. The one count that always
  matches the family record is the seed count, so the helper requires `/sequences` to return
  exactly the record's seed rows, and refuses an empty full list or an empty regions table when
  the record reports full-alignment members. Use the endpoint whose rows you need, and don't add
  counts across them.
- **The regions table states its own release, size and columns** in its header
  (`# found 9625 regions`, `# columns: …`). The helper requires exactly one of each line, reads
  rows by the named columns (not by position), accepts CRLF, checks the row count and returns the
  release, so you can check it matches the family record's release.
- **Ids resolve through the family record.** Every lookup by id (`SAM`) is confirmed against the
  family record, so a resolution that lands on another family stops with an error.
- **The FTP `15.2/` directory exists but is incomplete** (it held only `Rfam.clanin` on
  2026-12-14) while the website still serves 15.1. Pin bulk files to the release the API reports.

## Setup

The helper is standard-library Python. This block writes it as `rfam.py` in the current
directory, and refuses to overwrite an existing file.

```bash
if [ -e rfam.py ]; then echo "rfam.py already exists; not overwriting it" >&2; exit 1; fi
cat > rfam.py <<'PYEOF'
"""rfam.py - Rfam (CC0) lookups that check shape, identity and completeness.

Every reply is checked before it is used. NotFound means Rfam's own documented
not-found reply for the id you asked for; any other failure raises RfamError.
"""
import gzip, hashlib, http.client, io, json, math, os, re, tempfile, time
import urllib.error, urllib.parse, urllib.request

BASE = "https://rfam.org"
FTP = "https://ftp.ebi.ac.uk/pub/databases/Rfam"
UA = "heurekaskills-rfam/1.0 (+https://heurekaskills.com/rfam/)"
MAX_BYTES = 64 * 1024 * 1024          # no Rfam reply this skill reads is larger
PAGE_SIZE = 200                       # the server caps page_size at 200
ACC_RE = re.compile(r"\ARF\d{5}\Z")
CLAN_RE = re.compile(r"\ACL\d{5}\Z")


class RfamError(Exception):
    """A request failed, or Rfam's reply was not in the documented shape."""


class NotFound(RfamError):
    """Rfam's documented not-found reply for the requested id."""


def _no_dups(pairs):
    keys = [k for k, _ in pairs]
    if len(keys) != len(set(keys)):
        raise ValueError(f"duplicate JSON key in {keys}")
    return dict(pairs)


class TooMany(RfamError):
    """The family has too many regions for one response (HTTP 413)."""


def _fetch(url, accept):
    """One GET. Returns (status, content_type, body). Reads at most MAX_BYTES + 1."""
    req = urllib.request.Request(url, headers={"Accept": accept, "User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            body = r.read(MAX_BYTES + 1)
            n = r.headers.get("Content-Length")
            if n is not None and n.isdigit() and len(body) != int(n) and len(body) <= MAX_BYTES:
                raise http.client.IncompleteRead(body, int(n) - len(body))   # retried by _get
            return r.status, r.headers.get("Content-Type", ""), body
    except urllib.error.HTTPError as e:
        body = e.read(MAX_BYTES + 1) if e.fp else b""
        return e.code, (e.headers.get("Content-Type", "") if e.headers else ""), body


def _get(url, accept, tries=6):
    for i in range(tries):
        try:
            status, ctype, body = _fetch(url, accept)
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if i + 1 < tries:
                time.sleep(3 * (i + 1))      # EBI's FTP host refuses connections now and then
                continue
            raise RfamError(f"{url}: {e}") from e
        if len(body) > MAX_BYTES:
            raise RfamError(f"{url}: reply larger than {MAX_BYTES} bytes")
        if status in (429, 500, 502, 503, 504) and i + 1 < tries:
            time.sleep(2 * (i + 1))
            continue
        return status, ctype.split(";")[0].strip().lower(), body
    raise RfamError(f"{url}: no reply")


def _api(path, kind):
    """kind 'json' or 'text'. Returns (status, parsed). Refuses HTML and other types."""
    sep = "&" if "?" in path else "?"
    want = "application/json" if kind == "json" else "text/plain"
    url = f"{BASE}{path}{sep}content-type={want}"
    # Rfam answers 406 to "Accept: text/plain"; the content-type parameter picks the format.
    status, ctype, body = _get(url, "application/json" if kind == "json" else "*/*")
    if status == 413:
        return status, None, url          # too large: the caller decides, whatever the body says
    try:
        text = body.decode("utf-8")
    except UnicodeDecodeError as e:
        raise RfamError(f"{url}: HTTP {status}, body is not UTF-8") from e
    if text.startswith("﻿"):
        text = text[1:]
    if ctype == "application/json":
        try:
            return status, json.loads(text, object_pairs_hook=_no_dups), url
        except ValueError as e:
            raise RfamError(f"{url}: HTTP {status}, malformed JSON") from e
    if kind == "text" and ctype == "text/plain" and not text.lstrip().startswith("<"):
        return status, text, url
    raise RfamError(f"{url}: HTTP {status}, expected {want}, got {ctype or 'no content type'}")


def _not_found(status, data, noun, ref):
    return (status == 404 and isinstance(data, dict) and set(data) == {"detail"}
            and data["detail"] == f"{noun} '{ref}' not found")


def _need(cond, url, what):
    if not cond:
        raise RfamError(f"{url}: {what}")


def accession(ref):
    """Rfam accession (RF#####) for an accession or a family id such as 'SAM'."""
    if not isinstance(ref, str) or not ref or ref != ref.strip():
        raise ValueError(f"not a family accession or id: {ref!r}")
    if ACC_RE.match(ref):
        return ref
    status, data, url = _api(f"/family/{urllib.parse.quote(ref, safe='')}/acc", "text")
    if _not_found(status, data, "Family", ref):
        raise NotFound(f"no Rfam family with id {ref!r}")
    _need(status == 200 and isinstance(data, str), url, f"HTTP {status}")
    acc = data.strip()
    _need(ACC_RE.match(acc), url, f"reply is not an accession: {acc[:40]!r}")
    return acc


def _resolve(ref):
    """Accession for ref, confirmed by the family record (so an id resolves to that family)."""
    return family(ref)["acc"]


def family(ref):
    """Family record, checked: the reply must describe exactly the family asked for."""
    acc = accession(ref)
    status, data, url = _api(f"/family/{acc}", "json")
    if _not_found(status, data, "Family", acc):
        raise NotFound(f"no Rfam family {acc}")
    _need(status != 404, url, "HTTP 404 that does not name this family")
    _need(status == 200 and isinstance(data, dict) and isinstance(data.get("rfam"), dict), url, f"HTTP {status} or no 'rfam' object")
    r = data["rfam"]
    _need(r.get("acc") == acc, url, f"asked for {acc}, got {r.get('acc')!r}")
    _need(isinstance(r.get("id"), str) and r["id"], url, "missing family id")
    if not ACC_RE.match(ref):
        _need(r["id"] == ref, url, f"asked for id {ref!r}, got {r['id']!r}")
    cur, cm, rel = r.get("curation"), r.get("cm"), r.get("release")
    _need(isinstance(cur, dict) and type(cur.get("num_seed")) is int and type(cur.get("num_full")) is int, url, "bad curation counts")
    _need(isinstance(cm, dict) and isinstance(cm.get("cutoffs"), dict), url, "missing CM cutoffs")
    cut = cm["cutoffs"]
    for k in ("gathering", "trusted", "noise"):
        _need(type(cut.get(k)) in (int, float) and math.isfinite(cut[k]), url, f"cutoff {k} is not a finite number")
    _need(isinstance(rel, dict) and re.fullmatch(r"\d+\.\d+", str(rel.get("number", ""))) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(rel.get("date", ""))), url, "bad release")
    clan = r.get("clan")
    _need(clan is None or (isinstance(clan, dict) and CLAN_RE.match(str(clan.get("acc", "")))), url, "bad clan")
    return {"acc": acc, "id": r["id"], "description": r.get("description"), "type": cur.get("type"),
            "num_seed": cur["num_seed"], "num_full": cur["num_full"], "num_species": cur.get("num_species"),
            "gathering": float(cut["gathering"]), "trusted": float(cut["trusted"]), "noise": float(cut["noise"]),
            "clan": clan["acc"] if clan else None, "release": rel["number"], "release_date": rel["date"]}


def clan(acc):
    if not isinstance(acc, str) or not CLAN_RE.match(acc):
        raise ValueError(f"not a clan accession: {acc!r}")
    status, data, url = _api(f"/clan/{acc}", "json")
    if _not_found(status, data, "Clan", acc):
        raise NotFound(f"no Rfam clan {acc}")
    _need(status == 200 and isinstance(data, dict) and data.get("acc") == acc, url, f"HTTP {status}, or clan acc is not {acc}")
    members = data.get("members")
    _need(isinstance(members, list) and members, url, "no members list")
    accs = [m.get("acc") if isinstance(m, dict) else None for m in members]
    _need(all(isinstance(a, str) and ACC_RE.match(a) for a in accs), url, "bad member accession")
    _need(len(set(accs)) == len(accs), url, "repeated member")
    return {"acc": acc, "id": data.get("id"), "members": accs}


def structures(acc):
    """PDB chains Rfam maps to the family's CM. A well-formed empty list means none.

    `chain` is the PDB author chain id (auth_asym_id), not the label asym id."""
    acc = _resolve(acc)
    status, data, url = _api(f"/family/{acc}/structures", "json")
    _need(status == 200 and isinstance(data, dict) and isinstance(data.get("mapping"), list), url, f"HTTP {status} or no 'mapping' list")
    out, seen = [], set()
    for m in data["mapping"]:
        _need(isinstance(m, dict) and m.get("rfam_acc") == acc, url, f"row for another family: {m!r:.80}")
        _need(re.fullmatch(r"[0-9][0-9a-z]{3}", str(m.get("pdb_id", ""))) and isinstance(m.get("chain"), str) and m["chain"], url, "bad pdb id or chain")
        for k in ("pdb_start", "pdb_end", "cm_start", "cm_end"):
            _need(type(m.get(k)) is int, url, f"{k} is not an integer")
        _need(1 <= m["cm_start"] <= m["cm_end"], url, f"bad CM bounds {m['cm_start']}-{m['cm_end']}")
        _need(type(m.get("bit_score")) in (int, float) and math.isfinite(m["bit_score"]), url, "bit_score is not a finite number")
        key = (m["pdb_id"], m["chain"], m["pdb_start"], m["pdb_end"])
        _need(key not in seen, url, f"repeated mapping {key}")
        seen.add(key)
        out.append({"pdb_id": m["pdb_id"], "chain": m["chain"], "pdb_start": m["pdb_start"], "pdb_end": m["pdb_end"],
                    "cm_start": m["cm_start"], "cm_end": m["cm_end"], "bit_score": float(m["bit_score"]),
                    "evalue": m.get("evalue_score")})
    return out


def regions(acc):
    """Full-alignment regions as one checked table: (release, rows).

    The header states the release and the region count; the rows must match it.
    Very large families (tRNA) answer 413: use sequences() instead.
    """
    fam = family(acc)
    acc = fam["acc"]
    status, data, url = _api(f"/family/{acc}/regions", "text")
    if status == 413:
        raise TooMany(f"{acc} has too many regions for one response; use sequences()")
    _need(status == 200 and isinstance(data, str), url, f"HTTP {status}")
    lines = data.replace("\r\n", "\n").split("\n")
    head = [l for l in lines if l.startswith("#")]
    rows = [l for l in lines if l and not l.startswith("#")]
    def one(prefix, pattern, what):
        hits = [h for h in head if h.startswith(prefix)]
        _need(len(hits) == 1, url, f"expected exactly one {what} line in the header, found {len(hits)}")
        m = re.fullmatch(pattern, hits[0])
        _need(m, url, f"malformed {what} line: {hits[0][:80]!r}")
        return m
    m_fam = one("# Rfam regions for family", r"# Rfam regions for family (\S+) \((RF\d{5})\)", "family")
    m_rel = one("# file built using", r"# file built using Rfam version (\d+\.\d+) \(released (\d{4}-\d{2}-\d{2})\)", "release")
    m_n = one("# found", r"# found (\d+) regions", "region-count")
    m_col = one("# columns:", r"# columns: (.+)", "columns")
    _need(m_fam.group(2) == acc, url, "header does not name this family")
    names = [c.strip() for c in m_col.group(1).split(",")]
    col = {n: k for k, n in enumerate(names)}
    need = {"sequence accession": "seq_acc", "bits score": "bits", "region start": "start", "region end": "end",
            "sequence description": "description", "species": "species", "NCBI tax ID": "taxid"}
    _need(set(need) <= set(col) and len(names) == len(set(names)), url, f"unexpected columns: {names}")
    _need(len(rows) == int(m_n.group(1)), url, f"header says {m_n.group(1)} regions, got {len(rows)} rows")
    _need(m_rel.group(1) == fam["release"], url, f"regions built from Rfam {m_rel.group(1)}, family record is {fam['release']}")
    _need(len(rows) > 0 or fam["num_full"] == 0, url, f"no regions, but the family record reports {fam['num_full']} full-alignment members")
    out = []
    for i, line in enumerate(rows, 1):
        f = line.split("\t")
        _need(len(f) == len(names), url, f"row {i} has {len(f)} fields, expected {len(names)}")
        v = {key: f[col[name]] for name, key in need.items()}
        try:
            bits = float(v["bits"])
            _need(math.isfinite(bits), url, f"row {i}: score is not finite")
            out.append({"seq_acc": v["seq_acc"], "bits": bits, "start": int(v["start"]), "end": int(v["end"]),
                        "description": v["description"], "species": v["species"], "taxid": int(v["taxid"]) if v["taxid"] else None})
        except ValueError as e:
            raise RfamError(f"{url}: row {i}: {e}") from e
        _need(out[-1]["seq_acc"] and out[-1]["start"] > 0 and out[-1]["end"] > 0, url, f"row {i}: bad accession or coordinates")
    return m_rel.group(1), out


def sequences(acc, page_size=PAGE_SIZE):
    """Every seed and full sequence, paged to completion and checked."""
    fam = family(acc)
    acc = fam["acc"]
    rows, seen, total, page, size = [], set(), None, 1, None
    while True:
        status, data, url = _api(f"/family/{acc}/sequences?page={page}&page_size={page_size}", "json")
        _need(status == 200 and isinstance(data, dict) and isinstance(data.get("sequences"), list), url, f"HTTP {status} or no 'sequences' list")
        _need(type(data.get("total")) is int and data.get("page") == page and type(data.get("page_size")) is int and data["page_size"] > 0, url, "bad paging fields")
        if total is None:
            total, size = data["total"], data["page_size"]
        _need(data["total"] == total, url, f"total changed from {total} to {data['total']} while paging")
        _need(data["page_size"] == size, url, f"page size changed from {size} to {data['page_size']} while paging")
        batch = data["sequences"]
        last = (page - 1) * size + len(batch) >= total
        _need(len(batch) == size or (last and len(batch) == total - (page - 1) * size), url,
              f"page {page} has {len(batch)} rows; every page but the last must be full ({size})")
        for s_ in batch:
            _need(isinstance(s_, dict) and s_.get("alignment_type") in ("Seed", "Full") and isinstance(s_.get("rfamseq_acc"), str) and s_["rfamseq_acc"], url, f"bad sequence row: {s_!r:.80}")
            for k in ("seq_start", "seq_end"):
                _need(isinstance(s_.get(k), str) and s_[k].isdigit() and int(s_[k]) > 0, url, f"{k} is not a positive integer: {s_.get(k)!r}")
            key = (s_["rfamseq_acc"], int(s_["seq_start"]), int(s_["seq_end"]), s_["alignment_type"])
            _need(key not in seen, url, f"repeated sequence {key}")
            seen.add(key)
            rows.append(s_)
        if last:
            break
        page += 1
    where = f"{BASE}/family/{acc}/sequences"
    _need(len(rows) == total, where, f"collected {len(rows)}, total {total}")
    n_seed = sum(r["alignment_type"] == "Seed" for r in rows)
    _need(n_seed == fam["num_seed"], where, f"{n_seed} seed rows, but the family record reports {fam['num_seed']}")
    _need(len(rows) > n_seed or fam["num_full"] == 0, where, f"no full rows, but the family record reports {fam['num_full']}")
    return rows


def _check_cm(text, fam):
    acc = fam["acc"] if isinstance(fam, dict) else fam
    lines = text.split("\n")
    if not (lines and lines[0].startswith("INFERNAL1/a")):
        return "not an Infernal 1.1 CM"
    if not any(re.fullmatch(rf"ACC\s+{acc}", l) for l in lines[:40]):
        return f"CM is not for {acc}"
    if text.rstrip().split("\n")[-1] != "//":
        return "CM is truncated (no closing //)"
    if not re.search(r"^CM\s*$", text, re.M) or not re.search(r"^HMMER3/f", text, re.M):
        return "CM has no model body (CM and HMM sections)"
    if isinstance(fam, dict):
        head = text.split("\nCM\n", 1)[0]
        ga = re.search(r"^GA\s+(\S+)$", head, re.M)
        nseq = re.search(r"^NSEQ\s+(\d+)$", head, re.M)
        if not ga or float(ga.group(1)) != fam["gathering"]:
            return f"CM GA {ga.group(1) if ga else None} does not match the family record's {fam['gathering']}"
        if not nseq or int(nseq.group(1)) != fam["num_seed"]:
            return f"CM NSEQ {nseq.group(1) if nseq else None} does not match the family record's {fam['num_seed']} seed sequences"
    return None


def _check_seed(text, fam):
    acc = fam["acc"] if isinstance(fam, dict) else fam
    if not text.startswith("# STOCKHOLM 1.0"):
        return "not a Stockholm alignment"
    records = [r for r in re.split(r"^//\s*$", text.replace("\r\n", "\n"), flags=re.M) if r.strip()]
    if len(records) != 1 or not text.rstrip().endswith("//"):
        return f"expected exactly one complete Stockholm record, found {len(records)}"
    accs = re.findall(r"^#=GF AC\s+(\S+)\s*$", records[0], re.M)
    if accs != [acc]:
        return f"alignment is not for {acc} (AC {accs})"
    seqs = [l for l in records[0].split("\n") if l and not l.startswith("#") and not l.startswith("//")]
    if not seqs:
        return "alignment has no sequences"
    if isinstance(fam, dict):
        names = {l.split()[0] for l in seqs}
        if len(names) != fam["num_seed"]:
            return f"seed has {len(names)} sequences, the family record reports {fam['num_seed']}"
        ga = re.search(r"^#=GF GA\s+(\S+)\s*$", records[0], re.M)
        if not ga or float(ga.group(1)) != fam["gathering"]:
            return f"seed GA {ga.group(1) if ga else None} does not match the family record's {fam['gathering']}"
    return None


def _sha(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def _cached(path, url, release, check):
    """True if path and its sidecar describe this url and release and the file still checks."""
    side = path + ".json"
    try:
        with open(side) as f:
            meta = json.load(f)
        if not isinstance(meta, dict) or meta.get("url") != url or meta.get("release") != release:
            return False
        if os.path.getsize(path) != meta.get("size") or _sha(path) != meta.get("sha256"):
            return False
        with open(path, encoding="utf-8") as f:
            return check(f.read()) is None
    except (OSError, ValueError, UnicodeDecodeError):
        return False


def _save(path, url, release, text, check):
    problem = check(text)
    if problem:
        raise RfamError(f"{url}: {problem}")
    d = os.path.dirname(os.path.abspath(path))
    os.makedirs(d, exist_ok=True)
    data = text.encode("utf-8")
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".rfam-")
    fd2, tmps = tempfile.mkstemp(dir=d, prefix=".rfam-")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
        meta = {"url": url, "release": release, "size": len(data), "sha256": hashlib.sha256(data).hexdigest()}
        with os.fdopen(fd2, "w") as f:
            json.dump(meta, f)
        os.replace(tmp, path)          # file first; a stale sidecar then no longer matches it
        os.replace(tmps, path + ".json")
    except BaseException:
        for t in (tmp, tmps):
            if os.path.exists(t):
                os.unlink(t)
        raise
    return path


def _download(acc, kind, path):
    fam = family(acc)
    url_path = {"cm": f"/family/{fam['acc']}/cm", "seed": f"/family/{fam['acc']}/alignment/stockholm"}[kind]
    check = (lambda t: _check_cm(t, fam)) if kind == "cm" else (lambda t: _check_seed(t, fam))
    url = BASE + url_path
    if _cached(path, url, fam["release"], check):
        return path, fam
    status, text, full = _api(url_path, "text")
    _need(status == 200 and isinstance(text, str), full, f"HTTP {status}")
    return _save(path, url, fam["release"], text, check), fam


def download_cm(acc, path):
    """The family's covariance model (Infernal 1.1 format), cached by release."""
    return _download(acc, "cm", path)


def download_seed(acc, path):
    """The family's seed alignment (Stockholm), cached by release."""
    return _download(acc, "seed", path)


def seed_gathering(text):
    """The GA (gathering) threshold written in a Stockholm seed."""
    m = re.search(r"^#=GF GA\s+(\S+)$", text, re.M)
    if not m:
        raise RfamError("seed alignment has no #=GF GA line")
    return float(m.group(1))


PDB_COLUMNS = ("rfam_acc", "pdb_id", "chain", "pdb_start", "pdb_end", "bit_score", "evalue", "cm_start", "cm_end", "colour")


def _parse_pdb(path):
    rows = []
    try:
        with gzip.open(path, "rt", encoding="utf-8", newline="") as f:
            for i, line in enumerate(f, 1):
                fl = line.rstrip("\n").split("\t")
                if len(fl) != len(PDB_COLUMNS) or not ACC_RE.match(fl[0]):
                    raise RfamError(f"{path}: line {i} is not a 10-column Rfam row")
                r = dict(zip(PDB_COLUMNS, fl))
                try:
                    for k in ("pdb_start", "pdb_end", "cm_start", "cm_end"):
                        r[k] = int(r[k])
                    r["bit_score"] = float(r["bit_score"])
                except ValueError as e:
                    raise RfamError(f"{path}: line {i}: {e}") from e
                if not (re.fullmatch(r"[0-9][0-9a-z]{3}", r["pdb_id"]) and r["chain"] and 1 <= r["cm_start"] <= r["cm_end"] and math.isfinite(r["bit_score"])):
                    raise RfamError(f"{path}: line {i}: bad PDB id, chain, CM bounds or score")
                rows.append(r)
    except (OSError, EOFError, UnicodeDecodeError) as e:
        raise RfamError(f"{path}: unreadable: {e}") from e
    if not rows:
        raise RfamError(f"{path}: file has no rows")
    return rows


def bulk_pdb(release, sha256, path):
    """Rfam.pdb.gz for a release from the versioned FTP directory, hash-pinned and parsed whole.

    A new download is checked and parsed in a temporary file; only then does it replace `path`."""
    url = f"{FTP}/{release}/Rfam.pdb.gz"
    if os.path.exists(path) and _sha(path) == sha256:
        return _parse_pdb(path)
    status, ctype, body = _get(url, "application/gzip")
    _need(status == 200, url, f"HTTP {status}")
    _need(hashlib.sha256(body).hexdigest() == sha256, url, "sha256 does not match the pinned value")
    d = os.path.dirname(os.path.abspath(path))
    os.makedirs(d, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".rfam-", suffix=".gz")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(body)
        rows = _parse_pdb(tmp)
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise
    return rows
PYEOF
python3 -c "import rfam; print('rfam.py ready')"
```

## Look up a family, its clan and its structures

```python
import rfam

fam = rfam.family("SAM")                # an id or an accession; the reply must be that family
print(fam["acc"], fam["id"], "|", fam["description"])
print("release", fam["release"], fam["release_date"], "| seed", fam["num_seed"], "full", fam["num_full"],
      "| GA", fam["gathering"], "TC", fam["trusted"], "NC", fam["noise"])

cl = rfam.clan(fam["clan"])
print("clan", cl["acc"], cl["id"], "->", ", ".join(cl["members"]))

pdb = rfam.structures(fam["acc"])
print(len(pdb), "PDB chain mappings, e.g.",
      ", ".join(f"{m['pdb_id']}:{m['chain']}" for m in sorted(pdb, key=lambda m: -m["bit_score"])[:3]))

try:
    rfam.family("RF99999")
except rfam.NotFound as e:
    print("NotFound:", e)
```

```text
RF00162 SAM | SAM riboswitch aptamer (S box leader)
release 15.1 2026-01-16 | seed 457 full 9625 | GA 44.4 TC 44.4 NC 44.3
clan CL00012 SAM -> RF00162, RF00634, RF01725
29 PDB chain mappings, e.g. 4kqy:A, 2gis:A, 3iqp:A
NotFound: no Rfam family RF99999
```

`family()` accepts an accession or an id. For an id it first asks Rfam for the accession, then
checks that the record it gets back carries both. GA, TC and NC are the gathering, trusted and
noise cutoffs in bits: a hit at or above GA is a family member.

## Regions and member sequences

```python
import collections, rfam

release, rows = rfam.regions("RF00162")     # header count and release are checked against the rows
print("Rfam", release, "|", len(rows), "full-alignment regions for RF00162")
top = collections.Counter(r["species"] for r in rows).most_common(2)
print("most regions:", top)

seqs = rfam.sequences("RF01725")            # paged to completion (200 per page), no repeats
print(len(seqs), "seed + full sequences for RF01725:", dict(collections.Counter(s["alignment_type"] for s in seqs)))

try:
    rfam.regions("RF00005")                 # tRNA: about 5.3 million regions
except rfam.TooMany as e:
    print("TooMany:", e)
```

```text
Rfam 15.1 | 9625 full-alignment regions for RF00162
most regions: [('Clostridium luticellarii', 30), ('Aneurinibacillus migulanus', 21)]
984 seed + full sequences for RF01725: {'Full': 567, 'Seed': 417}
TooMany: RF00005 has too many regions for one response; use sequences()
```

Region coordinates are 1-based and inclusive, as Rfam writes them; when `end` is smaller than
`start` the region is on the reverse strand. The regions table has seven columns: sequence
accession, bit score, start, end, description, species and NCBI taxon id.

## Covariance models and seed alignments

```python
import rfam

cm_path, fam = rfam.download_cm("RF00162", "rfam_cache/RF00162.cm")
seed_path, _ = rfam.download_seed("RF00162", "rfam_cache/RF00162.sto")
with open(cm_path) as f:
    head = dict(l.split(None, 1) for l in f.read().split("\n")[1:12] if " " in l)
print(cm_path, "| NAME", head["NAME"].strip(), "| ACC", head["ACC"].strip(), "| CLEN", head["CLEN"].strip())
with open(seed_path) as f:
    ga = rfam.seed_gathering(f.read())
print(seed_path, "| seed GA", ga, "| family GA", fam["gathering"], "| agree:", ga == fam["gathering"])
```

```text
rfam_cache/RF00162.cm | NAME SAM | ACC RF00162 | CLEN 108
rfam_cache/RF00162.sto | seed GA 44.4 | family GA 44.4 | agree: True
```

Both downloads are checked before they are kept: the CM must be an `INFERNAL1/a` model whose
`ACC` line names the family, which contains both the `CM` and the `HMMER3/f` model sections and
ends with `//`; the seed must be exactly one Stockholm record whose `#=GF AC` names the family,
with a closing `//`. Both must also agree with the family record: the model's `GA` and `NSEQ`, and
the seed's `#=GF GA` and number of sequences, must equal the record's gathering threshold and
seed count, so a file from another release is refused before it is cached. Each file is written to a temporary file and moved into place,
next to a sidecar recording its URL, the Rfam release, its size and its SHA-256. A cached copy is
reused only when all four still match and the file still checks; anything else is fetched again,
and a refused download leaves the existing file alone.

To search your own sequences against a model you need Infernal (not installed or run by this
skill). With it installed, `cmpress` the model and run `cmscan`, using Rfam's own cutoffs:

```text
cmpress rfam_cache/RF00162.cm
cmscan --cut_ga --rfam --nohmmonly --tblout hits.tbl rfam_cache/RF00162.cm my_sequences.fa
```

## Get the files

The release directories under `https://ftp.ebi.ac.uk/pub/databases/Rfam/<release>/` hold the
whole database for bulk work. For 15.1 (listing of 2026-12-14): `Rfam.cm.gz` (44 MB, every CM),
`Rfam.seed.gz`, `Rfam.full_region.gz`, `Rfam.clanin` (clan membership) and `Rfam.pdb.gz` (85 KB,
every PDB mapping). The directories publish no checksum file, so pin the SHA-256 you measured.
This block reads `Rfam.pdb.gz` for 15.1, checks it against the hash measured on 2026-12-14,
parses it whole in a temporary file before it replaces any existing copy, and checks every row as ten tab-separated columns: family, PDB id, chain, PDB start, PDB end, bit
score, E-value, CM start, CM end and a display colour.

```python
import collections, rfam

RELEASE, SHA256 = "15.1", "4eac9865f671325b0d09e50b7db49a0608e82a0f7de33ad7ee220bbb38290155"
rows = rfam.bulk_pdb(RELEASE, SHA256, "rfam_cache/Rfam-15.1.pdb.gz")
by_family = collections.Counter(r["rfam_acc"] for r in rows)
print(len(rows), "PDB mappings across", len(by_family), "families in Rfam", RELEASE)
print("RF00162:", by_family["RF00162"], "| most mapped:", by_family.most_common(1))
```

```text
12806 PDB mappings across 163 families in Rfam 15.1
RF00162: 29 | most mapped: [('RF00005', 3222)]
```

The bulk file and the API agree: both give 29 mappings for RF00162 in release 15.1.

## Joining to other skills

- **To proteins and their domains:** [`interpro`](../interpro/SKILL.md) and
  [`uniprot`](../uniprot/SKILL.md); Rfam covers the RNA side.
- **To 3D structures:** `structures()` gives `pdb_id` and `chain`, where **`chain` is the PDB
  author chain id (`auth_asym_id`)**, not the label asym id. Measured 2026-12-14: Rfam's `28uk`
  chain `Z` is an RNA whose author id is `Z`, while label asym id `Z` in that entry is a protein;
  `4v51` chain `CY` exists only as an author id. So look the chain up in
  [`rcsb-pdb`](../rcsb-pdb/SKILL.md) by author id. Rfam does not document which residue numbering
  `pdb_start`/`pdb_end` use (author `auth_seq_id` or sequential `label_seq_id`); treat them as
  positions to check against the chain's sequence before joining residues.
- **To sequences:** the region accessions are INSDC sequence accessions (with version), which
  [`ena`](../ena/SKILL.md) resolves.
- **To species:** the regions table's last column is an NCBI taxon id; join on that number, not
  on the species name.

## Try it

**Data:** the live Rfam API and the 15.1 FTP directory (CC0): the SAM riboswitch family
(RF00162), its clan CL00012, the SAM-I/IV family RF01725, tRNA (RF00005) and the absent
accession RF99999. **Run:** the block writes its own copy of the helper in a fresh directory,
checks live replies, then checks that malformed or failing replies (served by a stub) raise
`RfamError` rather than reading as "not found" or "nothing". **Expect:** `all checks passed`.
The live checks are invariants (identity, the regions header against its rows, the seed's GA
against the family record, the bulk file against the API), not today's counts.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > rfam.py <<'PYEOF'
"""rfam.py - Rfam (CC0) lookups that check shape, identity and completeness.

Every reply is checked before it is used. NotFound means Rfam's own documented
not-found reply for the id you asked for; any other failure raises RfamError.
"""
import gzip, hashlib, http.client, io, json, math, os, re, tempfile, time
import urllib.error, urllib.parse, urllib.request

BASE = "https://rfam.org"
FTP = "https://ftp.ebi.ac.uk/pub/databases/Rfam"
UA = "heurekaskills-rfam/1.0 (+https://heurekaskills.com/rfam/)"
MAX_BYTES = 64 * 1024 * 1024          # no Rfam reply this skill reads is larger
PAGE_SIZE = 200                       # the server caps page_size at 200
ACC_RE = re.compile(r"\ARF\d{5}\Z")
CLAN_RE = re.compile(r"\ACL\d{5}\Z")


class RfamError(Exception):
    """A request failed, or Rfam's reply was not in the documented shape."""


class NotFound(RfamError):
    """Rfam's documented not-found reply for the requested id."""


def _no_dups(pairs):
    keys = [k for k, _ in pairs]
    if len(keys) != len(set(keys)):
        raise ValueError(f"duplicate JSON key in {keys}")
    return dict(pairs)


class TooMany(RfamError):
    """The family has too many regions for one response (HTTP 413)."""


def _fetch(url, accept):
    """One GET. Returns (status, content_type, body). Reads at most MAX_BYTES + 1."""
    req = urllib.request.Request(url, headers={"Accept": accept, "User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            body = r.read(MAX_BYTES + 1)
            n = r.headers.get("Content-Length")
            if n is not None and n.isdigit() and len(body) != int(n) and len(body) <= MAX_BYTES:
                raise http.client.IncompleteRead(body, int(n) - len(body))   # retried by _get
            return r.status, r.headers.get("Content-Type", ""), body
    except urllib.error.HTTPError as e:
        body = e.read(MAX_BYTES + 1) if e.fp else b""
        return e.code, (e.headers.get("Content-Type", "") if e.headers else ""), body


def _get(url, accept, tries=6):
    for i in range(tries):
        try:
            status, ctype, body = _fetch(url, accept)
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if i + 1 < tries:
                time.sleep(3 * (i + 1))      # EBI's FTP host refuses connections now and then
                continue
            raise RfamError(f"{url}: {e}") from e
        if len(body) > MAX_BYTES:
            raise RfamError(f"{url}: reply larger than {MAX_BYTES} bytes")
        if status in (429, 500, 502, 503, 504) and i + 1 < tries:
            time.sleep(2 * (i + 1))
            continue
        return status, ctype.split(";")[0].strip().lower(), body
    raise RfamError(f"{url}: no reply")


def _api(path, kind):
    """kind 'json' or 'text'. Returns (status, parsed). Refuses HTML and other types."""
    sep = "&" if "?" in path else "?"
    want = "application/json" if kind == "json" else "text/plain"
    url = f"{BASE}{path}{sep}content-type={want}"
    # Rfam answers 406 to "Accept: text/plain"; the content-type parameter picks the format.
    status, ctype, body = _get(url, "application/json" if kind == "json" else "*/*")
    if status == 413:
        return status, None, url          # too large: the caller decides, whatever the body says
    try:
        text = body.decode("utf-8")
    except UnicodeDecodeError as e:
        raise RfamError(f"{url}: HTTP {status}, body is not UTF-8") from e
    if text.startswith("﻿"):
        text = text[1:]
    if ctype == "application/json":
        try:
            return status, json.loads(text, object_pairs_hook=_no_dups), url
        except ValueError as e:
            raise RfamError(f"{url}: HTTP {status}, malformed JSON") from e
    if kind == "text" and ctype == "text/plain" and not text.lstrip().startswith("<"):
        return status, text, url
    raise RfamError(f"{url}: HTTP {status}, expected {want}, got {ctype or 'no content type'}")


def _not_found(status, data, noun, ref):
    return (status == 404 and isinstance(data, dict) and set(data) == {"detail"}
            and data["detail"] == f"{noun} '{ref}' not found")


def _need(cond, url, what):
    if not cond:
        raise RfamError(f"{url}: {what}")


def accession(ref):
    """Rfam accession (RF#####) for an accession or a family id such as 'SAM'."""
    if not isinstance(ref, str) or not ref or ref != ref.strip():
        raise ValueError(f"not a family accession or id: {ref!r}")
    if ACC_RE.match(ref):
        return ref
    status, data, url = _api(f"/family/{urllib.parse.quote(ref, safe='')}/acc", "text")
    if _not_found(status, data, "Family", ref):
        raise NotFound(f"no Rfam family with id {ref!r}")
    _need(status == 200 and isinstance(data, str), url, f"HTTP {status}")
    acc = data.strip()
    _need(ACC_RE.match(acc), url, f"reply is not an accession: {acc[:40]!r}")
    return acc


def _resolve(ref):
    """Accession for ref, confirmed by the family record (so an id resolves to that family)."""
    return family(ref)["acc"]


def family(ref):
    """Family record, checked: the reply must describe exactly the family asked for."""
    acc = accession(ref)
    status, data, url = _api(f"/family/{acc}", "json")
    if _not_found(status, data, "Family", acc):
        raise NotFound(f"no Rfam family {acc}")
    _need(status != 404, url, "HTTP 404 that does not name this family")
    _need(status == 200 and isinstance(data, dict) and isinstance(data.get("rfam"), dict), url, f"HTTP {status} or no 'rfam' object")
    r = data["rfam"]
    _need(r.get("acc") == acc, url, f"asked for {acc}, got {r.get('acc')!r}")
    _need(isinstance(r.get("id"), str) and r["id"], url, "missing family id")
    if not ACC_RE.match(ref):
        _need(r["id"] == ref, url, f"asked for id {ref!r}, got {r['id']!r}")
    cur, cm, rel = r.get("curation"), r.get("cm"), r.get("release")
    _need(isinstance(cur, dict) and type(cur.get("num_seed")) is int and type(cur.get("num_full")) is int, url, "bad curation counts")
    _need(isinstance(cm, dict) and isinstance(cm.get("cutoffs"), dict), url, "missing CM cutoffs")
    cut = cm["cutoffs"]
    for k in ("gathering", "trusted", "noise"):
        _need(type(cut.get(k)) in (int, float) and math.isfinite(cut[k]), url, f"cutoff {k} is not a finite number")
    _need(isinstance(rel, dict) and re.fullmatch(r"\d+\.\d+", str(rel.get("number", ""))) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(rel.get("date", ""))), url, "bad release")
    clan = r.get("clan")
    _need(clan is None or (isinstance(clan, dict) and CLAN_RE.match(str(clan.get("acc", "")))), url, "bad clan")
    return {"acc": acc, "id": r["id"], "description": r.get("description"), "type": cur.get("type"),
            "num_seed": cur["num_seed"], "num_full": cur["num_full"], "num_species": cur.get("num_species"),
            "gathering": float(cut["gathering"]), "trusted": float(cut["trusted"]), "noise": float(cut["noise"]),
            "clan": clan["acc"] if clan else None, "release": rel["number"], "release_date": rel["date"]}


def clan(acc):
    if not isinstance(acc, str) or not CLAN_RE.match(acc):
        raise ValueError(f"not a clan accession: {acc!r}")
    status, data, url = _api(f"/clan/{acc}", "json")
    if _not_found(status, data, "Clan", acc):
        raise NotFound(f"no Rfam clan {acc}")
    _need(status == 200 and isinstance(data, dict) and data.get("acc") == acc, url, f"HTTP {status}, or clan acc is not {acc}")
    members = data.get("members")
    _need(isinstance(members, list) and members, url, "no members list")
    accs = [m.get("acc") if isinstance(m, dict) else None for m in members]
    _need(all(isinstance(a, str) and ACC_RE.match(a) for a in accs), url, "bad member accession")
    _need(len(set(accs)) == len(accs), url, "repeated member")
    return {"acc": acc, "id": data.get("id"), "members": accs}


def structures(acc):
    """PDB chains Rfam maps to the family's CM. A well-formed empty list means none.

    `chain` is the PDB author chain id (auth_asym_id), not the label asym id."""
    acc = _resolve(acc)
    status, data, url = _api(f"/family/{acc}/structures", "json")
    _need(status == 200 and isinstance(data, dict) and isinstance(data.get("mapping"), list), url, f"HTTP {status} or no 'mapping' list")
    out, seen = [], set()
    for m in data["mapping"]:
        _need(isinstance(m, dict) and m.get("rfam_acc") == acc, url, f"row for another family: {m!r:.80}")
        _need(re.fullmatch(r"[0-9][0-9a-z]{3}", str(m.get("pdb_id", ""))) and isinstance(m.get("chain"), str) and m["chain"], url, "bad pdb id or chain")
        for k in ("pdb_start", "pdb_end", "cm_start", "cm_end"):
            _need(type(m.get(k)) is int, url, f"{k} is not an integer")
        _need(1 <= m["cm_start"] <= m["cm_end"], url, f"bad CM bounds {m['cm_start']}-{m['cm_end']}")
        _need(type(m.get("bit_score")) in (int, float) and math.isfinite(m["bit_score"]), url, "bit_score is not a finite number")
        key = (m["pdb_id"], m["chain"], m["pdb_start"], m["pdb_end"])
        _need(key not in seen, url, f"repeated mapping {key}")
        seen.add(key)
        out.append({"pdb_id": m["pdb_id"], "chain": m["chain"], "pdb_start": m["pdb_start"], "pdb_end": m["pdb_end"],
                    "cm_start": m["cm_start"], "cm_end": m["cm_end"], "bit_score": float(m["bit_score"]),
                    "evalue": m.get("evalue_score")})
    return out


def regions(acc):
    """Full-alignment regions as one checked table: (release, rows).

    The header states the release and the region count; the rows must match it.
    Very large families (tRNA) answer 413: use sequences() instead.
    """
    fam = family(acc)
    acc = fam["acc"]
    status, data, url = _api(f"/family/{acc}/regions", "text")
    if status == 413:
        raise TooMany(f"{acc} has too many regions for one response; use sequences()")
    _need(status == 200 and isinstance(data, str), url, f"HTTP {status}")
    lines = data.replace("\r\n", "\n").split("\n")
    head = [l for l in lines if l.startswith("#")]
    rows = [l for l in lines if l and not l.startswith("#")]
    def one(prefix, pattern, what):
        hits = [h for h in head if h.startswith(prefix)]
        _need(len(hits) == 1, url, f"expected exactly one {what} line in the header, found {len(hits)}")
        m = re.fullmatch(pattern, hits[0])
        _need(m, url, f"malformed {what} line: {hits[0][:80]!r}")
        return m
    m_fam = one("# Rfam regions for family", r"# Rfam regions for family (\S+) \((RF\d{5})\)", "family")
    m_rel = one("# file built using", r"# file built using Rfam version (\d+\.\d+) \(released (\d{4}-\d{2}-\d{2})\)", "release")
    m_n = one("# found", r"# found (\d+) regions", "region-count")
    m_col = one("# columns:", r"# columns: (.+)", "columns")
    _need(m_fam.group(2) == acc, url, "header does not name this family")
    names = [c.strip() for c in m_col.group(1).split(",")]
    col = {n: k for k, n in enumerate(names)}
    need = {"sequence accession": "seq_acc", "bits score": "bits", "region start": "start", "region end": "end",
            "sequence description": "description", "species": "species", "NCBI tax ID": "taxid"}
    _need(set(need) <= set(col) and len(names) == len(set(names)), url, f"unexpected columns: {names}")
    _need(len(rows) == int(m_n.group(1)), url, f"header says {m_n.group(1)} regions, got {len(rows)} rows")
    _need(m_rel.group(1) == fam["release"], url, f"regions built from Rfam {m_rel.group(1)}, family record is {fam['release']}")
    _need(len(rows) > 0 or fam["num_full"] == 0, url, f"no regions, but the family record reports {fam['num_full']} full-alignment members")
    out = []
    for i, line in enumerate(rows, 1):
        f = line.split("\t")
        _need(len(f) == len(names), url, f"row {i} has {len(f)} fields, expected {len(names)}")
        v = {key: f[col[name]] for name, key in need.items()}
        try:
            bits = float(v["bits"])
            _need(math.isfinite(bits), url, f"row {i}: score is not finite")
            out.append({"seq_acc": v["seq_acc"], "bits": bits, "start": int(v["start"]), "end": int(v["end"]),
                        "description": v["description"], "species": v["species"], "taxid": int(v["taxid"]) if v["taxid"] else None})
        except ValueError as e:
            raise RfamError(f"{url}: row {i}: {e}") from e
        _need(out[-1]["seq_acc"] and out[-1]["start"] > 0 and out[-1]["end"] > 0, url, f"row {i}: bad accession or coordinates")
    return m_rel.group(1), out


def sequences(acc, page_size=PAGE_SIZE):
    """Every seed and full sequence, paged to completion and checked."""
    fam = family(acc)
    acc = fam["acc"]
    rows, seen, total, page, size = [], set(), None, 1, None
    while True:
        status, data, url = _api(f"/family/{acc}/sequences?page={page}&page_size={page_size}", "json")
        _need(status == 200 and isinstance(data, dict) and isinstance(data.get("sequences"), list), url, f"HTTP {status} or no 'sequences' list")
        _need(type(data.get("total")) is int and data.get("page") == page and type(data.get("page_size")) is int and data["page_size"] > 0, url, "bad paging fields")
        if total is None:
            total, size = data["total"], data["page_size"]
        _need(data["total"] == total, url, f"total changed from {total} to {data['total']} while paging")
        _need(data["page_size"] == size, url, f"page size changed from {size} to {data['page_size']} while paging")
        batch = data["sequences"]
        last = (page - 1) * size + len(batch) >= total
        _need(len(batch) == size or (last and len(batch) == total - (page - 1) * size), url,
              f"page {page} has {len(batch)} rows; every page but the last must be full ({size})")
        for s_ in batch:
            _need(isinstance(s_, dict) and s_.get("alignment_type") in ("Seed", "Full") and isinstance(s_.get("rfamseq_acc"), str) and s_["rfamseq_acc"], url, f"bad sequence row: {s_!r:.80}")
            for k in ("seq_start", "seq_end"):
                _need(isinstance(s_.get(k), str) and s_[k].isdigit() and int(s_[k]) > 0, url, f"{k} is not a positive integer: {s_.get(k)!r}")
            key = (s_["rfamseq_acc"], int(s_["seq_start"]), int(s_["seq_end"]), s_["alignment_type"])
            _need(key not in seen, url, f"repeated sequence {key}")
            seen.add(key)
            rows.append(s_)
        if last:
            break
        page += 1
    where = f"{BASE}/family/{acc}/sequences"
    _need(len(rows) == total, where, f"collected {len(rows)}, total {total}")
    n_seed = sum(r["alignment_type"] == "Seed" for r in rows)
    _need(n_seed == fam["num_seed"], where, f"{n_seed} seed rows, but the family record reports {fam['num_seed']}")
    _need(len(rows) > n_seed or fam["num_full"] == 0, where, f"no full rows, but the family record reports {fam['num_full']}")
    return rows


def _check_cm(text, fam):
    acc = fam["acc"] if isinstance(fam, dict) else fam
    lines = text.split("\n")
    if not (lines and lines[0].startswith("INFERNAL1/a")):
        return "not an Infernal 1.1 CM"
    if not any(re.fullmatch(rf"ACC\s+{acc}", l) for l in lines[:40]):
        return f"CM is not for {acc}"
    if text.rstrip().split("\n")[-1] != "//":
        return "CM is truncated (no closing //)"
    if not re.search(r"^CM\s*$", text, re.M) or not re.search(r"^HMMER3/f", text, re.M):
        return "CM has no model body (CM and HMM sections)"
    if isinstance(fam, dict):
        head = text.split("\nCM\n", 1)[0]
        ga = re.search(r"^GA\s+(\S+)$", head, re.M)
        nseq = re.search(r"^NSEQ\s+(\d+)$", head, re.M)
        if not ga or float(ga.group(1)) != fam["gathering"]:
            return f"CM GA {ga.group(1) if ga else None} does not match the family record's {fam['gathering']}"
        if not nseq or int(nseq.group(1)) != fam["num_seed"]:
            return f"CM NSEQ {nseq.group(1) if nseq else None} does not match the family record's {fam['num_seed']} seed sequences"
    return None


def _check_seed(text, fam):
    acc = fam["acc"] if isinstance(fam, dict) else fam
    if not text.startswith("# STOCKHOLM 1.0"):
        return "not a Stockholm alignment"
    records = [r for r in re.split(r"^//\s*$", text.replace("\r\n", "\n"), flags=re.M) if r.strip()]
    if len(records) != 1 or not text.rstrip().endswith("//"):
        return f"expected exactly one complete Stockholm record, found {len(records)}"
    accs = re.findall(r"^#=GF AC\s+(\S+)\s*$", records[0], re.M)
    if accs != [acc]:
        return f"alignment is not for {acc} (AC {accs})"
    seqs = [l for l in records[0].split("\n") if l and not l.startswith("#") and not l.startswith("//")]
    if not seqs:
        return "alignment has no sequences"
    if isinstance(fam, dict):
        names = {l.split()[0] for l in seqs}
        if len(names) != fam["num_seed"]:
            return f"seed has {len(names)} sequences, the family record reports {fam['num_seed']}"
        ga = re.search(r"^#=GF GA\s+(\S+)\s*$", records[0], re.M)
        if not ga or float(ga.group(1)) != fam["gathering"]:
            return f"seed GA {ga.group(1) if ga else None} does not match the family record's {fam['gathering']}"
    return None


def _sha(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def _cached(path, url, release, check):
    """True if path and its sidecar describe this url and release and the file still checks."""
    side = path + ".json"
    try:
        with open(side) as f:
            meta = json.load(f)
        if not isinstance(meta, dict) or meta.get("url") != url or meta.get("release") != release:
            return False
        if os.path.getsize(path) != meta.get("size") or _sha(path) != meta.get("sha256"):
            return False
        with open(path, encoding="utf-8") as f:
            return check(f.read()) is None
    except (OSError, ValueError, UnicodeDecodeError):
        return False


def _save(path, url, release, text, check):
    problem = check(text)
    if problem:
        raise RfamError(f"{url}: {problem}")
    d = os.path.dirname(os.path.abspath(path))
    os.makedirs(d, exist_ok=True)
    data = text.encode("utf-8")
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".rfam-")
    fd2, tmps = tempfile.mkstemp(dir=d, prefix=".rfam-")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
        meta = {"url": url, "release": release, "size": len(data), "sha256": hashlib.sha256(data).hexdigest()}
        with os.fdopen(fd2, "w") as f:
            json.dump(meta, f)
        os.replace(tmp, path)          # file first; a stale sidecar then no longer matches it
        os.replace(tmps, path + ".json")
    except BaseException:
        for t in (tmp, tmps):
            if os.path.exists(t):
                os.unlink(t)
        raise
    return path


def _download(acc, kind, path):
    fam = family(acc)
    url_path = {"cm": f"/family/{fam['acc']}/cm", "seed": f"/family/{fam['acc']}/alignment/stockholm"}[kind]
    check = (lambda t: _check_cm(t, fam)) if kind == "cm" else (lambda t: _check_seed(t, fam))
    url = BASE + url_path
    if _cached(path, url, fam["release"], check):
        return path, fam
    status, text, full = _api(url_path, "text")
    _need(status == 200 and isinstance(text, str), full, f"HTTP {status}")
    return _save(path, url, fam["release"], text, check), fam


def download_cm(acc, path):
    """The family's covariance model (Infernal 1.1 format), cached by release."""
    return _download(acc, "cm", path)


def download_seed(acc, path):
    """The family's seed alignment (Stockholm), cached by release."""
    return _download(acc, "seed", path)


def seed_gathering(text):
    """The GA (gathering) threshold written in a Stockholm seed."""
    m = re.search(r"^#=GF GA\s+(\S+)$", text, re.M)
    if not m:
        raise RfamError("seed alignment has no #=GF GA line")
    return float(m.group(1))


PDB_COLUMNS = ("rfam_acc", "pdb_id", "chain", "pdb_start", "pdb_end", "bit_score", "evalue", "cm_start", "cm_end", "colour")


def _parse_pdb(path):
    rows = []
    try:
        with gzip.open(path, "rt", encoding="utf-8", newline="") as f:
            for i, line in enumerate(f, 1):
                fl = line.rstrip("\n").split("\t")
                if len(fl) != len(PDB_COLUMNS) or not ACC_RE.match(fl[0]):
                    raise RfamError(f"{path}: line {i} is not a 10-column Rfam row")
                r = dict(zip(PDB_COLUMNS, fl))
                try:
                    for k in ("pdb_start", "pdb_end", "cm_start", "cm_end"):
                        r[k] = int(r[k])
                    r["bit_score"] = float(r["bit_score"])
                except ValueError as e:
                    raise RfamError(f"{path}: line {i}: {e}") from e
                if not (re.fullmatch(r"[0-9][0-9a-z]{3}", r["pdb_id"]) and r["chain"] and 1 <= r["cm_start"] <= r["cm_end"] and math.isfinite(r["bit_score"])):
                    raise RfamError(f"{path}: line {i}: bad PDB id, chain, CM bounds or score")
                rows.append(r)
    except (OSError, EOFError, UnicodeDecodeError) as e:
        raise RfamError(f"{path}: unreadable: {e}") from e
    if not rows:
        raise RfamError(f"{path}: file has no rows")
    return rows


def bulk_pdb(release, sha256, path):
    """Rfam.pdb.gz for a release from the versioned FTP directory, hash-pinned and parsed whole.

    A new download is checked and parsed in a temporary file; only then does it replace `path`."""
    url = f"{FTP}/{release}/Rfam.pdb.gz"
    if os.path.exists(path) and _sha(path) == sha256:
        return _parse_pdb(path)
    status, ctype, body = _get(url, "application/gzip")
    _need(status == 200, url, f"HTTP {status}")
    _need(hashlib.sha256(body).hexdigest() == sha256, url, "sha256 does not match the pinned value")
    d = os.path.dirname(os.path.abspath(path))
    os.makedirs(d, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".rfam-", suffix=".gz")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(body)
        rows = _parse_pdb(tmp)
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise
    return rows
PYEOF
cat > checks.py <<'PYEOF'
import json, os, rfam

def ok(cond, msg):
    if not cond:
        raise SystemExit(f"FAIL: {msg}")
    print("ok  ", msg)

def raises(exc, fn, msg, text=None):
    try:
        fn()
    except exc as e:
        if type(e) is not exc:
            raise SystemExit(f"FAIL: {msg}: got {type(e).__name__}: {e}")
        if text is not None and text not in str(e):
            raise SystemExit(f"FAIL: {msg}: wrong reason: {e}")
        print("ok  ", msg)
        return
    raise SystemExit(f"FAIL: {msg}: no {exc.__name__} raised")

real = rfam._fetch
def stub(routes):
    def fake(url, accept):
        for key, reply in routes.items():
            if key in url:
                return reply
        return real(url, accept)
    rfam._fetch = fake

# ---- live: identity, cross-endpoint agreement, completeness -------------------------------
fam = rfam.family("SAM")
ok(fam["acc"] == "RF00162" and fam["id"] == "SAM" and fam["clan"] == "CL00012", "SAM resolves to RF00162 in clan CL00012")
ok(rfam.family("RF00162")["id"] == "SAM", "RF00162 is the SAM family")
ok("RF00162" in rfam.clan("CL00012")["members"], "clan CL00012 lists RF00162")
pdb = rfam.structures("RF00162")
ok({"2gis", "4kqy"} <= {m["pdb_id"] for m in pdb}, "RF00162 maps to PDB 2GIS and 4KQY")
release, rows = rfam.regions("RF00162")
ok(release == fam["release"], f"regions file built from the same release as the family record ({release})")
ok(len(rows) > 5000, f"{len(rows)} regions, matching the header count")
seqs = rfam.sequences("RF01725")
ok(len(seqs) > 400 and {s["alignment_type"] for s in seqs} == {"Seed", "Full"}, f"RF01725 paged to completion: {len(seqs)} rows")
cm_path, _ = rfam.download_cm("RF00162", "cache/RF00162.cm")
seed_path, _ = rfam.download_seed("RF00162", "cache/RF00162.sto")
with open(seed_path) as f:
    ok(rfam.seed_gathering(f.read()) == fam["gathering"], "seed alignment's GA equals the family record's gathering threshold")
with open(cm_path) as f:
    ok(rfam._check_cm(f.read(), fam) is None, "downloaded CM is RF00162's model, with the record's GA and seed count")
raises(rfam.NotFound, lambda: rfam.family("RF99999"), "RF99999 is NotFound (documented 404)")
raises(rfam.NotFound, lambda: rfam.family("NOTAFAMILY"), "unknown id is NotFound")
raises(rfam.TooMany, lambda: rfam.regions("RF00005"), "tRNA regions answer 413 -> TooMany")
bulk = rfam.bulk_pdb("15.1", "4eac9865f671325b0d09e50b7db49a0608e82a0f7de33ad7ee220bbb38290155", "cache/Rfam-15.1.pdb.gz")
ok(sum(r["rfam_acc"] == "RF00162" for r in bulk) == len(pdb), "bulk Rfam.pdb.gz agrees with the API on RF00162's mappings")

hdr = "# Rfam regions for family SAM (RF00162)\r\n# file built using Rfam version 15.1 (released 2026-01-16)\r\n# found 1 regions\r\n# columns: sequence accession, region end, region start, bits score, sequence description, species, NCBI tax ID\r\nA.1\t20\t10\t5.0\td\ts\t7\r\n"
stub({"/regions": (200, "text/plain", hdr.encode())})
_, crlf = rfam.regions("RF00162")
ok(crlf == [{"seq_acc": "A.1", "bits": 5.0, "start": 10, "end": 20, "description": "d", "species": "s", "taxid": 7}], "a CRLF regions table with reordered columns parses by column name")
rfam._fetch = real

# ---- cache: a same-size corrupted copy is refetched; a bad download leaves the good file --
with open(cm_path, "r+b") as f:
    f.seek(200); b = f.read(1); f.seek(200); f.write(b"#" if b != b"#" else b"!")
rfam.download_cm("RF00162", cm_path)
with open(cm_path) as f, open(cm_path + ".json") as g:
    ok(rfam._sha(cm_path) == json.load(g)["sha256"] and rfam._check_cm(f.read(), fam) is None, "corrupted cached CM is replaced")
good = open(cm_path, "rb").read()

# ---- stubbed replies: every failure is RfamError, never NotFound or an empty result -----

J = "application/json"
fam_ok = json.dumps({"rfam": {"acc": "RF00162", "id": "SAM", "curation": {"num_seed": 1, "num_full": 2, "type": "x"},
                     "cm": {"cutoffs": {"gathering": 1.0, "trusted": 1.0, "noise": 0.5}},
                     "release": {"number": "15.1", "date": "2026-01-16"}, "clan": None}}).encode()
cases = [
    ("HTML page with HTTP 200", {"/family/RF00162?": (200, "text/html", b"<!doctype html><html></html>")}, lambda: rfam.family("RF00162"), "expected application/json"),
    ("JSON for another family", {"/family/RF00162?": (200, J, fam_ok.replace(b"RF00162", b"RF00163"))}, lambda: rfam.family("RF00162"), "asked for RF00162"),
    ("HTTP 500 is not NotFound", {"/family/RF00162?": (500, "text/html", b"<html>")}, lambda: rfam.family("RF00162"), "HTTP 500"),
    ("404 naming another id", {"/family/RF00162?": (404, J, b'{"detail":"Family \'RF00163\' not found"}')}, lambda: rfam.family("RF00162"), "HTTP 404"),
    ("cutoff that is a string", {"/family/RF00162?": (200, J, fam_ok.replace(b'"gathering": 1.0', b'"gathering": "1.0"'))}, lambda: rfam.family("RF00162"), "not a finite number"),
    ("structures row for another family", {"/structures": (200, J, json.dumps({"mapping": [{"rfam_acc": "RF00001", "pdb_id": "2gis", "chain": "A", "pdb_start": 1, "pdb_end": 2, "cm_start": 1, "cm_end": 2, "bit_score": 1.0}]}).encode())}, lambda: rfam.structures("RF00162"), "another family"),
    ("regions header count mismatch", {"/regions": (200, "text/plain", b"# Rfam regions for family SAM (RF00162)\n# file built using Rfam version 15.1 (released 2026-01-16)\n# found 2 regions\n# columns: sequence accession, bits score, region start, region end, sequence description, species, NCBI tax ID\nA.1\t1.0\t1\t2\td\ts\t1\n")}, lambda: rfam.regions("RF00162"), "header says 2"),
    ("regions without a header", {"/regions": (200, "text/plain", b"A.1\t1.0\t1\t2\td\ts\t1\n")}, lambda: rfam.regions("RF00162"), "exactly one family"),
    ("regions header for another family", {"/regions": (200, "text/plain", b"# Rfam regions for family X (RF00001)\n# file built using Rfam version 15.1 (released 2026-01-16)\n# found 1 regions\n# columns: sequence accession, bits score, region start, region end, sequence description, species, NCBI tax ID\nA.1\t1.0\t1\t2\td\ts\t1\n")}, lambda: rfam.regions("RF00162"), "does not name this family"),
    ("regions header without release or count", {"/regions": (200, "text/plain", b"# Rfam regions for family SAM (RF00162)\nA.1\t1.0\t1\t2\td\ts\t1\n")}, lambda: rfam.regions("RF00162"), "exactly one release"),
    ("sequences: early empty page", {"page=1&": (200, J, json.dumps({"sequences": [], "total": 5, "page": 1, "page_size": 200}).encode())}, lambda: rfam.sequences("RF01725"), "must be full"),
    ("sequences: total changes", {"page=1&": (200, J, json.dumps({"sequences": [{"rfamseq_acc": "A", "seq_start": "1", "seq_end": "2", "alignment_type": "Seed"}], "total": 2, "page": 1, "page_size": 1}).encode()),
                                  "page=2&": (200, J, json.dumps({"sequences": [{"rfamseq_acc": "B", "seq_start": "1", "seq_end": "2", "alignment_type": "Seed"}], "total": 3, "page": 2, "page_size": 1}).encode())}, lambda: rfam.sequences("RF01725"), "total changed"),
    ("sequences: repeated row", {"page=1&": (200, J, json.dumps({"sequences": [{"rfamseq_acc": "A", "seq_start": "1", "seq_end": "2", "alignment_type": "Seed"}], "total": 2, "page": 1, "page_size": 1}).encode()),
                                 "page=2&": (200, J, json.dumps({"sequences": [{"rfamseq_acc": "A", "seq_start": "1", "seq_end": "2", "alignment_type": "Seed"}], "total": 2, "page": 2, "page_size": 1}).encode())}, lambda: rfam.sequences("RF01725"), "repeated"),
    ("CM for another family", {"/cm?": (200, "text/plain", b"INFERNAL1/a [1.1.4]\nNAME x\nACC      RF00001\nCM\nHMMER3/f\n//\n")}, lambda: rfam.download_cm("RF00162", "cache/other.cm"), "not for RF00162"),
    ("truncated CM", {"/cm?": (200, "text/plain", b"INFERNAL1/a [1.1.4]\nNAME x\nACC      RF00162\nCLEN 108\nCM\nHMMER3/f\n")}, lambda: rfam.download_cm("RF00162", "cache/trunc.cm"), "truncated"),
    ("id resolving to another family", {"/family/SAM/acc": (200, "text/plain", b"RF00163"),
                                        "/family/RF00163?": (200, J, fam_ok.replace(b"RF00162", b"RF00163").replace(b'"id": "SAM"', b'"id": "SAM-II"'))}, lambda: rfam.structures("SAM"), "asked for id 'SAM'"),
    ("404 with duplicate detail keys", {"/family/RF00162?": (404, J, b'{"detail":"Family \'RF00163\' not found","detail":"Family \'RF00162\' not found"}')}, lambda: rfam.family("RF00162"), "malformed JSON"),
    ("gathering threshold NaN", {"/family/RF00162?": (200, J, fam_ok.replace(b'"gathering": 1.0', b'"gathering": NaN'))}, lambda: rfam.family("RF00162"), "finite"),
    ("structures with CM bounds 0..-3", {"/structures": (200, J, json.dumps({"mapping": [{"rfam_acc": "RF00162", "pdb_id": "2gis", "chain": "A", "pdb_start": 1, "pdb_end": 2, "cm_start": 0, "cm_end": -3, "bit_score": 1.0}]}).encode())}, lambda: rfam.structures("RF00162"), "CM bounds"),
    ("regions: two count lines", {"/regions": (200, "text/plain", b"# Rfam regions for family SAM (RF00162)\n# file built using Rfam version 15.1 (released 2026-01-16)\n# found 0 regions\n# found 1 regions\n# columns: sequence accession, bits score, region start, region end, sequence description, species, NCBI tax ID\nA.1\t1.0\t1\t2\td\ts\t1\n")}, lambda: rfam.regions("RF00162"), "exactly one region-count"),
    ("sequences: short first page", {"page=1&": (200, J, json.dumps({"sequences": [{"rfamseq_acc": "A", "seq_start": "1", "seq_end": "2", "alignment_type": "Seed"}], "total": 3, "page": 1, "page_size": 2}).encode())}, lambda: rfam.sequences("RF01725"), "must be full"),
    ("sequences: page size changes", {"page=1&": (200, J, json.dumps({"sequences": [{"rfamseq_acc": "A", "seq_start": "1", "seq_end": "2", "alignment_type": "Seed"}, {"rfamseq_acc": "B", "seq_start": "1", "seq_end": "2", "alignment_type": "Seed"}], "total": 4, "page": 1, "page_size": 2}).encode()),
                                      "page=2&": (200, J, json.dumps({"sequences": [{"rfamseq_acc": "D", "seq_start": "1", "seq_end": "2", "alignment_type": "Seed"}, {"rfamseq_acc": "E", "seq_start": "1", "seq_end": "2", "alignment_type": "Seed"}], "total": 4, "page": 2, "page_size": 3}).encode())}, lambda: rfam.sequences("RF01725"), "page size changed"),
    ("sequences: missing coordinate", {"page=1&": (200, J, json.dumps({"sequences": [{"rfamseq_acc": "A", "seq_end": "2", "alignment_type": "Seed"}], "total": 1, "page": 1, "page_size": 200}).encode())}, lambda: rfam.sequences("RF01725"), "seq_start"),
    ("seed with no sequences", {"/alignment/stockholm": (200, "text/plain", b"# STOCKHOLM 1.0\n#=GF AC   RF00162\n#=GF GA   44.4\n//\n")}, lambda: rfam.download_seed("RF00162", "cache/seed-a.sto"), "no sequences"),
    ("seed whose second record is the family", {"/alignment/stockholm": (200, "text/plain", b"# STOCKHOLM 1.0\n#=GF AC   RF00001\nx ACGU\n//\n# STOCKHOLM 1.0\n#=GF AC   RF00162\ny ACGU\n//\n")}, lambda: rfam.download_seed("RF00162", "cache/seed-b.sto"), "exactly one"),
    ("sequences: empty where the record has seeds", {"page=1&": (200, J, json.dumps({"sequences": [], "total": 0, "page": 1, "page_size": 200}).encode())}, lambda: rfam.sequences("RF01725"), "seed rows, but the family record"),
    ("regions: zero rows where the record has members", {"/regions": (200, "text/plain", b"# Rfam regions for family SAM (RF00162)\n# file built using Rfam version 15.1 (released 2026-01-16)\n# found 0 regions\n# columns: sequence accession, bits score, region start, region end, sequence description, species, NCBI tax ID\n")}, lambda: rfam.regions("RF00162"), "no regions, but the family record"),
    ("structures 404 for a known family", {"/structures": (404, J, b'{"detail":"Family \'RF00162\' not found"}')}, lambda: rfam.structures("RF00162"), "HTTP 404"),
    ("stale seed (GA 43.7, one sequence)", {"/alignment/stockholm": (200, "text/plain", b"# STOCKHOLM 1.0\n#=GF AC   RF00162\n#=GF GA   43.7\nx ACGU\n//\n")}, lambda: rfam.download_seed("RF00162", "cache/seed-c.sto"), "the family record reports"),
    ("bulk file with the wrong hash", {"Rfam.pdb.gz": (200, "application/x-gzip", b"\x1f\x8b junk")}, lambda: rfam.bulk_pdb("15.1", "0" * 64, "cache/bad.pdb.gz"), "sha256"),
]
for name, routes, fn, why in cases:
    stub(routes)
    raises(rfam.RfamError, fn, name, why)
rfam._fetch = real

# a rejected download aimed at the SAME path as a good file leaves that file alone
with open(cm_path + ".json") as g:
    meta = json.load(g)
meta["release"] = "0.0"                      # forces a refetch past the cache
with open(cm_path + ".json", "w") as g:
    json.dump(meta, g)
stub({"/cm?": (200, "text/plain", b"INFERNAL1/a [1.1.4]\nNAME SAM\nACC      RF00162\n//\n")})
raises(rfam.RfamError, lambda: rfam.download_cm("RF00162", cm_path), "CM without a model body", "model body")
ok(open(cm_path, "rb").read() == good, "a rejected download to the same path leaves the existing good CM untouched")
rfam._fetch = real

# a hash-pinned but malformed bulk file is refused without touching the good archive at that path
import gzip, hashlib
bad_gz = gzip.compress(b"RF00162\tnot-a-pdb\tA\tx\ty\t1.0\t1e-3\t1\t2\t00\n")
good_bulk = open("cache/Rfam-15.1.pdb.gz", "rb").read()
stub({"Rfam.pdb.gz": (200, "application/x-gzip", bad_gz)})
raises(rfam.RfamError, lambda: rfam.bulk_pdb("15.1", hashlib.sha256(bad_gz).hexdigest(), "cache/Rfam-15.1.pdb.gz"), "a hash-matched but malformed bulk file is refused", "line 1")
ok(open("cache/Rfam-15.1.pdb.gz", "rb").read() == good_bulk, "the refused bulk download leaves the good archive untouched")
rfam._fetch = real
stub({"/regions": (413, "text/html", b"<html>too big</html>")})
raises(rfam.TooMany, lambda: rfam.regions("RF00162"), "a 413 with an HTML body is still TooMany")
rfam._fetch = real

# ---- a transient 503 is retried, then the good reply is used --------------------------
calls = []
def flaky(url, accept):
    if "/clan/CL00012" in url and not calls:
        calls.append(url)
        return 503, "text/html", b"<html>busy</html>"
    return real(url, accept)
rfam._fetch = flaky
ok(rfam.clan("CL00012")["acc"] == "CL00012" and len(calls) == 1, "a transient 503 is retried and the next reply used")
rfam._fetch = real
ok(not any(os.path.exists(p) for p in ("cache/other.cm", "cache/trunc.cm", "cache/bad.pdb.gz", "cache/seed-a.sto", "cache/seed-b.sto", "cache/seed-c.sto")), "refused downloads leave no file behind")
ok(open(cm_path, "rb").read() == good, "the good cached CM is still untouched")
ok(all(not n.startswith(".rfam-") for n in os.listdir("cache")), "no temporary files left in the cache")
print("all checks passed")
PYEOF
python3 checks.py
```

Each check in the helper was removed in turn (32 mutations, run 2026-12-14), and the block failed
for every one.

## Sources

- Rfam website and REST API — https://rfam.org (help pages: https://docs.rfam.org)
- Rfam FTP releases — https://ftp.ebi.ac.uk/pub/databases/Rfam/
- Ontiveros-Palacios N, et al. Rfam 15: RNA families database in 2025. *Nucleic Acids Res*
  2025. PMID 39526405
- Kalvari I, et al. Rfam 14: expanded coverage of metagenomic, viral and microRNA families.
  *Nucleic Acids Res* 2021. PMID 33211869
- Nawrocki EP, Eddy SR. Infernal 1.1: 100-fold faster RNA homology searches. *Bioinformatics*
  2013. PMID 24008419
