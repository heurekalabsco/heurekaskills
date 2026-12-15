---
name: cath
description: Look up CATH protein structural domains (CC BY 4.0, no key) from the sha256-pinned v4.4.0 release — domain boundaries on PDB chains in author numbering with insertion codes, the Class.Architecture.Topology.Homologous-superfamily code and names, superfamily members, and FunFams from the CATH API — with domain ids read from CATH's own files, never derived
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, protein-structure, protein-domains]
covers: [cath, cathdb, structural domain, protein domain, domain boundaries, domain chopping, domain classification, structure classification, class, architecture, topology, fold, homologous superfamily, superfamily, funfam, functional family, s35 cluster, pdb chain, author numbering, insertion code, discontinuous domain, multidomain protein, immunoglobulin, protein evolution, protein structure, gene3d]
papers: [PMID:39565206, PMID:43016063]
access: [open]
datasets: [https://download.cathdb.info/cath/releases/all-releases/v4_4_0/cath-classification-data/cath-names-v4_4_0.txt, https://download.cathdb.info/cath/releases/all-releases/v4_4_0/cath-classification-data/cath-domain-list-v4_4_0.txt, https://download.cathdb.info/cath/releases/all-releases/v4_4_0/cath-classification-data/cath-domain-boundaries-v4_4_0.txt, https://download.cathdb.info/cath/releases/all-releases/v4_4_0/cath-classification-data/cath-domain-boundaries-seqreschopping-v4_4_0.txt, https://download.cathdb.info/cath/releases/all-releases/v4_4_0/cath-classification-data/cath-unclassified-list-v4_4_0.txt, https://www.cathdb.info/version/v4_4_0/api/rest/domain_summary/1igtB01, https://www.cathdb.info/version/v4_4_0/api/rest/superfamily/1.10.8.10, https://www.cathdb.info/version/v4_4_0/api/rest/superfamily/1.10.8.10/funfam, https://www.cathdb.info/version/v4_4_0/api/rest/superfamily/1.10.8.10/funfam/1]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: CATH v4.4.0 classification files (dated 2024-12-16, served 2025-01-13, sha256-pinned) from download.cathdb.info and the CATH REST API v4_4_0 / Python 3.14.6 standard library / macOS 27.2
  executed: 6
  unverified: 0
---

# CATH — protein structural domains and their classification

CATH splits experimentally determined protein structures into domains and classifies each domain
in a four-level hierarchy: **C**lass, **A**rchitecture, **T**opology and **H**omologous
superfamily. This skill reads five files of release **v4.4.0**, pinned by size and sha256, and
the CATH REST API for the same release. It answers three questions: which domains CATH assigns
to a PDB chain and exactly where they start and end, which superfamily each belongs to, and which
functional families (FunFams) a superfamily holds. The data is **CC BY 4.0**, commercial use
included. No account or key.

What CATH adds next to the registry's neighbours:

- **`interpro`** carries sequence-based families. One of its member databases, CATH-Gene3D,
  predicts CATH superfamilies on sequences. This skill gives CATH's own structure-based domains
  on PDB chains, with their boundaries.
- **`rcsb-pdb`** gives the structures. CATH boundaries use the PDB's **author** chain ids and
  residue numbers, which `rcsb-pdb` explains next to the archive's label numbering.
- **`alphafold`** gives predicted structures. Domains on AlphaFold models come from TED (The
  Encyclopedia of Domains), a related Orengo-lab resource, not from these files.
- **`uniprot`** is where a CATH domain's protein is described. CATH files carry no UniProt
  positions; mapping author residues to UniProt goes through SIFTS (see *Joining to other
  skills*).

## Terms of use

CATH's data page, checked 2026-12-15: "CATH: Protein Structure Classification Database by I.
Sillitoe, N. Dawson, T. Lewis, D. Lee, J. Lees, C. Orengo is licensed under a Creative Commons
Attribution 4.0 International License." Reuse needs credit (cite Waman et al. 2025, *Nucleic
Acids Research*, PMID 39565206, and name release v4.4.0), a link to the licence, and a note of
any changes you made.

## The data model

**The hierarchy.** A superfamily code such as `2.60.40.10` reads class 2 (Mainly Beta),
architecture 2.60 (Sandwich), topology 2.60.40 (Immunoglobulin-like), homologous superfamily
2.60.40.10 (Immunoglobulins). Classes 1 to 4 are mainly alpha, mainly beta, alpha beta and few
secondary structures; class 6 is "Special" (non-globular). Below H, the domain list also clusters
domains at 35, 60, 95 and 100% sequence identity. In v4.4.0, 3,009 of the 6,631 superfamilies
have no name; the helper returns `''` for those.

**Domain ids** are seven characters: PDB id, author chain id, then a two-digit domain number,
for example `1igtB03`. `00` usually means the whole chain is one domain, **but not always**:
`3u7yG` is a single domain named `3u7yG01`, because it is two segments. So the helper never
builds a domain id from a rule. It reads the ids from CATH's seqres chopping file, which names
them.

**Boundaries are in PDB author numbering, with insertion codes.** A domain is one or more
segments, and a domain can be discontinuous: `1cnsA01` is author residues 1–87 plus 146–243,
with `1cnsA02` in between. Stretches between domains that belong to neither are listed as
fragments (`1igtB` 237–249, 13 residues).

**A numeric range is not a residue count.** `1igtB01` is author 1–114, but it holds **119**
residues, because the antibody numbering inserts 52A, 82A to 82C and 100H to 100K. To list a
domain's residues, use CATH's own residue list (`domain_residues`), never `range(start, end)`.

**Seqres numbering** is CATH's own residue index along the chain, given beside the author
numbering. It is not the author numbering, and this skill does not equate it with mmCIF
`label_seq_id`.

**Chains.** CATH chain names hold **one character**, case-sensitive (`a` and `A` are different
chains). A structure whose author chain ids are longer, as in large ribosomes, cannot appear in
these files. A chain character `0` means the PDB entry had no chain id.

**Classified, unclassified, unlisted.** Of the 740,292 domains chopped in v4.4.0, 601,328 are
classified, 138,912 are in the unclassified list (still being processed; the list holds 139,030
ids in all), and 52 are in neither list. The unclassified list gives every entry the code `6.1.1.1`. That is a placeholder, not a
superfamily: class 6 exists ("Special"), but node 6.1 does not. The helper reports these as
`status: unclassified` with `cath: None`.

**Resolution.** The domain list writes 999.000 for NMR structures and 1000.000 for obsolete PDB
entries. The helper turns both into `resolution: None` with a note.

**FunFams** are functional families inside a superfamily. Their ids have the form
`1.10.8.10/FF/000001`. The v4.4.0 API serves FunFams whose seed alignments record **CATH v4.3**
(`#=GF DR CATH: v4.3`), so they were built on the previous release. `funfam_built_on` reports
that for any FunFam. The FunFam list endpoint answers an unknown superfamily with success and an
empty list, so the helper confirms the superfamily first.

**Pinning.** CATH publishes no checksums. The sizes and sha256 values below were measured on
2026-12-15. Numbered releases do not change once published; CATH also publishes rolling daily
snapshots, which this skill does not use.

| Trap | What the helper does |
|---|---|
| Domain `00` is not always the whole-chain domain (`3u7yG01`) | reads ids from the seqres chopping file, pairs them with author segments in order, and refuses a chain where domain or segment counts disagree (all 493,969 v4.4.0 chains agree) |
| Author ranges skip and insert residues | `domain_residues` returns CATH's own list, with insertion codes |
| `6.1.1.1` in the unclassified list | `status: unclassified`, `cath: None` |
| The unclassified list's columns run together past 99,999 (`1100000`) | reads only the id and the code |
| The FunFam list is empty, not an error, for an unknown superfamily | confirms the superfamily first; `NotFound` only for CATH's exact not-found reply naming that id |
| One names row has `???????` as its representative | representative `None` |

## Set up the helper

Standard library only. `fetch` downloads a pinned file into `cath_v4_4_0/`:

1. It reads at most the pinned size, and refuses a body shorter than its `Content-Length`.
2. It checks the bytes against the pinned sha256 before writing anything.
3. It writes them to a temporary file, then moves that into place beside a `.meta.json`
   sidecar recording the URL, release, size, sha256 and `Last-Modified`.
4. A cached file that no longer matches its pin is downloaded again; it is never deleted before
   a verified replacement exists.

`fetch` returns the verified bytes, and the parsers read those same bytes. Each parser checks the
file's `CATH VERSION: v4.4.0` header (the seqres chopping file has none; its pin is what ties it
to the release), a minimum row count, and the shape of every row. API replies must be JSON with
`success: true`; duplicate keys and `NaN` are refused.

```bash
cat > cath_helper.py <<'PYEOF'
"""CATH v4.4.0 helper: pinned classification files plus the CATH REST API.

Standard library only. Data: CATH, CC BY 4.0 (Sillitoe et al.). See the skill page.
"""
import hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.request

RELEASE = "v4_4_0"
FILES = f"https://download.cathdb.info/cath/releases/all-releases/{RELEASE}/cath-classification-data/"
API = f"https://www.cathdb.info/version/{RELEASE}/api/rest/"
UA = "heurekaskills-cath/1.0"

# name: (bytes, sha256) measured on 2026-12-15; CATH publishes no checksums.
PINS = {
    "cath-names-v4_4_0.txt": (402564, "9a7b68548a4b755ceda673cfcaba3f19733e1d571f6fafca34e54f62675cdd3a"),
    "cath-domain-list-v4_4_0.txt": (44606235, "2f87544bb8844ff37ad1d9348dfe0a23a7c9e4837e0d207733935148e088cc81"),
    "cath-domain-boundaries-v4_4_0.txt": (30638723, "0505e9dca6bd364fe7be9e8ed37df345a9e36e3eebf7a31c44dda155d1ca34da"),
    "cath-domain-boundaries-seqreschopping-v4_4_0.txt": (11777229, "4201cfe0252a5d6db144f781e30b90a6c0ba7ad6ec860b64b80ec8b41ef80851"),
    "cath-unclassified-list-v4_4_0.txt": (10307584, "ebf77aa25c76c3ae2bed3114437ea73f8cae53de62b374547947ebc8022df2f3"),
}
MIN_ROWS = {"cath-names-v4_4_0.txt": 6000, "cath-domain-list-v4_4_0.txt": 600000,
            "cath-domain-boundaries-v4_4_0.txt": 450000,
            "cath-domain-boundaries-seqreschopping-v4_4_0.txt": 700000,
            "cath-unclassified-list-v4_4_0.txt": 130000}


class CathError(Exception):
    """Anything that went wrong; never means 'no data'."""


class NotFound(CathError):
    """The release has no record for this id."""


def _get(url, limit):
    """GET with retries; return (status, content_type, headers, body). Body never exceeds limit."""
    last = None
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
            try:
                resp = urllib.request.urlopen(req, timeout=120)
            except urllib.error.HTTPError as e:
                resp = e
            with resp:
                status = resp.status
                ctype = (resp.headers.get("Content-Type") or "").split(";")[0].strip()
                declared = resp.headers.get("Content-Length")
                chunks, total = [], 0
                while True:
                    c = resp.read(1 << 20)
                    if not c:
                        break
                    total += len(c)
                    if total > limit:
                        raise CathError(f"{url}: reply larger than {limit} bytes")
                    chunks.append(c)
                body = b"".join(chunks)
                if declared is not None and int(declared) != len(body):
                    raise http.client.IncompleteRead(body, int(declared) - len(body))
                if status >= 500:
                    raise CathError(f"{url}: HTTP {status}")
                return status, ctype, resp.headers, body
        except (http.client.HTTPException, OSError, CathError) as e:
            last = e
            time.sleep(2 * (attempt + 1))
    raise CathError(f"{url}: failed after 3 attempts: {last}")


def _verified_bytes(path, name):
    size, sha = PINS[name]
    with open(path, "rb") as fh:
        data = fh.read(size + 1)
    if len(data) != size or hashlib.sha256(data).hexdigest() != sha:
        return None
    return data


def fetch(name, cache_dir="cath_v4_4_0"):
    """Return the verified bytes of a pinned release file, downloading it if needed.

    The file and a sidecar (size, sha256, url, release, Last-Modified) are written only after
    the bytes match the pin. A cached file that fails the pin is replaced; it is never deleted
    before a verified replacement exists.
    """
    if name not in PINS:
        raise CathError(f"{name} is not a pinned {RELEASE} file")
    size, sha = PINS[name]
    os.makedirs(cache_dir, exist_ok=True)
    path = os.path.join(cache_dir, name)
    meta = path + ".meta.json"
    url = FILES + name
    data = _verified_bytes(path, name) if os.path.exists(path) else None
    last_modified = None
    if data is None:
        status, _, headers, data = _get(url, size)
        if status != 200:
            raise CathError(f"{url}: HTTP {status}")
        if len(data) != size or hashlib.sha256(data).hexdigest() != sha:
            raise CathError(f"{url}: {len(data)} bytes, sha256 {hashlib.sha256(data).hexdigest()} "
                            f"does not match the {RELEASE} pin; the file changed upstream or arrived damaged")
        fd, tmp = tempfile.mkstemp(dir=cache_dir, prefix=".part-")
        with os.fdopen(fd, "wb") as out:
            out.write(data)
            out.flush()
            os.fsync(out.fileno())
        os.replace(tmp, path)
        last_modified = headers.get("Last-Modified")
    side = {"name": name, "url": url, "release": RELEASE, "size": size, "sha256": sha}
    try:
        with open(meta) as fh:
            old = json.load(fh)
    except (OSError, ValueError):
        old = None
    if not isinstance(old, dict) or any(old.get(k) != v for k, v in side.items()) or last_modified:
        side["last_modified"] = last_modified or (old.get("last_modified") if isinstance(old, dict) else None)
        fd, tmp = tempfile.mkstemp(dir=cache_dir, prefix=".part-")
        with os.fdopen(fd, "w") as out:
            json.dump(side, out, indent=1)
        os.replace(tmp, meta)
    return data


def _lines(data, name):
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError as e:
        raise CathError(f"{name}: not UTF-8: {e}") from None
    # The seqres chopping file has no header; its sha256 pin is what ties it to the release.
    if name != "cath-domain-boundaries-seqreschopping-v4_4_0.txt" and \
            f"# CATH VERSION: {RELEASE.replace('_', '.')}" not in text[:2000]:
        raise CathError(f"{name}: header does not name CATH {RELEASE}")
    rows = [ln for ln in text.splitlines() if ln and not ln.startswith("#")]
    if len(rows) < MIN_ROWS[name]:
        raise CathError(f"{name}: only {len(rows)} rows")
    return rows


NODE = re.compile(r"^[1-9]\d*(\.\d+){0,3}$")
DOMAIN = re.compile(r"^[0-9][a-z0-9]{3}[A-Za-z0-9]\d{2}$")
CHAIN = re.compile(r"^[0-9][a-z0-9]{3}[A-Za-z0-9]$")
RESNUM = re.compile(r"^-?\d+$")


def parse_names(data):
    """CATH node number -> (representative domain or None, name); name is '' where CATH gives none.

    One v4.4.0 node (1.20.1690.30) has '???????' as its representative; that becomes None.
    """
    out = {}
    for ln in _lines(data, "cath-names-v4_4_0.txt"):
        m = re.match(r"^(\S+)\s+(\S+)\s+:(.*)$", ln)
        if not m or not NODE.match(m.group(1)) or not (DOMAIN.match(m.group(2)) or m.group(2) == "???????"):
            raise CathError(f"names: malformed row {ln!r}")
        if m.group(1) in out:
            raise CathError(f"names: node {m.group(1)} listed twice")
        out[m.group(1)] = (None if m.group(2) == "???????" else m.group(2), m.group(3).strip())
    return out


def parse_domain_list(data):
    """Domain id -> classification. 'cath' is the C.A.T.H superfamily code."""
    out = {}
    for ln in _lines(data, "cath-domain-list-v4_4_0.txt"):
        t = ln.split()
        if len(t) != 12 or not DOMAIN.match(t[0]) or not all(x.isdigit() for x in t[1:11]):
            raise CathError(f"domain list: malformed row {ln!r}")
        if t[0] in out:
            raise CathError(f"domain list: {t[0]} listed twice")
        res = float(t[11])
        out[t[0]] = {"cath": ".".join(t[1:5]), "s35": int(t[5]), "s60": int(t[6]), "s95": int(t[7]),
                     "s100": int(t[8]), "s100_count": int(t[9]), "length": int(t[10]),
                     "resolution": None if res in (999.0, 1000.0) else res,
                     "resolution_note": {999.0: "NMR", 1000.0: "obsolete PDB entry"}.get(res)}
    return out


def _segment(tok, chain_char, ln):
    c1, s, i1, c2, e, i2 = tok
    if c1 != chain_char or c2 != chain_char or not RESNUM.match(s) or not RESNUM.match(e):
        raise CathError(f"boundaries: malformed segment {tok} in {ln!r}")
    for ic in (i1, i2):
        if not (ic == "-" or re.match(r"^[A-Za-z]$", ic)):
            raise CathError(f"boundaries: bad insertion code {ic!r} in {ln!r}")
    return {"start": int(s), "start_icode": None if i1 == "-" else i1,
            "end": int(e), "end_icode": None if i2 == "-" else i2}


def parse_boundaries(data):
    """Chain name (5 chars) -> {'domains': [[segment, ...], ...], 'fragments': [segment, ...]}.

    Segments are in PDB author numbering with insertion codes, exactly as CATH gives them.
    """
    out = {}
    for ln in _lines(data, "cath-domain-boundaries-v4_4_0.txt"):
        t = ln.split()
        if len(t) < 3 or not CHAIN.match(t[0]) or not re.match(r"^D\d\d$", t[1]) or not re.match(r"^F\d\d$", t[2]):
            raise CathError(f"boundaries: malformed row {ln!r}")
        name, nd, nf, i = t[0], int(t[1][1:]), int(t[2][1:]), 3
        cc = name[4]
        domains, frags = [], []
        try:
            for _ in range(nd):
                ns = int(t[i]); i += 1
                if ns < 1:
                    raise CathError(f"boundaries: domain with {ns} segments in {ln!r}")
                domains.append([_segment(t[i + 6 * k:i + 6 * k + 6], cc, ln) for k in range(ns)])
                i += 6 * ns
            for _ in range(nf):
                seg = _segment(t[i:i + 6], cc, ln)
                if not re.match(r"^\(\d+\)$", t[i + 6]):
                    raise CathError(f"boundaries: bad fragment length in {ln!r}")
                seg["residues"] = int(t[i + 6][1:-1])
                frags.append(seg); i += 7
        except (IndexError, ValueError) as e:
            raise CathError(f"boundaries: malformed row {ln!r}: {e}") from None
        if i != len(t) or nd < 1:
            raise CathError(f"boundaries: row does not match its D/F counts: {ln!r}")
        if name in out:
            raise CathError(f"boundaries: chain {name} listed twice")
        out[name] = {"domains": domains, "fragments": frags}
    return out


def parse_seqres_chopping(data):
    """Chain name -> sorted [(domain id, [(start, end), ...]), ...] in CATH seqres numbering."""
    out = {}
    for ln in _lines(data, "cath-domain-boundaries-seqreschopping-v4_4_0.txt"):
        t = ln.split("\t")
        if len(t) != 2 or not DOMAIN.match(t[0]) or not re.match(r"^\d+-\d+(,\d+-\d+)*$", t[1]):
            raise CathError(f"seqres chopping: malformed row {ln!r}")
        ranges = [tuple(int(x) for x in r.split("-")) for r in t[1].split(",")]
        out.setdefault(t[0][:5], []).append((t[0], ranges))
    for ch, ids in out.items():
        ids.sort()
        if len({d for d, _ in ids}) != len(ids):
            raise CathError(f"seqres chopping: a domain of {ch} is listed twice")
    return out


def parse_unclassified(data):
    """Ids CATH lists as unclassified (still being processed); their 6.1.1.1 code is a placeholder.

    Only the id and the placeholder code are read: in this file the fixed-width S100 columns run
    together once a count passes 99999 (e.g. '1100000'), so later columns cannot be split on spaces.
    """
    out = set()
    for ln in _lines(data, "cath-unclassified-list-v4_4_0.txt"):
        t = ln.split()
        if len(t) < 11 or not DOMAIN.match(t[0]) or t[1:5] != ["6", "1", "1", "1"]:
            raise CathError(f"unclassified list: unexpected row {ln!r}")
        out.add(t[0])
    return out


def pair(name, chains, seqres):
    """(boundaries record, [(domain id, author segments, seqres ranges), ...]) for one chain.

    Domain ids come from the seqres chopping file, which names them; the author-numbered
    segments come from the boundaries file, in the same order. They are paired only when the
    domain count and every domain's segment count agree (true for all 493,969 v4.4.0 chains).
    """
    if name not in chains:
        raise NotFound(f"{name} is not in the CATH {RELEASE} boundaries file")
    rec, ids = chains[name], seqres.get(name, [])
    if len(ids) != len(rec["domains"]) or any(len(r) != len(s) for (_, r), s in zip(ids, rec["domains"])):
        raise CathError(f"{name}: boundaries and seqres chopping files disagree; cannot pair domains")
    return rec, [(did, segs, sr) for (did, sr), segs in zip(ids, rec["domains"])]


class Cath:
    """The five pinned v4.4.0 files, each verified against its pin, then parsed once."""

    def __init__(self, cache_dir="cath_v4_4_0"):
        self.names = parse_names(fetch("cath-names-v4_4_0.txt", cache_dir))
        self.domains = parse_domain_list(fetch("cath-domain-list-v4_4_0.txt", cache_dir))
        self.chains = parse_boundaries(fetch("cath-domain-boundaries-v4_4_0.txt", cache_dir))
        self.seqres = parse_seqres_chopping(fetch("cath-domain-boundaries-seqreschopping-v4_4_0.txt", cache_dir))
        self.unclassified = parse_unclassified(fetch("cath-unclassified-list-v4_4_0.txt", cache_dir))

    def lineage(self, code):
        """(node, name) for the C, A, T and H levels of a superfamily code such as '2.60.40.10'."""
        parts = code.split(".")
        if len(parts) != 4 or not NODE.match(code):
            raise CathError(f"{code!r} is not a C.A.T.H code")
        out = []
        for k in range(1, 5):
            node = ".".join(parts[:k])
            if node not in self.names:
                raise CathError(f"node {node} missing from the names file")
            out.append((node, self.names[node][1]))
        return out

    def chain(self, pdb_id, chain_id):
        """Domains CATH v4.4.0 assigns to one PDB chain (author chain id, case-sensitive)."""
        if not re.match(r"^[0-9][A-Za-z0-9]{3}$", pdb_id):
            raise CathError(f"{pdb_id!r} is not a 4-character PDB id")
        if not re.match(r"^[A-Za-z0-9]$", chain_id):
            raise CathError(f"chain {chain_id!r}: CATH chain names hold one character, so a "
                            "multi-character author chain cannot be in these files")
        name = pdb_id.lower() + chain_id
        rec, paired = pair(name, self.chains, self.seqres)
        out = []
        for did, segs, sranges in paired:
            d = {"domain_id": did, "segments": segs, "seqres_ranges": sranges}
            if did in self.domains:
                d.update(self.domains[did], status="classified",
                         superfamily_name=self.names.get(self.domains[did]["cath"], (None, None))[1])
            elif did in self.unclassified:
                d.update(status="unclassified", cath=None)
            else:  # chopped, but in neither list; v4.4.0 has a handful of these
                d.update(status="unlisted", cath=None)
            out.append(d)
        return {"chain": name, "domains": out, "fragments": rec["fragments"]}

    def members(self, code):
        """Classified domain ids in one superfamily, sorted."""
        if not NODE.match(code) or code.count(".") != 3:
            raise CathError(f"{code!r} is not a C.A.T.H code")
        if code not in self.names:
            raise NotFound(f"{code} is not a CATH {RELEASE} superfamily")
        return sorted(d for d, v in self.domains.items() if v["cath"] == code)


def _no_constant(c):
    raise ValueError(f"{c} is not valid JSON")


def _no_duplicates(pairs):
    keys = [k for k, _ in pairs]
    if len(keys) != len(set(keys)):
        raise ValueError(f"duplicate key in {keys}")
    return dict(pairs)


def api(path, want_id):
    """GET a CATH REST record; NotFound only for CATH's exact 'No object found' reply for want_id."""
    status, ctype, _, body = _get(API + path, 50_000_000)
    if ctype != "application/json":
        raise CathError(f"{path}: HTTP {status}, content type {ctype!r}")
    try:
        obj = json.loads(body, parse_constant=_no_constant, object_pairs_hook=_no_duplicates)
    except ValueError as e:
        raise CathError(f"{path}: not JSON: {e}") from None
    if not isinstance(obj, dict) or "success" not in obj:
        raise CathError(f"{path}: unexpected reply shape")
    if status == 400 and obj["success"] is False:
        msgs = obj.get("messages")
        if (isinstance(msgs, list) and len(msgs) == 1 and isinstance(msgs[0], str)
                and msgs[0].startswith(f"No object found for id '{want_id}' ")):
            raise NotFound(f"CATH {RELEASE} has no record {want_id}")
    if status != 200 or obj["success"] is not True or "data" not in obj:
        raise CathError(f"{path}: HTTP {status}: {str(obj)[:300]}")
    return obj["data"]


PDBRES = re.compile(r"^(-?\d+)([A-Za-z]?)$")


def domain_residues(domain_id):
    """CATH's own residue list for a domain: (author number, insertion code or None, seqres, aa)."""
    if not DOMAIN.match(domain_id):
        raise CathError(f"{domain_id!r} is not a CATH domain id")
    d = api(f"domain_summary/{domain_id}", domain_id)
    if not isinstance(d, dict) or d.get("domain_id") != domain_id:
        raise CathError(f"domain_summary returned {d.get('domain_id') if isinstance(d, dict) else d!r}, not {domain_id}")
    res = d.get("residues")
    if not isinstance(res, list) or not res or len(res) != d.get("atom_length"):
        raise CathError(f"{domain_id}: residue list does not match atom_length")
    out = []
    for r in res:
        m = PDBRES.match(str(r.get("pdbres", "")))
        if not m or not isinstance(r.get("seqres"), int) or not isinstance(r.get("aa"), str):
            raise CathError(f"{domain_id}: malformed residue {r!r}")
        out.append((int(m.group(1)), m.group(2) or None, r["seqres"], r["aa"]))
    if len({(n, i) for n, i, _, _ in out}) != len(out) or any(b[2] <= a[2] for a, b in zip(out, out[1:])):
        raise CathError(f"{domain_id}: residues repeat or are out of order")
    return {"domain_id": domain_id, "superfamily_id": d.get("superfamily_id"),
            "cath_id": d.get("cath_id"), "funfam_number": d.get("funfam_number"), "residues": out}


def funfams(superfamily_id):
    """FunFams of a superfamily. The id form is '<superfamily>/FF/<6-digit number>'.

    The FunFam endpoint answers an unknown superfamily with success and an empty list, so the
    superfamily is confirmed first; only then does [] mean 'no FunFams'.
    """
    if not NODE.match(superfamily_id) or superfamily_id.count(".") != 3:
        raise CathError(f"{superfamily_id!r} is not a C.A.T.H code")
    sf = api(f"superfamily/{superfamily_id}", superfamily_id)
    if not isinstance(sf, dict) or sf.get("cath_id") != superfamily_id:
        raise CathError(f"superfamily/{superfamily_id} returned a different record")
    rows = api(f"superfamily/{superfamily_id}/funfam", superfamily_id)
    if not isinstance(rows, list):
        raise CathError(f"{superfamily_id}: FunFam list malformed")
    out, seen = [], set()
    for r in rows:
        n = r.get("funfam_number") if isinstance(r, dict) else None
        if n is None or r.get("superfamily_id") != superfamily_id or not (isinstance(n, str) and n.isdigit()) \
                or not str(r.get("num_members_in_funfam", "")).isdigit():
            raise CathError(f"{superfamily_id}: malformed FunFam row {r!r}")
        if n in seen:
            raise CathError(f"{superfamily_id}: FunFam {n} listed twice")
        seen.add(n)
        out.append({"funfam_id": f"{superfamily_id}/FF/{int(n):06d}", "number": int(n), "name": r.get("name"),
                    "members": int(r["num_members_in_funfam"]), "rep_id": r.get("rep_id")})
    return out


def funfam_built_on(superfamily_id, number):
    """The FunFam's own accession and the CATH version its seed alignment records."""
    d = api(f"superfamily/{superfamily_id}/funfam/{number}", superfamily_id)
    aln = d.get("seed_alignment") if isinstance(d, dict) else None
    if not isinstance(aln, str) or not aln.startswith("# STOCKHOLM 1.0"):
        raise CathError(f"{superfamily_id} FunFam {number}: no Stockholm seed alignment")
    ac = re.search(r"^#=GF AC (\S+)$", aln, re.M)
    ver = re.search(r"^#=GF DR CATH: (\S+)$", aln, re.M)
    want = f"{superfamily_id}/FF/{int(number):06d}"
    if not ac or ac.group(1) != want:
        raise CathError(f"FunFam accession {ac.group(1) if ac else None!r} is not {want}")
    return {"funfam_id": want, "built_on_cath": ver.group(1) if ver else None}
PYEOF
```

## Get the files

The five files total about 98 MB. On 2026-12-15 the server delivered about 230 KB/s, so the
first run took about 7 minutes; later runs verify and read the cache in about 9 seconds.

```python
import json, os
import cath_helper as c

cath = c.Cath()
for name in c.PINS:
    meta = json.load(open(os.path.join("cath_v4_4_0", name + ".meta.json")))
    print(f"{name:50} {meta['size']:>9} bytes  sha256 {meta['sha256'][:16]}")
print(f"{len(cath.names)} named nodes, {len(cath.domains)} classified domains, "
      f"{len(cath.unclassified)} unclassified, {len(cath.chains)} chopped chains")
```

Output, 2026-12-15:

```text
cath-names-v4_4_0.txt                                 402564 bytes  sha256 9a7b68548a4b755c
cath-domain-list-v4_4_0.txt                         44606235 bytes  sha256 2f87544bb8844ff3
cath-domain-boundaries-v4_4_0.txt                   30638723 bytes  sha256 0505e9dca6bd364f
cath-domain-boundaries-seqreschopping-v4_4_0.txt    11777229 bytes  sha256 4201cfe0252a5d6d
cath-unclassified-list-v4_4_0.txt                   10307584 bytes  sha256 ebf77aa25c76c3ae
8151 named nodes, 601328 classified domains, 139030 unclassified, 493969 chopped chains
```

## Domains on a PDB chain

Pass the PDB id and the **author** chain id. Each domain comes back with its id, status, C.A.T.H
code, superfamily name and author-numbered segments, plus any fragments the chain has outside
its domains.

```python
import cath_helper as c

cath = c.Cath()

def span(s):
    return f"{s['start']}{s['start_icode'] or ''}-{s['end']}{s['end_icode'] or ''}"

for pdb_id, chain_id in [("1cns", "A"), ("1igt", "B"), ("1a7l", "A"), ("3u7y", "G"), ("1b7t", "A")]:
    r = cath.chain(pdb_id, chain_id)
    for d in r["domains"]:
        name = d.get("superfamily_name") or ("(no name)" if d["cath"] else "")
        print(f"{d['domain_id']}  {d['status']:12} {d['cath'] or '-':12} {name[:28]:28} "
              f"author {', '.join(span(s) for s in d['segments'])}")
    if r["fragments"]:
        print(f"{r['chain']}   fragments outside domains: {', '.join(span(s) for s in r['fragments'])}")

print(cath.lineage("2.60.40.10"))
for bad in [("9zzz", "A"), ("4v6x", "Ad")]:
    try:
        cath.chain(*bad)
    except c.CathError as e:
        print(type(e).__name__, e)
```

Output, 2026-12-15:

```text
1cnsA01  classified   1.10.530.10  (no name)                    author 1-87, 146-243
1cnsA02  classified   3.30.20.10   Endochitinase, domain 2      author 88-145
1igtB01  classified   2.60.40.10   Immunoglobulins              author 1-114
1igtB02  classified   2.60.40.10   Immunoglobulins              author 115-236
1igtB03  classified   2.60.40.10   Immunoglobulins              author 250-360
1igtB04  classified   2.60.40.10   Immunoglobulins              author 361-474
1igtB   fragments outside domains: 237-249
1a7lA01  classified   3.40.190.10  Periplasmic binding protein- author 5-111, 260-331
1a7lA02  classified   3.40.190.10  Periplasmic binding protein- author 112-259, 333-383I
1a7lA   fragments outside domains: 4-4, 332-332
3u7yG01  classified   2.170.40.20  Human immunodeficiency virus author 44-124, 198-492
1b7tA01  unclassified -                                         author 5-16, 79-212, 663-695
1b7tA02  classified   2.30.30.360  Myosin S1 fragment, N-termin author 27-78
1b7tA03  unclassified -                                         author 213-461, 601-624
1b7tA04  classified   1.20.58.530  (no name)                    author 462-600, 643-662
1b7tA05  unclassified -                                         author 704-774
1b7tA   fragments outside domains: 775-835
[('2', 'Mainly Beta'), ('2.60', 'Sandwich'), ('2.60.40', 'Immunoglobulin-like'), ('2.60.40.10', 'Immunoglobulins')]
NotFound 9zzzA is not in the CATH v4_4_0 boundaries file
CathError chain 'Ad': CATH chain names hold one character, so a multi-character author chain cannot be in these files
```

`1a7lA02` ends at author residue 383I: an insertion code on a domain boundary. `1b7tA` has two
classified domains between three unclassified ones; domain numbers do not follow classification
status.

## Residues of a domain

CATH's per-domain residue list, from the API, is the only safe way to say which residues a
domain contains. Each residue comes back as (author number, insertion code, seqres, amino acid).
Check the API's superfamily against the pinned file, since the API serves the same release.

```python
import cath_helper as c

cath = c.Cath()
r = c.domain_residues("1igtB01")
res = r["residues"]
print(r["domain_id"], r["superfamily_id"], "file says", cath.domains["1igtB01"]["cath"])
print(len(res), "residues; first", res[0], "last", res[-1])
print("inserted residues:", " ".join(f"{n}{i}" for n, i, _, _ in res if i))
```

Output, 2026-12-15:

```text
1igtB01 2.60.40.10 file says 2.60.40.10
119 residues; first (1, None, 1, 'E') last (114, None, 119, 'A')
inserted residues: 52A 82A 82B 82C 100H 100I 100J 100K
```

## Superfamilies and FunFams

```python
import cath_helper as c

cath = c.Cath()
members = cath.members("2.60.40.10")
print(len(members), "classified domains in 2.60.40.10;", members[:3])
ff = c.funfams("1.10.8.10")
print(len(ff), "FunFams in 1.10.8.10; largest:",
      sorted(ff, key=lambda f: -f["members"])[0])
print(c.funfam_built_on("1.10.8.10", 1))
try:
    c.funfams("9.99.99.99")
except c.NotFound as e:
    print("NotFound:", e)
```

Output, 2026-12-15:

```text
49516 classified domains in 2.60.40.10; ['12e8H01', '12e8H02', '12e8L01']
371 FunFams in 1.10.8.10; largest: {'funfam_id': '1.10.8.10/FF/000001', 'number': 1, 'name': 'Elongation factor Ts', 'members': 2362, 'rep_id': '4r71C01'}
{'funfam_id': '1.10.8.10/FF/000001', 'built_on_cath': 'v4.3'}
NotFound: CATH v4_4_0 has no record 9.99.99.99
```

## Joining to other skills

- **To a structure (`rcsb-pdb`).** Join on the PDB id plus the **author** chain id
  (`auth_asym_id`), and compare residues as (author number, insertion code) pairs
  (`auth_seq_id`, `pdbx_PDB_ins_code`). Never join a CATH chain to a label chain id: in `1TUP`,
  author chain A is label chain C.
- **To UniProt (`uniprot`).** CATH files carry no UniProt positions. SIFTS, from PDBe, maps
  author residues to UniProt residue by residue. Map each residue of `domain_residues` through
  it; do not shift a whole range by an offset, because insertions and gaps break the offset.
- **To AlphaFold models (`alphafold`).** These files cover experimental structures only. Domains
  on predicted models come from TED, which classifies them against CATH.
- **Across releases.** Superfamily assignments change between CATH releases. Never mix files or
  API answers from two releases; everything here is v4.4.0.

## Try it

Self-contained: it makes its own directory, writes the helper, downloads three of the pinned
files (about 43 MB), and checks durable facts
of release v4.4.0 against them and against the API. It then feeds each guard a stubbed bad
reply, download or row, so a broken guard fails here.

Invariants for release v4.4.0:

- 8,151 named nodes; `2.60.40.10` is Immunoglobulins; class 6 is "Special" and node 6.1 does not
  exist;
- 493,969 chopped chains, every one of which pairs with its named domain ids;
- `1igtB` has domains 01 to 04 and a 13-residue fragment at author 237–249;
- `1cnsA01` is author 1–87 plus 146–243; `1a7lA02` ends at 383I; `3u7yG`'s single domain is
  named `01`;
- `1igtB01` holds 119 residues, including 52A and 82C;
- FunFam `1.10.8.10/FF/000001` records CATH v4.3.

Observed and allowed to move: the number of FunFams in 1.10.8.10 (371 on 2026-12-15; the check
asks for at least 300).

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > cath_helper.py <<'PYEOF'
"""CATH v4.4.0 helper: pinned classification files plus the CATH REST API.

Standard library only. Data: CATH, CC BY 4.0 (Sillitoe et al.). See the skill page.
"""
import hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.request

RELEASE = "v4_4_0"
FILES = f"https://download.cathdb.info/cath/releases/all-releases/{RELEASE}/cath-classification-data/"
API = f"https://www.cathdb.info/version/{RELEASE}/api/rest/"
UA = "heurekaskills-cath/1.0"

# name: (bytes, sha256) measured on 2026-12-15; CATH publishes no checksums.
PINS = {
    "cath-names-v4_4_0.txt": (402564, "9a7b68548a4b755ceda673cfcaba3f19733e1d571f6fafca34e54f62675cdd3a"),
    "cath-domain-list-v4_4_0.txt": (44606235, "2f87544bb8844ff37ad1d9348dfe0a23a7c9e4837e0d207733935148e088cc81"),
    "cath-domain-boundaries-v4_4_0.txt": (30638723, "0505e9dca6bd364fe7be9e8ed37df345a9e36e3eebf7a31c44dda155d1ca34da"),
    "cath-domain-boundaries-seqreschopping-v4_4_0.txt": (11777229, "4201cfe0252a5d6db144f781e30b90a6c0ba7ad6ec860b64b80ec8b41ef80851"),
    "cath-unclassified-list-v4_4_0.txt": (10307584, "ebf77aa25c76c3ae2bed3114437ea73f8cae53de62b374547947ebc8022df2f3"),
}
MIN_ROWS = {"cath-names-v4_4_0.txt": 6000, "cath-domain-list-v4_4_0.txt": 600000,
            "cath-domain-boundaries-v4_4_0.txt": 450000,
            "cath-domain-boundaries-seqreschopping-v4_4_0.txt": 700000,
            "cath-unclassified-list-v4_4_0.txt": 130000}


class CathError(Exception):
    """Anything that went wrong; never means 'no data'."""


class NotFound(CathError):
    """The release has no record for this id."""


def _get(url, limit):
    """GET with retries; return (status, content_type, headers, body). Body never exceeds limit."""
    last = None
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
            try:
                resp = urllib.request.urlopen(req, timeout=120)
            except urllib.error.HTTPError as e:
                resp = e
            with resp:
                status = resp.status
                ctype = (resp.headers.get("Content-Type") or "").split(";")[0].strip()
                declared = resp.headers.get("Content-Length")
                chunks, total = [], 0
                while True:
                    c = resp.read(1 << 20)
                    if not c:
                        break
                    total += len(c)
                    if total > limit:
                        raise CathError(f"{url}: reply larger than {limit} bytes")
                    chunks.append(c)
                body = b"".join(chunks)
                if declared is not None and int(declared) != len(body):
                    raise http.client.IncompleteRead(body, int(declared) - len(body))
                if status >= 500:
                    raise CathError(f"{url}: HTTP {status}")
                return status, ctype, resp.headers, body
        except (http.client.HTTPException, OSError, CathError) as e:
            last = e
            time.sleep(2 * (attempt + 1))
    raise CathError(f"{url}: failed after 3 attempts: {last}")


def _verified_bytes(path, name):
    size, sha = PINS[name]
    with open(path, "rb") as fh:
        data = fh.read(size + 1)
    if len(data) != size or hashlib.sha256(data).hexdigest() != sha:
        return None
    return data


def fetch(name, cache_dir="cath_v4_4_0"):
    """Return the verified bytes of a pinned release file, downloading it if needed.

    The file and a sidecar (size, sha256, url, release, Last-Modified) are written only after
    the bytes match the pin. A cached file that fails the pin is replaced; it is never deleted
    before a verified replacement exists.
    """
    if name not in PINS:
        raise CathError(f"{name} is not a pinned {RELEASE} file")
    size, sha = PINS[name]
    os.makedirs(cache_dir, exist_ok=True)
    path = os.path.join(cache_dir, name)
    meta = path + ".meta.json"
    url = FILES + name
    data = _verified_bytes(path, name) if os.path.exists(path) else None
    last_modified = None
    if data is None:
        status, _, headers, data = _get(url, size)
        if status != 200:
            raise CathError(f"{url}: HTTP {status}")
        if len(data) != size or hashlib.sha256(data).hexdigest() != sha:
            raise CathError(f"{url}: {len(data)} bytes, sha256 {hashlib.sha256(data).hexdigest()} "
                            f"does not match the {RELEASE} pin; the file changed upstream or arrived damaged")
        fd, tmp = tempfile.mkstemp(dir=cache_dir, prefix=".part-")
        with os.fdopen(fd, "wb") as out:
            out.write(data)
            out.flush()
            os.fsync(out.fileno())
        os.replace(tmp, path)
        last_modified = headers.get("Last-Modified")
    side = {"name": name, "url": url, "release": RELEASE, "size": size, "sha256": sha}
    try:
        with open(meta) as fh:
            old = json.load(fh)
    except (OSError, ValueError):
        old = None
    if not isinstance(old, dict) or any(old.get(k) != v for k, v in side.items()) or last_modified:
        side["last_modified"] = last_modified or (old.get("last_modified") if isinstance(old, dict) else None)
        fd, tmp = tempfile.mkstemp(dir=cache_dir, prefix=".part-")
        with os.fdopen(fd, "w") as out:
            json.dump(side, out, indent=1)
        os.replace(tmp, meta)
    return data


def _lines(data, name):
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError as e:
        raise CathError(f"{name}: not UTF-8: {e}") from None
    # The seqres chopping file has no header; its sha256 pin is what ties it to the release.
    if name != "cath-domain-boundaries-seqreschopping-v4_4_0.txt" and \
            f"# CATH VERSION: {RELEASE.replace('_', '.')}" not in text[:2000]:
        raise CathError(f"{name}: header does not name CATH {RELEASE}")
    rows = [ln for ln in text.splitlines() if ln and not ln.startswith("#")]
    if len(rows) < MIN_ROWS[name]:
        raise CathError(f"{name}: only {len(rows)} rows")
    return rows


NODE = re.compile(r"^[1-9]\d*(\.\d+){0,3}$")
DOMAIN = re.compile(r"^[0-9][a-z0-9]{3}[A-Za-z0-9]\d{2}$")
CHAIN = re.compile(r"^[0-9][a-z0-9]{3}[A-Za-z0-9]$")
RESNUM = re.compile(r"^-?\d+$")


def parse_names(data):
    """CATH node number -> (representative domain or None, name); name is '' where CATH gives none.

    One v4.4.0 node (1.20.1690.30) has '???????' as its representative; that becomes None.
    """
    out = {}
    for ln in _lines(data, "cath-names-v4_4_0.txt"):
        m = re.match(r"^(\S+)\s+(\S+)\s+:(.*)$", ln)
        if not m or not NODE.match(m.group(1)) or not (DOMAIN.match(m.group(2)) or m.group(2) == "???????"):
            raise CathError(f"names: malformed row {ln!r}")
        if m.group(1) in out:
            raise CathError(f"names: node {m.group(1)} listed twice")
        out[m.group(1)] = (None if m.group(2) == "???????" else m.group(2), m.group(3).strip())
    return out


def parse_domain_list(data):
    """Domain id -> classification. 'cath' is the C.A.T.H superfamily code."""
    out = {}
    for ln in _lines(data, "cath-domain-list-v4_4_0.txt"):
        t = ln.split()
        if len(t) != 12 or not DOMAIN.match(t[0]) or not all(x.isdigit() for x in t[1:11]):
            raise CathError(f"domain list: malformed row {ln!r}")
        if t[0] in out:
            raise CathError(f"domain list: {t[0]} listed twice")
        res = float(t[11])
        out[t[0]] = {"cath": ".".join(t[1:5]), "s35": int(t[5]), "s60": int(t[6]), "s95": int(t[7]),
                     "s100": int(t[8]), "s100_count": int(t[9]), "length": int(t[10]),
                     "resolution": None if res in (999.0, 1000.0) else res,
                     "resolution_note": {999.0: "NMR", 1000.0: "obsolete PDB entry"}.get(res)}
    return out


def _segment(tok, chain_char, ln):
    c1, s, i1, c2, e, i2 = tok
    if c1 != chain_char or c2 != chain_char or not RESNUM.match(s) or not RESNUM.match(e):
        raise CathError(f"boundaries: malformed segment {tok} in {ln!r}")
    for ic in (i1, i2):
        if not (ic == "-" or re.match(r"^[A-Za-z]$", ic)):
            raise CathError(f"boundaries: bad insertion code {ic!r} in {ln!r}")
    return {"start": int(s), "start_icode": None if i1 == "-" else i1,
            "end": int(e), "end_icode": None if i2 == "-" else i2}


def parse_boundaries(data):
    """Chain name (5 chars) -> {'domains': [[segment, ...], ...], 'fragments': [segment, ...]}.

    Segments are in PDB author numbering with insertion codes, exactly as CATH gives them.
    """
    out = {}
    for ln in _lines(data, "cath-domain-boundaries-v4_4_0.txt"):
        t = ln.split()
        if len(t) < 3 or not CHAIN.match(t[0]) or not re.match(r"^D\d\d$", t[1]) or not re.match(r"^F\d\d$", t[2]):
            raise CathError(f"boundaries: malformed row {ln!r}")
        name, nd, nf, i = t[0], int(t[1][1:]), int(t[2][1:]), 3
        cc = name[4]
        domains, frags = [], []
        try:
            for _ in range(nd):
                ns = int(t[i]); i += 1
                if ns < 1:
                    raise CathError(f"boundaries: domain with {ns} segments in {ln!r}")
                domains.append([_segment(t[i + 6 * k:i + 6 * k + 6], cc, ln) for k in range(ns)])
                i += 6 * ns
            for _ in range(nf):
                seg = _segment(t[i:i + 6], cc, ln)
                if not re.match(r"^\(\d+\)$", t[i + 6]):
                    raise CathError(f"boundaries: bad fragment length in {ln!r}")
                seg["residues"] = int(t[i + 6][1:-1])
                frags.append(seg); i += 7
        except (IndexError, ValueError) as e:
            raise CathError(f"boundaries: malformed row {ln!r}: {e}") from None
        if i != len(t) or nd < 1:
            raise CathError(f"boundaries: row does not match its D/F counts: {ln!r}")
        if name in out:
            raise CathError(f"boundaries: chain {name} listed twice")
        out[name] = {"domains": domains, "fragments": frags}
    return out


def parse_seqres_chopping(data):
    """Chain name -> sorted [(domain id, [(start, end), ...]), ...] in CATH seqres numbering."""
    out = {}
    for ln in _lines(data, "cath-domain-boundaries-seqreschopping-v4_4_0.txt"):
        t = ln.split("\t")
        if len(t) != 2 or not DOMAIN.match(t[0]) or not re.match(r"^\d+-\d+(,\d+-\d+)*$", t[1]):
            raise CathError(f"seqres chopping: malformed row {ln!r}")
        ranges = [tuple(int(x) for x in r.split("-")) for r in t[1].split(",")]
        out.setdefault(t[0][:5], []).append((t[0], ranges))
    for ch, ids in out.items():
        ids.sort()
        if len({d for d, _ in ids}) != len(ids):
            raise CathError(f"seqres chopping: a domain of {ch} is listed twice")
    return out


def parse_unclassified(data):
    """Ids CATH lists as unclassified (still being processed); their 6.1.1.1 code is a placeholder.

    Only the id and the placeholder code are read: in this file the fixed-width S100 columns run
    together once a count passes 99999 (e.g. '1100000'), so later columns cannot be split on spaces.
    """
    out = set()
    for ln in _lines(data, "cath-unclassified-list-v4_4_0.txt"):
        t = ln.split()
        if len(t) < 11 or not DOMAIN.match(t[0]) or t[1:5] != ["6", "1", "1", "1"]:
            raise CathError(f"unclassified list: unexpected row {ln!r}")
        out.add(t[0])
    return out


def pair(name, chains, seqres):
    """(boundaries record, [(domain id, author segments, seqres ranges), ...]) for one chain.

    Domain ids come from the seqres chopping file, which names them; the author-numbered
    segments come from the boundaries file, in the same order. They are paired only when the
    domain count and every domain's segment count agree (true for all 493,969 v4.4.0 chains).
    """
    if name not in chains:
        raise NotFound(f"{name} is not in the CATH {RELEASE} boundaries file")
    rec, ids = chains[name], seqres.get(name, [])
    if len(ids) != len(rec["domains"]) or any(len(r) != len(s) for (_, r), s in zip(ids, rec["domains"])):
        raise CathError(f"{name}: boundaries and seqres chopping files disagree; cannot pair domains")
    return rec, [(did, segs, sr) for (did, sr), segs in zip(ids, rec["domains"])]


class Cath:
    """The five pinned v4.4.0 files, each verified against its pin, then parsed once."""

    def __init__(self, cache_dir="cath_v4_4_0"):
        self.names = parse_names(fetch("cath-names-v4_4_0.txt", cache_dir))
        self.domains = parse_domain_list(fetch("cath-domain-list-v4_4_0.txt", cache_dir))
        self.chains = parse_boundaries(fetch("cath-domain-boundaries-v4_4_0.txt", cache_dir))
        self.seqres = parse_seqres_chopping(fetch("cath-domain-boundaries-seqreschopping-v4_4_0.txt", cache_dir))
        self.unclassified = parse_unclassified(fetch("cath-unclassified-list-v4_4_0.txt", cache_dir))

    def lineage(self, code):
        """(node, name) for the C, A, T and H levels of a superfamily code such as '2.60.40.10'."""
        parts = code.split(".")
        if len(parts) != 4 or not NODE.match(code):
            raise CathError(f"{code!r} is not a C.A.T.H code")
        out = []
        for k in range(1, 5):
            node = ".".join(parts[:k])
            if node not in self.names:
                raise CathError(f"node {node} missing from the names file")
            out.append((node, self.names[node][1]))
        return out

    def chain(self, pdb_id, chain_id):
        """Domains CATH v4.4.0 assigns to one PDB chain (author chain id, case-sensitive)."""
        if not re.match(r"^[0-9][A-Za-z0-9]{3}$", pdb_id):
            raise CathError(f"{pdb_id!r} is not a 4-character PDB id")
        if not re.match(r"^[A-Za-z0-9]$", chain_id):
            raise CathError(f"chain {chain_id!r}: CATH chain names hold one character, so a "
                            "multi-character author chain cannot be in these files")
        name = pdb_id.lower() + chain_id
        rec, paired = pair(name, self.chains, self.seqres)
        out = []
        for did, segs, sranges in paired:
            d = {"domain_id": did, "segments": segs, "seqres_ranges": sranges}
            if did in self.domains:
                d.update(self.domains[did], status="classified",
                         superfamily_name=self.names.get(self.domains[did]["cath"], (None, None))[1])
            elif did in self.unclassified:
                d.update(status="unclassified", cath=None)
            else:  # chopped, but in neither list; v4.4.0 has a handful of these
                d.update(status="unlisted", cath=None)
            out.append(d)
        return {"chain": name, "domains": out, "fragments": rec["fragments"]}

    def members(self, code):
        """Classified domain ids in one superfamily, sorted."""
        if not NODE.match(code) or code.count(".") != 3:
            raise CathError(f"{code!r} is not a C.A.T.H code")
        if code not in self.names:
            raise NotFound(f"{code} is not a CATH {RELEASE} superfamily")
        return sorted(d for d, v in self.domains.items() if v["cath"] == code)


def _no_constant(c):
    raise ValueError(f"{c} is not valid JSON")


def _no_duplicates(pairs):
    keys = [k for k, _ in pairs]
    if len(keys) != len(set(keys)):
        raise ValueError(f"duplicate key in {keys}")
    return dict(pairs)


def api(path, want_id):
    """GET a CATH REST record; NotFound only for CATH's exact 'No object found' reply for want_id."""
    status, ctype, _, body = _get(API + path, 50_000_000)
    if ctype != "application/json":
        raise CathError(f"{path}: HTTP {status}, content type {ctype!r}")
    try:
        obj = json.loads(body, parse_constant=_no_constant, object_pairs_hook=_no_duplicates)
    except ValueError as e:
        raise CathError(f"{path}: not JSON: {e}") from None
    if not isinstance(obj, dict) or "success" not in obj:
        raise CathError(f"{path}: unexpected reply shape")
    if status == 400 and obj["success"] is False:
        msgs = obj.get("messages")
        if (isinstance(msgs, list) and len(msgs) == 1 and isinstance(msgs[0], str)
                and msgs[0].startswith(f"No object found for id '{want_id}' ")):
            raise NotFound(f"CATH {RELEASE} has no record {want_id}")
    if status != 200 or obj["success"] is not True or "data" not in obj:
        raise CathError(f"{path}: HTTP {status}: {str(obj)[:300]}")
    return obj["data"]


PDBRES = re.compile(r"^(-?\d+)([A-Za-z]?)$")


def domain_residues(domain_id):
    """CATH's own residue list for a domain: (author number, insertion code or None, seqres, aa)."""
    if not DOMAIN.match(domain_id):
        raise CathError(f"{domain_id!r} is not a CATH domain id")
    d = api(f"domain_summary/{domain_id}", domain_id)
    if not isinstance(d, dict) or d.get("domain_id") != domain_id:
        raise CathError(f"domain_summary returned {d.get('domain_id') if isinstance(d, dict) else d!r}, not {domain_id}")
    res = d.get("residues")
    if not isinstance(res, list) or not res or len(res) != d.get("atom_length"):
        raise CathError(f"{domain_id}: residue list does not match atom_length")
    out = []
    for r in res:
        m = PDBRES.match(str(r.get("pdbres", "")))
        if not m or not isinstance(r.get("seqres"), int) or not isinstance(r.get("aa"), str):
            raise CathError(f"{domain_id}: malformed residue {r!r}")
        out.append((int(m.group(1)), m.group(2) or None, r["seqres"], r["aa"]))
    if len({(n, i) for n, i, _, _ in out}) != len(out) or any(b[2] <= a[2] for a, b in zip(out, out[1:])):
        raise CathError(f"{domain_id}: residues repeat or are out of order")
    return {"domain_id": domain_id, "superfamily_id": d.get("superfamily_id"),
            "cath_id": d.get("cath_id"), "funfam_number": d.get("funfam_number"), "residues": out}


def funfams(superfamily_id):
    """FunFams of a superfamily. The id form is '<superfamily>/FF/<6-digit number>'.

    The FunFam endpoint answers an unknown superfamily with success and an empty list, so the
    superfamily is confirmed first; only then does [] mean 'no FunFams'.
    """
    if not NODE.match(superfamily_id) or superfamily_id.count(".") != 3:
        raise CathError(f"{superfamily_id!r} is not a C.A.T.H code")
    sf = api(f"superfamily/{superfamily_id}", superfamily_id)
    if not isinstance(sf, dict) or sf.get("cath_id") != superfamily_id:
        raise CathError(f"superfamily/{superfamily_id} returned a different record")
    rows = api(f"superfamily/{superfamily_id}/funfam", superfamily_id)
    if not isinstance(rows, list):
        raise CathError(f"{superfamily_id}: FunFam list malformed")
    out, seen = [], set()
    for r in rows:
        n = r.get("funfam_number") if isinstance(r, dict) else None
        if n is None or r.get("superfamily_id") != superfamily_id or not (isinstance(n, str) and n.isdigit()) \
                or not str(r.get("num_members_in_funfam", "")).isdigit():
            raise CathError(f"{superfamily_id}: malformed FunFam row {r!r}")
        if n in seen:
            raise CathError(f"{superfamily_id}: FunFam {n} listed twice")
        seen.add(n)
        out.append({"funfam_id": f"{superfamily_id}/FF/{int(n):06d}", "number": int(n), "name": r.get("name"),
                    "members": int(r["num_members_in_funfam"]), "rep_id": r.get("rep_id")})
    return out


def funfam_built_on(superfamily_id, number):
    """The FunFam's own accession and the CATH version its seed alignment records."""
    d = api(f"superfamily/{superfamily_id}/funfam/{number}", superfamily_id)
    aln = d.get("seed_alignment") if isinstance(d, dict) else None
    if not isinstance(aln, str) or not aln.startswith("# STOCKHOLM 1.0"):
        raise CathError(f"{superfamily_id} FunFam {number}: no Stockholm seed alignment")
    ac = re.search(r"^#=GF AC (\S+)$", aln, re.M)
    ver = re.search(r"^#=GF DR CATH: (\S+)$", aln, re.M)
    want = f"{superfamily_id}/FF/{int(number):06d}"
    if not ac or ac.group(1) != want:
        raise CathError(f"FunFam accession {ac.group(1) if ac else None!r} is not {want}")
    return {"funfam_id": want, "built_on_cath": ver.group(1) if ver else None}
PYEOF
cat > tryit.py <<'PYEOF'
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import json, os, urllib.request
import cath_helper as c

def ok(cond, what):
    if not cond:
        raise SystemExit(f"FAIL: {what}")
    print("ok  ", what)

def raises(kind, fn, what):
    try:
        fn()
    except kind as e:
        if kind is c.CathError and isinstance(e, c.NotFound):
            raise SystemExit(f"FAIL: {what}: raised NotFound, expected another CathError")
        print("ok  ", what)
        return
    except Exception as e:
        raise SystemExit(f"FAIL: {what}: raised {type(e).__name__}: {e}")
    raise SystemExit(f"FAIL: {what}: nothing raised")

# ---- live: three pinned files (about 43 MB) ----
names = c.parse_names(c.fetch("cath-names-v4_4_0.txt"))
ok(len(names) == 8151 and names["2.60.40.10"] == ("4unuA00", "Immunoglobulins"), "names file: 8151 nodes, 2.60.40.10 is Immunoglobulins")
ok(names["6"][1] == "Special" and "6.1" not in names, "class 6 is 'Special'; 6.1 (the unclassified placeholder) is not a node")
meta = json.load(open("cath_v4_4_0/cath-names-v4_4_0.txt.meta.json"))
ok(meta["sha256"] == c.PINS["cath-names-v4_4_0.txt"][1] and meta["release"] == "v4_4_0", "sidecar records the pinned sha256 and release")
chains = c.parse_boundaries(c.fetch("cath-domain-boundaries-v4_4_0.txt"))
seqres = c.parse_seqres_chopping(c.fetch("cath-domain-boundaries-seqreschopping-v4_4_0.txt"))
ok(len(chains) == 493969, "493,969 chopped chains")
for name in chains:
    c.pair(name, chains, seqres)
ok(True, "every chain's author segments pair with its named domain ids")
_, igt = c.pair("1igtB", chains, seqres)
ok([d for d, _, _ in igt] == ["1igtB01", "1igtB02", "1igtB03", "1igtB04"], "1igtB has domains 01-04")
ok(chains["1igtB"]["fragments"] == [{"start": 237, "start_icode": None, "end": 249, "end_icode": None, "residues": 13}],
   "1igtB: author 237-249 is an excluded 13-residue fragment")
_, cns = c.pair("1cnsA", chains, seqres)
ok([(s["start"], s["end"]) for s in cns[0][1]] == [(1, 87), (146, 243)], "1cnsA01 is discontinuous: author 1-87 and 146-243")
_, a7l = c.pair("1a7lA", chains, seqres)
ok(a7l[1][1][1] == {"start": 333, "start_icode": None, "end": 383, "end_icode": "I"}, "1a7lA02 ends at author 383I")
_, u7y = c.pair("3u7yG", chains, seqres)
ok([d for d, _, _ in u7y] == ["3u7yG01"], "3u7yG: one domain named 01, not 00 (ids are read, never derived)")
raises(c.NotFound, lambda: c.pair("9zzzA", chains, seqres), "a chain not in the release is NotFound")

# ---- live: the REST API ----
r = c.domain_residues("1igtB01")
ok(len(r["residues"]) == 119 and r["superfamily_id"] == "2.60.40.10", "1igtB01: author 1-114 holds 119 residues, superfamily 2.60.40.10")
ok((52, "A", 53, "N") in r["residues"] and (82, "C", 86, "L") in r["residues"], "1igtB01 includes inserted residues 52A and 82C")
raises(c.NotFound, lambda: c.domain_residues("9zzzA01"), "an unknown domain is NotFound")
ff = c.funfams("1.10.8.10")
ok(len(ff) >= 300 and ff[0]["funfam_id"] == "1.10.8.10/FF/000001", "1.10.8.10 lists FunFams starting at 1.10.8.10/FF/000001")
ok(c.funfam_built_on("1.10.8.10", 1) == {"funfam_id": "1.10.8.10/FF/000001", "built_on_cath": "v4.3"},
   "the FunFam's seed alignment says it was built on CATH v4.3")
raises(c.NotFound, lambda: c.funfams("9.99.99.99"), "an unknown superfamily is NotFound, not an empty FunFam list")

# ---- stubbed failures ----
real_get = c._get
def stub(status, body, ctype="application/json"):
    c._get = lambda url, limit: (status, ctype, {}, body if isinstance(body, bytes) else json.dumps(body).encode())
try:
    stub(200, {"success": True, "data": {"cath_id": "1.10.8.10"}}, "text/html")
    raises(c.CathError, lambda: c.api("superfamily/1.10.8.10", "1.10.8.10"), "JSON served as text/html is refused")
    stub(404, b"<html>Page not found</html>", "text/html")
    raises(c.CathError, lambda: c.api("domain_summary/1abcA01", "1abcA01"), "an HTML 404 is an error, not NotFound")
    stub(400, {"success": False, "messages": ["No object found for id '2abcA01' at x line 1."]})
    raises(c.CathError, lambda: c.api("domain_summary/1abcA01", "1abcA01"), "a not-found reply naming another id is an error")
    stub(200, {"success": False, "data": []})
    raises(c.CathError, lambda: c.api("superfamily/1.10.8.10", "1.10.8.10"), "success false is an error")
    stub(200, b'{"success": true, "success": true, "data": {}}')
    raises(c.CathError, lambda: c.api("superfamily/1.10.8.10", "1.10.8.10"), "duplicate JSON keys are an error")
    stub(200, b'{"success": true, "data": {"x": NaN}}')
    raises(c.CathError, lambda: c.api("superfamily/1.10.8.10", "1.10.8.10"), "NaN in JSON is an error")
    stub(200, {"success": True, "data": {"domain_id": "1abcA02", "atom_length": 1, "residues": [{"pdbres": "1", "seqres": 1, "aa": "A"}]}})
    raises(c.CathError, lambda: c.domain_residues("1abcA01"), "a summary for another domain is an error")
    stub(200, {"success": True, "data": {"domain_id": "1abcA01", "atom_length": 2,
          "residues": [{"pdbres": "2", "seqres": 2, "aa": "A"}, {"pdbres": "1", "seqres": 1, "aa": "A"}]}})
    raises(c.CathError, lambda: c.domain_residues("1abcA01"), "residues out of order are an error")
    stub(200, {"success": True, "data": {"domain_id": "1abcA01", "atom_length": 1, "residues": [{"pdbres": "1?", "seqres": 1, "aa": "A"}]}})
    raises(c.CathError, lambda: c.domain_residues("1abcA01"), "a malformed residue number is an error")
    stub(200, {"success": True, "data": {"domain_id": "1abcA01", "atom_length": 3, "residues": [{"pdbres": "1", "seqres": 1, "aa": "A"}]}})
    raises(c.CathError, lambda: c.domain_residues("1abcA01"), "a residue list shorter than atom_length is an error")
    seq = iter([(200, {"success": True, "data": {"cath_id": "1.10.8.10"}}),
                (200, {"success": True, "data": [{"superfamily_id": "1.10.8.20", "funfam_number": "1", "num_members_in_funfam": "5"}]})])
    def two(url, limit):
        status, body = next(seq)
        return status, "application/json", {}, json.dumps(body).encode()
    c._get = two
    raises(c.CathError, lambda: c.funfams("1.10.8.10"), "a FunFam row for another superfamily is an error")
    row = {"superfamily_id": "1.10.8.10", "funfam_number": "1", "num_members_in_funfam": "5"}
    seq = iter([(200, {"success": True, "data": {"cath_id": "1.10.8.10"}}), (200, {"success": True, "data": [row, row]})])
    c._get = two
    raises(c.CathError, lambda: c.funfams("1.10.8.10"), "a FunFam listed twice is an error")
    seq = iter([(200, {"success": True, "data": {"cath_id": "1.10.8.10"}}), (200, {"success": True, "data": ["x"]})])
    c._get = two
    raises(c.CathError, lambda: c.funfams("1.10.8.10"), "a FunFam row that is not a record is an error")
    seq = iter([(200, {"success": True, "data": {"cath_id": "1.10.8.11"}})])
    c._get = two
    raises(c.CathError, lambda: c.funfams("1.10.8.10"), "a superfamily record for another id is an error")
    stub(200, {"success": True, "data": {"seed_alignment": "# STOCKHOLM 1.0\n#=GF AC 1.10.8.10/FF/000002\n"}})
    raises(c.CathError, lambda: c.funfam_built_on("1.10.8.10", 1), "a seed alignment for another FunFam is an error")
    # a damaged cached file is replaced by a verified download
    good = open("cath_v4_4_0/cath-names-v4_4_0.txt", "rb").read()
    open("cath_v4_4_0/cath-names-v4_4_0.txt", "wb").write(good[:-1] + b"!")
    stub(200, good, "text/plain")
    ok(c.fetch("cath-names-v4_4_0.txt") == good and open("cath_v4_4_0/cath-names-v4_4_0.txt", "rb").read() == good,
       "a damaged cached file is downloaded again and replaced")
    # pinned download: bytes that fail the pin never replace a good cached file
    good = open("cath_v4_4_0/cath-names-v4_4_0.txt", "rb").read()
    c.PINS["cath-names-v4_4_0.txt"] = (len(good), "0" * 64)
    stub(200, good, "text/plain")
    raises(c.CathError, lambda: c.fetch("cath-names-v4_4_0.txt"), "a download that fails its sha256 pin is refused")
    ok(open("cath_v4_4_0/cath-names-v4_4_0.txt", "rb").read() == good, "the cached file is untouched after a refused download")
finally:
    c._get = real_get

# a short body (fewer bytes than Content-Length) is retried, then refused
class Short:
    status = 200
    headers = {"Content-Type": "text/plain", "Content-Length": "10"}
    def __init__(self): self.left = [b"abc"]
    def read(self, n): return self.left.pop() if self.left else b""
    def __enter__(self): return self
    def __exit__(self, *a): return False
real_open, real_sleep = urllib.request.urlopen, c.time.sleep
urllib.request.urlopen, c.time.sleep = (lambda req, timeout: Short()), (lambda s: None)
try:
    raises(c.CathError, lambda: c._get("https://example.invalid/x", 100), "a short body is refused after retries")
finally:
    urllib.request.urlopen, c.time.sleep = real_open, real_sleep

# parsers
HDR = "# CATH VERSION: v4.4.0\n"
c.MIN_ROWS = dict.fromkeys(c.MIN_ROWS, 1)
raises(c.CathError, lambda: c.parse_boundaries(b"# CATH VERSION: v4.3.0\n1abcA D01 F00  1  A    1 - A   10 -\n"), "a file from another release is refused")
raises(c.CathError, lambda: c.parse_boundaries((HDR + "1abcA D02 F00  1  A    1 - A   10 -\n").encode()), "a row whose D count does not match its segments is refused")
raises(c.CathError, lambda: c.parse_boundaries((HDR + "1abcA D01 F00  1  B    1 - B   10 -\n").encode()), "a segment on another chain is refused")
raises(c.CathError, lambda: c.parse_boundaries((HDR + "1abcA D01 F00  1  A    1 * A   10 -\n").encode()), "a bad insertion code is refused")
raises(c.CathError, lambda: c.parse_boundaries((HDR + "1abcA D01 F01  1  A    1 - A   10 -  A   11 - A   12 - x2y\n").encode()), "a fragment without its (length) is refused")
raises(c.CathError, lambda: c.parse_boundaries((HDR + "1abcA D01 F00  1  A    1 - A   10 -  extra\n").encode()), "a row with tokens beyond its D/F counts is refused")
raises(c.CathError, lambda: c.parse_boundaries((HDR + "1abcA D01 F00  1  A    1 - A   10 -\n1abcA D01 F00  1  A    1 - A   10 -\n").encode()), "a chain listed twice is refused")
raises(c.CathError, lambda: c.parse_seqres_chopping(b"1abcA01\t1-10,5\n"), "a malformed seqres range is refused")
raises(c.CathError, lambda: c.parse_names((HDR + "1    1oaiA00    :Mainly Alpha\n1    1oaiA00    :Again\n").encode()), "a node listed twice is refused")
raises(c.CathError, lambda: c.parse_domain_list((HDR + "1oaiA00     1    10     8    10     1     1     1     1     1    59 1.000 9\n").encode()), "a domain-list row with 13 columns is refused")
raises(c.CathError, lambda: c.parse_unclassified((HDR + "1apyA00     1    10     8    10     1     1     1     1     1   161 2.000\n").encode()), "an unclassified row without the 6.1.1.1 placeholder is refused")
ch = c.parse_boundaries((HDR + "1abcA D02 F00  1  A    1 - A   10 -  2  A   11 - A   20 -  A   30 - A   40 -\n").encode())
sr = c.parse_seqres_chopping(b"1abcA01\t1-10\n1abcA02\t11-20\n")
raises(c.CathError, lambda: c.pair("1abcA", ch, sr), "boundaries and seqres files that disagree are refused")
c.MIN_ROWS = dict.fromkeys(c.MIN_ROWS, 2)
raises(c.CathError, lambda: c.parse_names((HDR + "1    1oaiA00    :Mainly Alpha\n").encode()), "a file with too few rows is refused")
print("all checks passed")
PYEOF
python3 -I tryit.py
```

Expect 49 `ok` lines ending in `all checks passed`. On 2026-12-15 the run took about 4 minutes, most of it downloading. I broke each of the helper's 29 guards one at a time, and Try it fails for every one at the check written for that guard.

## Sources

- CATH data and licence: https://www.cathdb.info/wiki?id=data:index
- Release files and format READMEs: https://download.cathdb.info/cath/releases/all-releases/v4_4_0/
- CATH REST API: https://www.cathdb.info/version/v4_4_0/api/rest/
- Waman VP et al. (2025) CATH v4.4: major expansion of CATH by experimental and predicted
  structural data. *Nucleic Acids Research* 53:D348–D355. doi:10.1093/nar/gkae1087. PMID 39565206.
- Edmunds NS et al. (2026) CATH and TED in 2026: expansion in the number and diversity of CATH
  superfamilies. *Nucleic Acids Research* gkag1208. doi:10.1093/nar/gkag1208. PMID 43016063.
