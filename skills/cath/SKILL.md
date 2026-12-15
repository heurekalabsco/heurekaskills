---
name: cath
description: Look up CATH protein structural domains (CC BY 4.0, no key) — domain ids and Class.Architecture.Topology.Homologous-superfamily codes from the sha256-pinned v4.4.0 files, superfamily members and names, and from the CATH v4.4.0 API each classified domain's author-numbered boundaries with insertion codes, its residue list, and FunFams
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, protein-structure, protein-domains]
covers: [cath, cathdb, structural domain, protein domain, domain boundaries, domain chopping, domain classification, structure classification, class, architecture, topology, fold, homologous superfamily, superfamily, funfam, functional family, s35 cluster, pdb chain, author numbering, insertion code, discontinuous domain, multidomain protein, immunoglobulin, protein evolution, protein structure, gene3d]
papers: [PMID:39565206, PMID:43016063]
access: [open]
datasets: [https://download.cathdb.info/cath/releases/all-releases/v4_4_0/cath-classification-data/cath-names-v4_4_0.txt, https://download.cathdb.info/cath/releases/all-releases/v4_4_0/cath-classification-data/cath-domain-boundaries-seqreschopping-v4_4_0.txt, https://download.cathdb.info/cath/releases/all-releases/v4_4_0/cath-classification-data/cath-domain-list-v4_4_0.txt, https://download.cathdb.info/cath/releases/all-releases/v4_4_0/cath-classification-data/cath-unclassified-list-v4_4_0.txt, https://www.cathdb.info/version/v4_4_0/api/rest/domain_summary/1igtB01, https://www.cathdb.info/version/v4_4_0/api/rest/domain_summary/1bd7A01, https://www.cathdb.info/version/v4_4_0/api/rest/domain_summary/1bd7A02, https://www.cathdb.info/version/v4_4_0/api/rest/domain_summary/1a7lA02, https://www.cathdb.info/version/v4_4_0/api/rest/superfamily/1.10.8.10, https://www.cathdb.info/version/v4_4_0/api/rest/superfamily/1.10.8.10/funfam, https://www.cathdb.info/version/v4_4_0/api/rest/superfamily/1.10.8.10/funfam/1, https://www.cathdb.info/version/v4_4_0/api/rest/superfamily/2.60.40.10/funfam/1129]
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
superfamily. This skill reads four files of release **v4.4.0**, pinned by size and sha256, and
the CATH REST API for the same release. It answers four questions: which domains CATH lists for a
PDB chain, which superfamily each belongs to, exactly which author-numbered residues a classified
domain covers, and which functional families (FunFams) a superfamily holds. The data is **CC BY
4.0**, commercial use included. No account or key.

What CATH adds next to the registry's neighbours:

- **`interpro`** carries sequence-based families. One of its member databases, CATH-Gene3D,
  predicts CATH superfamilies on sequences. This skill gives CATH's own structure-based domains
  on PDB chains, with their boundaries.
- **`rcsb-pdb`** gives the structures. CATH boundaries use the PDB's **author** chain ids and
  residue numbers, which `rcsb-pdb` explains next to the archive's label numbering.
- **`alphafold`** gives predicted structures. Domains on AlphaFold models come from TED (The
  Encyclopedia of Domains), a related Orengo-lab resource, not from these files.
- **`uniprot`** is where a CATH domain's protein is described. CATH carries no UniProt
  positions; mapping author residues to UniProt goes through SIFTS (see *Joining to other
  skills*).

## Terms of use

CATH's data page, checked 2026-12-15: "CATH: Protein Structure Classification Database by I.
Sillitoe, N. Dawson, T. Lewis, D. Lee, J. Lees, C. Orengo is licensed under a Creative Commons
Attribution 4.0 International License." Using the data for your own analysis needs nothing
more. When you share the data or material adapted from it, CC BY 4.0 asks you to credit CATH
(cite Waman et al. 2025, *Nucleic Acids Research*, PMID 39565206, and name release v4.4.0), link
to the licence, and say whether you changed it.

## The data model

**The hierarchy.** A superfamily code such as `2.60.40.10` reads class 2 (Mainly Beta),
architecture 2.60 (Sandwich), topology 2.60.40 (Immunoglobulin-like), homologous superfamily
2.60.40.10 (Immunoglobulins). Classes 1 to 4 are mainly alpha, mainly beta, alpha beta and few
secondary structures; class 6 is "Special" (non-globular). Below H, the domain list also clusters
domains at 35, 60, 95 and 100% sequence identity. In v4.4.0, 3,009 of the 6,631 superfamilies
have no name; the helper returns `''` for those. The API's own cluster numbers differ from the
file's (for `1igtB01` the API's full code is `2.60.40.10.111.2.18.1.1`, the file's S35 cluster
is 12), so the helper takes cluster numbers from the file only.

**Domain ids** are seven characters: PDB id, author chain id, then a two-digit domain number,
for example `1igtB03`. `00` usually means the whole chain is one domain, **but not always**:
`3u7yG` is a single domain named `3u7yG01`. Never build a domain id from a rule; the helper
lists the ids the domain list, the unclassified list and the seqres chopping file contain.

**Boundaries come from the API, one domain at a time.** No v4.4.0 file names each domain
together with its author-numbered segments:

- the release's boundaries file lists each chain's domains without their ids, and not in
  residue order (`1bd7A` lists author 88–172 before 1–82);
- its seqres chopping file names the domains but gives CATH's own residue index, not author
  numbers;
- the domain description file under `latest-release/` names domains with author ranges, but
  covers only 73,282 of the 601,328 classified domains.

Pairing the first two by order is an assumption this skill does not make. `domain_boundaries`
reads the API's `pdb_segments` for one domain instead. The API has records for classified
domains only, so for an unclassified domain there are no per-domain author boundaries.

**Boundaries are in PDB author numbering, with insertion codes.** A domain is one or more
segments, and a domain can be discontinuous: `1a7lA02` is author 112–259 plus 333–383I.

**A numeric range is not a residue count.** `1igtB01` is author 1–114, but it holds **119**
residues, because the antibody numbering inserts 52A, 82A to 82C and 100H to 100K. To list a
domain's residues, use CATH's own residue list (`domain_residues`), never `range(start, end)`.
That list also includes residues in the sequence that have no coordinates; these come back
with author number `None` (`1a7lA02` lists 205 residues, 6 of them without coordinates).

**Chains.** CATH chain names hold **one character**, case-sensitive (`a` and `A` are different
chains). A structure whose author chain ids are longer, as in large ribosomes, cannot appear in
these files. A chain character `0` means the PDB entry had no chain id.

**Classified, unclassified, unlisted.** v4.4.0 classifies 601,328 domains and lists 139,030
more as unclassified (still being processed). The unclassified list gives every entry the code
`6.1.1.1`. That is a placeholder, not a superfamily: class 6 exists ("Special"), but node 6.1
does not. The helper reports these as `status: unclassified` with `cath: None`. A further 52
domains are named in the seqres chopping file but in neither list: 36 are whole chains, such as
`1s1aA00`, and the rest sit beside listed domains, such as `1ohfA01`. The helper returns them as
`status: unlisted`, `cath: None`, with a note naming the file, so a chain any of the three files
names is never reported as missing. The chopping file is read for its ids only.

**Resolution.** The domain list writes 999.000 for NMR structures and 1000.000 for obsolete PDB
entries. The helper turns both into `resolution: None` with a note, and refuses any other value
that is not a positive finite number.

**FunFams** are functional families inside a superfamily. Their ids have the form
`1.10.8.10/FF/000001`. The two FunFams this skill checks, served by the v4.4.0 API, record
**CATH v4.3** in their seed alignments (`#=GF DR CATH: v4.3`). `funfam_built_on` reads that tag
for whichever FunFam you ask about, and refuses an alignment with no tag or more than one. The
FunFam list endpoint answers an unknown superfamily with success and an empty list, so the
helper confirms the superfamily first.

**Pinning and the API.** CATH publishes no checksums. The sizes and sha256 values below were
measured on 2026-12-15. Numbered releases do not change once published; CATH also publishes
rolling daily snapshots, which this skill does not use. The API is versioned in its path
(`/version/v4_4_0/`), and during testing it answered HTTP 429 when called quickly; the helper
retries with backoff and then stops with an error.

| Trap | What the helper does |
|---|---|
| Domain `00` is not always the whole-chain domain (`3u7yG01`) | lists ids from CATH's files, never builds them |
| 52 chopped domains are in neither list (`1s1aA00`) | `status: unlisted`, never `NotFound` |
| No release file names a domain together with its author boundaries | `domain_boundaries` reads one domain's `pdb_segments` from the API |
| Author ranges skip and insert residues | `domain_residues` returns CATH's own list, with insertion codes |
| `6.1.1.1` in the unclassified list | `status: unclassified`, `cath: None` |
| The unclassified list's columns run together past 99,999 (`1100000`) | reads only the id and the code |
| The FunFam list is empty, not an error, for an unknown superfamily | confirms the superfamily first |
| A failed lookup that looks like "not found" | `NotFound` only for CATH's exact not-found reply naming that id |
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
file's `CATH VERSION: v4.4.0` header, a minimum row count, and the shape of every row. API replies
must be JSON with `success: true`; duplicate keys and `NaN` are refused.

```bash
cat > cath_helper.py <<'PYEOF'
"""CATH v4.4.0 helper: pinned classification files plus the CATH REST API.

Standard library only. Data: CATH, CC BY 4.0 (Sillitoe et al.). See the skill page.
"""
import hashlib, http.client, json, math, os, re, tempfile, time, urllib.error, urllib.request

RELEASE = "v4_4_0"
FILES = f"https://download.cathdb.info/cath/releases/all-releases/{RELEASE}/cath-classification-data/"
API = f"https://www.cathdb.info/version/{RELEASE}/api/rest/"
UA = "heurekaskills-cath/1.0"

# name: (url, bytes, sha256, minimum rows) measured on 2026-12-15; CATH publishes no checksums.
PINS = {
    "cath-names-v4_4_0.txt": (FILES + "cath-names-v4_4_0.txt", 402564,
        "9a7b68548a4b755ceda673cfcaba3f19733e1d571f6fafca34e54f62675cdd3a", 6000),
    "cath-domain-list-v4_4_0.txt": (FILES + "cath-domain-list-v4_4_0.txt", 44606235,
        "2f87544bb8844ff37ad1d9348dfe0a23a7c9e4837e0d207733935148e088cc81", 600000),
    "cath-unclassified-list-v4_4_0.txt": (FILES + "cath-unclassified-list-v4_4_0.txt", 10307584,
        "ebf77aa25c76c3ae2bed3114437ea73f8cae53de62b374547947ebc8022df2f3", 130000),
    "cath-domain-boundaries-seqreschopping-v4_4_0.txt": (FILES + "cath-domain-boundaries-seqreschopping-v4_4_0.txt",
        11777229, "4201cfe0252a5d6db144f781e30b90a6c0ba7ad6ec860b64b80ec8b41ef80851", 700000),
}


class CathError(Exception):
    """Anything that went wrong; never means 'no data'."""


class NotFound(CathError):
    """The release has no record for this id."""


def _get(url, limit):
    """GET with retries; return (status, content_type, headers, body). Body never exceeds limit."""
    last = None
    for attempt in range(5):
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
                if status == 429 or status >= 500:
                    wait = resp.headers.get("Retry-After")
                    raise CathError(f"{url}: HTTP {status}" + (f" (Retry-After {wait})" if wait else ""))
                return status, ctype, resp.headers, body
        except (http.client.HTTPException, OSError, CathError) as e:
            last = e
            time.sleep(min(60, 5 * 2 ** attempt))
    raise CathError(f"{url}: failed after 5 attempts: {last}")


def _verified_bytes(path, name):
    _, size, sha, _ = PINS[name]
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
    url, size, sha, _ = PINS[name]
    os.makedirs(cache_dir, exist_ok=True)
    path = os.path.join(cache_dir, name)
    meta = path + ".meta.json"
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
    if len(rows) < PINS[name][3]:
        raise CathError(f"{name}: only {len(rows)} rows")
    return rows


NODE = re.compile(r"^[1-9]\d*(\.\d+){0,3}$")
SUPERFAMILY = re.compile(r"^[1-9]\d*\.\d+\.\d+\.\d+$")
DOMAIN = re.compile(r"^[0-9][a-z0-9]{3}[A-Za-z0-9]\d{2}$")
PDBRES = re.compile(r"^(-?\d+)([A-Za-z]?)$")


def _res(tok, where):
    m = PDBRES.match(tok)
    if not m:
        raise CathError(f"{where}: bad PDB residue identifier {tok!r}")
    return int(m.group(1)), m.group(2) or None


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
    """Domain id -> classification. 'cath' is the C.A.T.H superfamily code.

    Resolution 999.000 means NMR and 1000.000 an obsolete PDB entry; both become None with a note.
    Any other value must be a finite positive number of Angstroms.
    """
    out = {}
    for ln in _lines(data, "cath-domain-list-v4_4_0.txt"):
        t = ln.split()
        if len(t) != 12 or not DOMAIN.match(t[0]) or not all(x.isdigit() for x in t[1:11]) \
                or not re.match(r"^\d+\.\d+$", t[11]):
            raise CathError(f"domain list: malformed row {ln!r}")
        res = float(t[11])
        if not math.isfinite(res) or res <= 0:
            raise CathError(f"domain list: resolution {t[11]!r} in {ln!r}")
        if t[0] in out:
            raise CathError(f"domain list: {t[0]} listed twice")
        out[t[0]] = {"cath": ".".join(t[1:5]), "s35": int(t[5]), "s60": int(t[6]), "s95": int(t[7]),
                     "s100": int(t[8]), "s100_count": int(t[9]), "length": int(t[10]),
                     "resolution": None if res in (999.0, 1000.0) else res,
                     "resolution_note": {999.0: "NMR", 1000.0: "obsolete PDB entry"}.get(res)}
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


def parse_chopped_ids(data):
    """Domain ids named in the seqres chopping file (its ranges are CATH's own index, not used)."""
    out = set()
    for ln in _lines(data, "cath-domain-boundaries-seqreschopping-v4_4_0.txt"):
        t = ln.split("\t")
        if len(t) != 2 or not DOMAIN.match(t[0]) or not re.match(r"^\d+-\d+(,\d+-\d+)*$", t[1]):
            raise CathError(f"seqres chopping: malformed row {ln!r}")
        if t[0] in out:
            raise CathError(f"seqres chopping: {t[0]} listed twice")
        out.add(t[0])
    return out


def check_consistency(domains, unclassified):
    """An id in both lists is an error, never one or the other."""
    both = unclassified & set(domains)
    if both:
        raise CathError(f"{len(both)} ids are both classified and unclassified, e.g. {sorted(both)[:3]}")


class Cath:
    """The four pinned v4.4.0 files, each verified against its pin, then parsed once."""

    def __init__(self, cache_dir="cath_v4_4_0"):
        self.names = parse_names(fetch("cath-names-v4_4_0.txt", cache_dir))
        self.domains = parse_domain_list(fetch("cath-domain-list-v4_4_0.txt", cache_dir))
        self.unclassified = parse_unclassified(fetch("cath-unclassified-list-v4_4_0.txt", cache_dir))
        self.chopped = parse_chopped_ids(fetch("cath-domain-boundaries-seqreschopping-v4_4_0.txt", cache_dir))
        check_consistency(self.domains, self.unclassified)
        # 52 v4.4.0 domains (e.g. 1s1aA00, 1ohfA01) are chopped but in neither list.
        self.unlisted = self.chopped - set(self.domains) - self.unclassified
        self.by_chain = {}
        for did in set(self.domains) | self.unclassified | self.chopped:
            self.by_chain.setdefault(did[:5], []).append(did)

    def lineage(self, code):
        """(node, name) for the C, A, T and H levels of a superfamily code such as '2.60.40.10'."""
        if not SUPERFAMILY.match(code):
            raise CathError(f"{code!r} is not a C.A.T.H code")
        parts, out = code.split("."), []
        for k in range(1, 5):
            node = ".".join(parts[:k])
            if node not in self.names:
                raise CathError(f"node {node} missing from the names file")
            out.append((node, self.names[node][1]))
        return out

    def chain(self, pdb_id, chain_id):
        """Domain ids and classification CATH v4.4.0 has for one PDB chain (author chain id).

        Ids come from the domain list, the unclassified list and the seqres chopping file; a domain
        named only in the chopping file comes back with status 'unlisted' and cath None.

        No v4.4.0 file names each domain together with its author-numbered boundaries, so this
        returns ids and classification only; take a classified domain's boundaries from
        domain_boundaries(). The API has no record for unclassified domains.
        """
        if not re.match(r"^[0-9][A-Za-z0-9]{3}$", pdb_id):
            raise CathError(f"{pdb_id!r} is not a 4-character PDB id")
        if not re.match(r"^[A-Za-z0-9]$", chain_id):
            raise CathError(f"chain {chain_id!r}: CATH chain names hold one character, so a "
                            "multi-character author chain cannot be in these files")
        name = pdb_id.lower() + chain_id
        if name not in self.by_chain:
            raise NotFound(f"{name} has no domain in the CATH {RELEASE} domain list, unclassified list or chopping file")
        out = []
        for did in sorted(self.by_chain[name]):
            if did in self.domains:
                d = dict(self.domains[did], domain_id=did, status="classified",
                         superfamily_name=self.names.get(self.domains[did]["cath"], (None, None))[1])
            elif did in self.unclassified:
                d = {"domain_id": did, "status": "unclassified", "cath": None}
            else:
                d = {"domain_id": did, "status": "unlisted", "cath": None,
                     "note": "named only in cath-domain-boundaries-seqreschopping-v4_4_0.txt; in neither list"}
            out.append(d)
        return {"chain": name, "domains": out}

    def members(self, code):
        """Classified domain ids in one superfamily, sorted."""
        if not SUPERFAMILY.match(code):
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
    if status == 400 and obj["success"] is False and set(obj) == {"success", "messages"}:
        msgs = obj["messages"]
        if (isinstance(msgs, list) and len(msgs) == 1 and isinstance(msgs[0], str)
                and re.fullmatch(rf"No object found for id '{re.escape(want_id)}' at /\S+\.pm line \d+\.", msgs[0])):
            raise NotFound(f"CATH {RELEASE} has no record {want_id}")
    if status != 200 or obj["success"] is not True or "data" not in obj:
        raise CathError(f"{path}: HTTP {status}: {str(obj)[:300]}")
    return obj["data"]


def _summary(domain_id):
    if not DOMAIN.match(domain_id):
        raise CathError(f"{domain_id!r} is not a CATH domain id")
    d = api(f"domain_summary/{domain_id}", domain_id)
    if not isinstance(d, dict) or d.get("domain_id") != domain_id:
        raise CathError(f"domain_summary returned {d.get('domain_id') if isinstance(d, dict) else d!r}, not {domain_id}")
    if not isinstance(d.get("superfamily_id"), str) or not SUPERFAMILY.match(d["superfamily_id"]):
        raise CathError(f"{domain_id}: summary has no valid superfamily_id")
    return d


def domain_boundaries(domain_id):
    """Author-numbered segments of a classified domain, from the API's own pdb_segments."""
    d = _summary(domain_id)
    segs = d.get("pdb_segments")
    if not isinstance(segs, list) or not segs:
        raise CathError(f"{domain_id}: no pdb_segments")
    out = []
    for s in segs:
        if not isinstance(s, dict) or s.get("pdb_code") != domain_id[:4] or s.get("chain_code") != domain_id[4]:
            raise CathError(f"{domain_id}: segment {s!r} is on another entry or chain")
        (a, ai), (b, bi) = _res(str(s.get("start")), domain_id), _res(str(s.get("stop")), domain_id)
        out.append({"start": a, "start_icode": ai, "end": b, "end_icode": bi})
    return {"domain_id": domain_id, "superfamily_id": d["superfamily_id"], "segments": out}


def domain_residues(domain_id):
    """CATH's residue list for a classified domain: (author number, insertion code, seqres, aa).

    Residues with no coordinates come back with author number and insertion code None; the
    residues that have them must number exactly atom_length.
    """
    d = _summary(domain_id)
    res = d.get("residues")
    if not isinstance(res, list) or not res or not isinstance(d.get("atom_length"), int):
        raise CathError(f"{domain_id}: no residue list")
    out = []
    for r in res:
        if not isinstance(r, dict) or not isinstance(r.get("seqres"), int) or not isinstance(r.get("aa"), str):
            raise CathError(f"{domain_id}: malformed residue {r!r}")
        if r.get("pdbres") is None:
            out.append((None, None, r["seqres"], r["aa"]))
        else:
            n, i = _res(str(r["pdbres"]), domain_id)
            out.append((n, i, r["seqres"], r["aa"]))
    observed = [(n, i) for n, i, _, _ in out if n is not None]
    if len(observed) != d["atom_length"]:
        raise CathError(f"{domain_id}: {len(observed)} residues with coordinates, atom_length {d['atom_length']}")
    if len(set(observed)) != len(observed) or any(b[2] <= a[2] for a, b in zip(out, out[1:])):
        raise CathError(f"{domain_id}: residues repeat or are out of order")
    return {"domain_id": domain_id, "superfamily_id": d["superfamily_id"],
            "funfam_number": d.get("funfam_number"), "residues": out}


def funfams(superfamily_id):
    """FunFams of a superfamily. The id form is '<superfamily>/FF/<6-digit number>'.

    The FunFam endpoint answers an unknown superfamily with success and an empty list, so the
    superfamily is confirmed first; only then does [] mean 'no FunFams'.
    """
    if not SUPERFAMILY.match(superfamily_id):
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
    """A FunFam's accession and the CATH version its seed alignment records (exactly one tag)."""
    d = api(f"superfamily/{superfamily_id}/funfam/{number}", superfamily_id)
    aln = d.get("seed_alignment") if isinstance(d, dict) else None
    if not isinstance(aln, str) or not aln.startswith("# STOCKHOLM 1.0"):
        raise CathError(f"{superfamily_id} FunFam {number}: no Stockholm seed alignment")
    acs = re.findall(r"^#=GF AC (\S+)$", aln, re.M)
    vers = re.findall(r"^#=GF DR CATH: (\S+)$", aln, re.M)
    want = f"{superfamily_id}/FF/{int(number):06d}"
    if acs != [want]:
        raise CathError(f"FunFam accession {acs} is not [{want!r}]")
    if len(vers) != 1:
        raise CathError(f"{want}: expected one '#=GF DR CATH:' version tag, found {vers}")
    return {"funfam_id": want, "built_on_cath": vers[0]}
PYEOF
```

## Get the files

The four files total about 67 MB. On 2026-12-15 the server delivered about 200 KB/s, so the
first run took about 6 minutes; later runs verify and read the cache in a few seconds.

```python
import json, os
import cath_helper as c

cath = c.Cath()
for name in c.PINS:
    meta = json.load(open(os.path.join("cath_v4_4_0", name + ".meta.json")))
    print(f"{name:50} {meta['size']:>9} bytes  sha256 {meta['sha256'][:16]}")
print(f"{len(cath.names)} named nodes, {len(cath.domains)} classified domains, "
      f"{len(cath.unclassified)} unclassified, {len(cath.unlisted)} unlisted, {len(cath.by_chain)} chains")
```

Output, 2026-12-15:

```text
cath-names-v4_4_0.txt                                 402564 bytes  sha256 9a7b68548a4b755c
cath-domain-list-v4_4_0.txt                         44606235 bytes  sha256 2f87544bb8844ff3
cath-unclassified-list-v4_4_0.txt                   10307584 bytes  sha256 ebf77aa25c76c3ae
cath-domain-boundaries-seqreschopping-v4_4_0.txt    11777229 bytes  sha256 4201cfe0252a5d6d
8151 named nodes, 601328 classified domains, 139030 unclassified, 52 unlisted, 494057 chains
```

## Domains on a PDB chain

Pass the PDB id and the **author** chain id. Each domain comes back with its id, status and, if
classified, its C.A.T.H code and superfamily name. Then ask the API for each classified domain's
author-numbered boundaries.

```python
import cath_helper as c

cath = c.Cath()

def span(s):
    return f"{s['start']}{s['start_icode'] or ''}-{s['end']}{s['end_icode'] or ''}"

for pdb_id, chain_id in [("1bd7", "A"), ("1a7l", "A"), ("1b7t", "A"), ("1s1a", "A")]:
    for d in cath.chain(pdb_id, chain_id)["domains"]:
        if d["status"] == "classified":
            b = c.domain_boundaries(d["domain_id"])
            if b["superfamily_id"] != d["cath"]:
                raise c.CathError(f"{d['domain_id']}: API and file disagree on the superfamily")
            where = "author " + ", ".join(span(s) for s in b["segments"])
        else:
            where = f"no per-domain boundaries for {d['status']} domains"
        name = d.get("superfamily_name") or ("(no name)" if d["cath"] else "")
        print(f"{d['domain_id']}  {d['status']:12} {d['cath'] or '-':12} {name[:28]:28} {where}")

print(cath.lineage("2.60.40.10"))
for bad in [("9zzz", "A"), ("4v6x", "Ad")]:
    try:
        cath.chain(*bad)
    except c.CathError as e:
        print(type(e).__name__, e)
```

Output, 2026-12-15:

```text
1bd7A01  classified   2.60.20.10   Crystallins                  author 88-172
1bd7A02  classified   2.60.20.10   Crystallins                  author 1-82
1a7lA01  classified   3.40.190.10  Periplasmic binding protein- author 5-111, 260-331
1a7lA02  classified   3.40.190.10  Periplasmic binding protein- author 112-259, 333-383I
1b7tA01  unclassified -                                         no per-domain boundaries for unclassified domains
1b7tA02  classified   2.30.30.360  Myosin S1 fragment, N-termin author 27-78
1b7tA03  unclassified -                                         no per-domain boundaries for unclassified domains
1b7tA04  classified   1.20.58.530  (no name)                    author 462-600, 643-662
1b7tA05  unclassified -                                         no per-domain boundaries for unclassified domains
1s1aA00  unlisted     -                                         no per-domain boundaries for unlisted domains
[('2', 'Mainly Beta'), ('2.60', 'Sandwich'), ('2.60.40', 'Immunoglobulin-like'), ('2.60.40.10', 'Immunoglobulins')]
NotFound 9zzzA has no domain in the CATH v4_4_0 domain list, unclassified list or chopping file
CathError chain 'Ad': CATH chain names hold one character, so a multi-character author chain cannot be in these files
```

`1bd7A01` is author 88–172 and `1bd7A02` is 1–82: domain numbers do not follow residue order.
`1a7lA02` is discontinuous and ends at author residue 383I, an insertion code on a domain
boundary. `1b7tA` has two classified domains among three unclassified ones. `1s1aA00` is in
neither list.

## Residues of a domain

CATH's per-domain residue list, from the API, is the only safe way to say which residues a
domain contains. Each residue comes back as (author number, insertion code, seqres, amino acid).

```python
import cath_helper as c

cath = c.Cath()
r = c.domain_residues("1igtB01")
res = r["residues"]
print(r["domain_id"], r["superfamily_id"], "file says", cath.domains["1igtB01"]["cath"])
print(len(res), "residues; first", res[0], "last", res[-1])
print("inserted residues:", " ".join(f"{n}{i}" for n, i, _, _ in res if i))
r = c.domain_residues("1a7lA02")
print("1a7lA02:", len(r["residues"]), "residues,", sum(1 for x in r["residues"] if x[0] is None), "without coordinates")
```

Output, 2026-12-15:

```text
1igtB01 2.60.40.10 file says 2.60.40.10
119 residues; first (1, None, 1, 'E') last (114, None, 119, 'A')
inserted residues: 52A 82A 82B 82C 100H 100I 100J 100K
1a7lA02: 205 residues, 6 without coordinates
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
- **To UniProt (`uniprot`).** CATH carries no UniProt positions. SIFTS, from PDBe, maps author
  residues to UniProt residue by residue. Map each residue of `domain_residues` through it; do not
  shift a whole range by an offset, because insertions and gaps break the offset.
- **To AlphaFold models (`alphafold`).** These files cover experimental structures only. Domains
  on predicted models come from TED, which classifies them against CATH.
- **Across releases.** Superfamily assignments change between CATH releases. Never mix files or
  API answers from two releases; everything here is v4.4.0.

## Try it

Self-contained: it makes its own directory, writes the helper, downloads the four pinned files
(about 67 MB), and checks durable facts of release v4.4.0 against them and against the API. It
then feeds each guard a stubbed bad reply, download or row, so a broken guard fails here.

Invariants for release v4.4.0:

- 8,151 named nodes; `2.60.40.10` is Immunoglobulins; class 6 is "Special" and node 6.1 does not
  exist;
- 601,328 classified domains, and the `1igtB01` row parses to its exact values; 139,030
  unclassified ids;
- `1b7tA` lists five domains, `02` and `04` classified; 52 domains are in the chopping file only,
  and `1s1aA` comes back as one unlisted domain;
- `1bd7A01` is author 88–172 and `1bd7A02` is 1–82; `1a7lA02` ends at 383I;
- `1igtB01` holds 119 residues from E1 to A114, including 52A and 82C;
- the two FunFams checked record CATH v4.3.

Observed and allowed to move: the number of FunFams in 1.10.8.10 (371 on 2026-12-15; the check
asks for at least 300).

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > cath_helper.py <<'PYEOF'
"""CATH v4.4.0 helper: pinned classification files plus the CATH REST API.

Standard library only. Data: CATH, CC BY 4.0 (Sillitoe et al.). See the skill page.
"""
import hashlib, http.client, json, math, os, re, tempfile, time, urllib.error, urllib.request

RELEASE = "v4_4_0"
FILES = f"https://download.cathdb.info/cath/releases/all-releases/{RELEASE}/cath-classification-data/"
API = f"https://www.cathdb.info/version/{RELEASE}/api/rest/"
UA = "heurekaskills-cath/1.0"

# name: (url, bytes, sha256, minimum rows) measured on 2026-12-15; CATH publishes no checksums.
PINS = {
    "cath-names-v4_4_0.txt": (FILES + "cath-names-v4_4_0.txt", 402564,
        "9a7b68548a4b755ceda673cfcaba3f19733e1d571f6fafca34e54f62675cdd3a", 6000),
    "cath-domain-list-v4_4_0.txt": (FILES + "cath-domain-list-v4_4_0.txt", 44606235,
        "2f87544bb8844ff37ad1d9348dfe0a23a7c9e4837e0d207733935148e088cc81", 600000),
    "cath-unclassified-list-v4_4_0.txt": (FILES + "cath-unclassified-list-v4_4_0.txt", 10307584,
        "ebf77aa25c76c3ae2bed3114437ea73f8cae53de62b374547947ebc8022df2f3", 130000),
    "cath-domain-boundaries-seqreschopping-v4_4_0.txt": (FILES + "cath-domain-boundaries-seqreschopping-v4_4_0.txt",
        11777229, "4201cfe0252a5d6db144f781e30b90a6c0ba7ad6ec860b64b80ec8b41ef80851", 700000),
}


class CathError(Exception):
    """Anything that went wrong; never means 'no data'."""


class NotFound(CathError):
    """The release has no record for this id."""


def _get(url, limit):
    """GET with retries; return (status, content_type, headers, body). Body never exceeds limit."""
    last = None
    for attempt in range(5):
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
                if status == 429 or status >= 500:
                    wait = resp.headers.get("Retry-After")
                    raise CathError(f"{url}: HTTP {status}" + (f" (Retry-After {wait})" if wait else ""))
                return status, ctype, resp.headers, body
        except (http.client.HTTPException, OSError, CathError) as e:
            last = e
            time.sleep(min(60, 5 * 2 ** attempt))
    raise CathError(f"{url}: failed after 5 attempts: {last}")


def _verified_bytes(path, name):
    _, size, sha, _ = PINS[name]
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
    url, size, sha, _ = PINS[name]
    os.makedirs(cache_dir, exist_ok=True)
    path = os.path.join(cache_dir, name)
    meta = path + ".meta.json"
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
    if len(rows) < PINS[name][3]:
        raise CathError(f"{name}: only {len(rows)} rows")
    return rows


NODE = re.compile(r"^[1-9]\d*(\.\d+){0,3}$")
SUPERFAMILY = re.compile(r"^[1-9]\d*\.\d+\.\d+\.\d+$")
DOMAIN = re.compile(r"^[0-9][a-z0-9]{3}[A-Za-z0-9]\d{2}$")
PDBRES = re.compile(r"^(-?\d+)([A-Za-z]?)$")


def _res(tok, where):
    m = PDBRES.match(tok)
    if not m:
        raise CathError(f"{where}: bad PDB residue identifier {tok!r}")
    return int(m.group(1)), m.group(2) or None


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
    """Domain id -> classification. 'cath' is the C.A.T.H superfamily code.

    Resolution 999.000 means NMR and 1000.000 an obsolete PDB entry; both become None with a note.
    Any other value must be a finite positive number of Angstroms.
    """
    out = {}
    for ln in _lines(data, "cath-domain-list-v4_4_0.txt"):
        t = ln.split()
        if len(t) != 12 or not DOMAIN.match(t[0]) or not all(x.isdigit() for x in t[1:11]) \
                or not re.match(r"^\d+\.\d+$", t[11]):
            raise CathError(f"domain list: malformed row {ln!r}")
        res = float(t[11])
        if not math.isfinite(res) or res <= 0:
            raise CathError(f"domain list: resolution {t[11]!r} in {ln!r}")
        if t[0] in out:
            raise CathError(f"domain list: {t[0]} listed twice")
        out[t[0]] = {"cath": ".".join(t[1:5]), "s35": int(t[5]), "s60": int(t[6]), "s95": int(t[7]),
                     "s100": int(t[8]), "s100_count": int(t[9]), "length": int(t[10]),
                     "resolution": None if res in (999.0, 1000.0) else res,
                     "resolution_note": {999.0: "NMR", 1000.0: "obsolete PDB entry"}.get(res)}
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


def parse_chopped_ids(data):
    """Domain ids named in the seqres chopping file (its ranges are CATH's own index, not used)."""
    out = set()
    for ln in _lines(data, "cath-domain-boundaries-seqreschopping-v4_4_0.txt"):
        t = ln.split("\t")
        if len(t) != 2 or not DOMAIN.match(t[0]) or not re.match(r"^\d+-\d+(,\d+-\d+)*$", t[1]):
            raise CathError(f"seqres chopping: malformed row {ln!r}")
        if t[0] in out:
            raise CathError(f"seqres chopping: {t[0]} listed twice")
        out.add(t[0])
    return out


def check_consistency(domains, unclassified):
    """An id in both lists is an error, never one or the other."""
    both = unclassified & set(domains)
    if both:
        raise CathError(f"{len(both)} ids are both classified and unclassified, e.g. {sorted(both)[:3]}")


class Cath:
    """The four pinned v4.4.0 files, each verified against its pin, then parsed once."""

    def __init__(self, cache_dir="cath_v4_4_0"):
        self.names = parse_names(fetch("cath-names-v4_4_0.txt", cache_dir))
        self.domains = parse_domain_list(fetch("cath-domain-list-v4_4_0.txt", cache_dir))
        self.unclassified = parse_unclassified(fetch("cath-unclassified-list-v4_4_0.txt", cache_dir))
        self.chopped = parse_chopped_ids(fetch("cath-domain-boundaries-seqreschopping-v4_4_0.txt", cache_dir))
        check_consistency(self.domains, self.unclassified)
        # 52 v4.4.0 domains (e.g. 1s1aA00, 1ohfA01) are chopped but in neither list.
        self.unlisted = self.chopped - set(self.domains) - self.unclassified
        self.by_chain = {}
        for did in set(self.domains) | self.unclassified | self.chopped:
            self.by_chain.setdefault(did[:5], []).append(did)

    def lineage(self, code):
        """(node, name) for the C, A, T and H levels of a superfamily code such as '2.60.40.10'."""
        if not SUPERFAMILY.match(code):
            raise CathError(f"{code!r} is not a C.A.T.H code")
        parts, out = code.split("."), []
        for k in range(1, 5):
            node = ".".join(parts[:k])
            if node not in self.names:
                raise CathError(f"node {node} missing from the names file")
            out.append((node, self.names[node][1]))
        return out

    def chain(self, pdb_id, chain_id):
        """Domain ids and classification CATH v4.4.0 has for one PDB chain (author chain id).

        Ids come from the domain list, the unclassified list and the seqres chopping file; a domain
        named only in the chopping file comes back with status 'unlisted' and cath None.

        No v4.4.0 file names each domain together with its author-numbered boundaries, so this
        returns ids and classification only; take a classified domain's boundaries from
        domain_boundaries(). The API has no record for unclassified domains.
        """
        if not re.match(r"^[0-9][A-Za-z0-9]{3}$", pdb_id):
            raise CathError(f"{pdb_id!r} is not a 4-character PDB id")
        if not re.match(r"^[A-Za-z0-9]$", chain_id):
            raise CathError(f"chain {chain_id!r}: CATH chain names hold one character, so a "
                            "multi-character author chain cannot be in these files")
        name = pdb_id.lower() + chain_id
        if name not in self.by_chain:
            raise NotFound(f"{name} has no domain in the CATH {RELEASE} domain list, unclassified list or chopping file")
        out = []
        for did in sorted(self.by_chain[name]):
            if did in self.domains:
                d = dict(self.domains[did], domain_id=did, status="classified",
                         superfamily_name=self.names.get(self.domains[did]["cath"], (None, None))[1])
            elif did in self.unclassified:
                d = {"domain_id": did, "status": "unclassified", "cath": None}
            else:
                d = {"domain_id": did, "status": "unlisted", "cath": None,
                     "note": "named only in cath-domain-boundaries-seqreschopping-v4_4_0.txt; in neither list"}
            out.append(d)
        return {"chain": name, "domains": out}

    def members(self, code):
        """Classified domain ids in one superfamily, sorted."""
        if not SUPERFAMILY.match(code):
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
    if status == 400 and obj["success"] is False and set(obj) == {"success", "messages"}:
        msgs = obj["messages"]
        if (isinstance(msgs, list) and len(msgs) == 1 and isinstance(msgs[0], str)
                and re.fullmatch(rf"No object found for id '{re.escape(want_id)}' at /\S+\.pm line \d+\.", msgs[0])):
            raise NotFound(f"CATH {RELEASE} has no record {want_id}")
    if status != 200 or obj["success"] is not True or "data" not in obj:
        raise CathError(f"{path}: HTTP {status}: {str(obj)[:300]}")
    return obj["data"]


def _summary(domain_id):
    if not DOMAIN.match(domain_id):
        raise CathError(f"{domain_id!r} is not a CATH domain id")
    d = api(f"domain_summary/{domain_id}", domain_id)
    if not isinstance(d, dict) or d.get("domain_id") != domain_id:
        raise CathError(f"domain_summary returned {d.get('domain_id') if isinstance(d, dict) else d!r}, not {domain_id}")
    if not isinstance(d.get("superfamily_id"), str) or not SUPERFAMILY.match(d["superfamily_id"]):
        raise CathError(f"{domain_id}: summary has no valid superfamily_id")
    return d


def domain_boundaries(domain_id):
    """Author-numbered segments of a classified domain, from the API's own pdb_segments."""
    d = _summary(domain_id)
    segs = d.get("pdb_segments")
    if not isinstance(segs, list) or not segs:
        raise CathError(f"{domain_id}: no pdb_segments")
    out = []
    for s in segs:
        if not isinstance(s, dict) or s.get("pdb_code") != domain_id[:4] or s.get("chain_code") != domain_id[4]:
            raise CathError(f"{domain_id}: segment {s!r} is on another entry or chain")
        (a, ai), (b, bi) = _res(str(s.get("start")), domain_id), _res(str(s.get("stop")), domain_id)
        out.append({"start": a, "start_icode": ai, "end": b, "end_icode": bi})
    return {"domain_id": domain_id, "superfamily_id": d["superfamily_id"], "segments": out}


def domain_residues(domain_id):
    """CATH's residue list for a classified domain: (author number, insertion code, seqres, aa).

    Residues with no coordinates come back with author number and insertion code None; the
    residues that have them must number exactly atom_length.
    """
    d = _summary(domain_id)
    res = d.get("residues")
    if not isinstance(res, list) or not res or not isinstance(d.get("atom_length"), int):
        raise CathError(f"{domain_id}: no residue list")
    out = []
    for r in res:
        if not isinstance(r, dict) or not isinstance(r.get("seqres"), int) or not isinstance(r.get("aa"), str):
            raise CathError(f"{domain_id}: malformed residue {r!r}")
        if r.get("pdbres") is None:
            out.append((None, None, r["seqres"], r["aa"]))
        else:
            n, i = _res(str(r["pdbres"]), domain_id)
            out.append((n, i, r["seqres"], r["aa"]))
    observed = [(n, i) for n, i, _, _ in out if n is not None]
    if len(observed) != d["atom_length"]:
        raise CathError(f"{domain_id}: {len(observed)} residues with coordinates, atom_length {d['atom_length']}")
    if len(set(observed)) != len(observed) or any(b[2] <= a[2] for a, b in zip(out, out[1:])):
        raise CathError(f"{domain_id}: residues repeat or are out of order")
    return {"domain_id": domain_id, "superfamily_id": d["superfamily_id"],
            "funfam_number": d.get("funfam_number"), "residues": out}


def funfams(superfamily_id):
    """FunFams of a superfamily. The id form is '<superfamily>/FF/<6-digit number>'.

    The FunFam endpoint answers an unknown superfamily with success and an empty list, so the
    superfamily is confirmed first; only then does [] mean 'no FunFams'.
    """
    if not SUPERFAMILY.match(superfamily_id):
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
    """A FunFam's accession and the CATH version its seed alignment records (exactly one tag)."""
    d = api(f"superfamily/{superfamily_id}/funfam/{number}", superfamily_id)
    aln = d.get("seed_alignment") if isinstance(d, dict) else None
    if not isinstance(aln, str) or not aln.startswith("# STOCKHOLM 1.0"):
        raise CathError(f"{superfamily_id} FunFam {number}: no Stockholm seed alignment")
    acs = re.findall(r"^#=GF AC (\S+)$", aln, re.M)
    vers = re.findall(r"^#=GF DR CATH: (\S+)$", aln, re.M)
    want = f"{superfamily_id}/FF/{int(number):06d}"
    if acs != [want]:
        raise CathError(f"FunFam accession {acs} is not [{want!r}]")
    if len(vers) != 1:
        raise CathError(f"{want}: expected one '#=GF DR CATH:' version tag, found {vers}")
    return {"funfam_id": want, "built_on_cath": vers[0]}
PYEOF
cat > tryit.py <<'PYEOF'
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import json, urllib.request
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

# ---- live: the four pinned files (about 67 MB) ----
cath = c.Cath()
ok(len(cath.names) == 8151 and cath.names["2.60.40.10"] == ("4unuA00", "Immunoglobulins"), "names: 8151 nodes, 2.60.40.10 is Immunoglobulins")
ok(cath.names["6"][1] == "Special" and "6.1" not in cath.names, "class 6 is 'Special'; 6.1 (the unclassified placeholder) is not a node")
ok(cath.lineage("2.60.40.10") == [("2", "Mainly Beta"), ("2.60", "Sandwich"), ("2.60.40", "Immunoglobulin-like"), ("2.60.40.10", "Immunoglobulins")],
   "lineage of 2.60.40.10")
ok(len(cath.domains) == 601328 and cath.domains["1igtB01"] == {"cath": "2.60.40.10", "s35": 12, "s60": 8, "s95": 28, "s100": 1,
   "s100_count": 1, "length": 119, "resolution": 2.8, "resolution_note": None}, "domain list: 601,328 domains; the 1igtB01 row parses exactly")
ok(cath.domains["1go5A00"]["resolution"] is None and cath.domains["1go5A00"]["resolution_note"] == "NMR", "999.000 is read as NMR, not a resolution")
ok(len(cath.unclassified) == 139030 and "1b7tA01" in cath.unclassified and "7kfrA00" in cath.unclassified,
   "unclassified list: 139,030 ids, including 7kfrA00 whose columns run together")
ok([(d["domain_id"], d["status"], d["cath"]) for d in cath.chain("1b7t", "A")["domains"]] ==
   [("1b7tA01", "unclassified", None), ("1b7tA02", "classified", "2.30.30.360"), ("1b7tA03", "unclassified", None),
    ("1b7tA04", "classified", "1.20.58.530"), ("1b7tA05", "unclassified", None)], "1b7tA: five domains, two classified")
def domains_of(pdb_id, chain_id):
    try:
        return cath.chain(pdb_id, chain_id)["domains"]
    except c.CathError as e:
        raise SystemExit(f"FAIL: {pdb_id}{chain_id} should be listed: {type(e).__name__}: {e}")
ok(len(cath.unlisted) == 52 and domains_of("1s1a", "A") == [{"domain_id": "1s1aA00", "status": "unlisted", "cath": None,
   "note": "named only in cath-domain-boundaries-seqreschopping-v4_4_0.txt; in neither list"}],
   "52 domains are only in the chopping file; 1s1aA is returned as unlisted, not NotFound")
ok([(d["domain_id"], d["status"]) for d in domains_of("1ohf", "A")] ==
   [("1ohfA01", "unlisted"), ("1ohfA02", "classified"), ("1ohfA03", "classified")], "1ohfA keeps its unlisted domain 01")
raises(c.NotFound, lambda: cath.chain("9zzz", "A"), "a chain in none of the three files is NotFound")
raises(c.CathError, lambda: cath.chain("4v6x", "Ad"), "a two-character chain id is refused")
meta = json.load(open("cath_v4_4_0/cath-names-v4_4_0.txt.meta.json"))
ok(meta["sha256"] == c.PINS["cath-names-v4_4_0.txt"][2] and meta["release"] == "v4_4_0", "sidecar records the pinned sha256 and release")

# ---- live: the REST API ----
seg = lambda d: [(s["start"], s["start_icode"], s["end"], s["end_icode"]) for s in c.domain_boundaries(d)["segments"]]
ok(seg("1bd7A01") == [(88, None, 172, None)] and seg("1bd7A02") == [(1, None, 82, None)],
   "1bd7A01 is author 88-172 and 1bd7A02 is 1-82: domain order is not residue order")
ok(seg("1a7lA02") == [(112, None, 259, None), (333, None, 383, "I")], "1a7lA02 ends at author 383I")
raises(c.NotFound, lambda: c.domain_boundaries("1b7tA01"), "the API has no record for an unclassified domain")
r = c.domain_residues("1igtB01")
ok(len(r["residues"]) == 119 and r["residues"][0] == (1, None, 1, "E") and r["residues"][-1] == (114, None, 119, "A")
   and r["superfamily_id"] == "2.60.40.10", "1igtB01: author 1-114, 119 residues, first E1 and last A114")
ok((52, "A", 53, "N") in r["residues"] and (82, "C", 86, "L") in r["residues"], "1igtB01 includes inserted residues 52A and 82C")
r = c.domain_residues("1a7lA02")
ok(len(r["residues"]) == 205 and sum(1 for x in r["residues"] if x[0] is None) == 6, "1a7lA02: 205 residues, 6 without coordinates")
raises(c.NotFound, lambda: c.domain_residues("9zzzA01"), "an unknown domain is NotFound")
ff = c.funfams("1.10.8.10")
ok(len(ff) >= 300 and ff[0]["funfam_id"] == "1.10.8.10/FF/000001", "1.10.8.10 lists FunFams starting at 1.10.8.10/FF/000001")
ok(c.funfam_built_on("1.10.8.10", 1)["built_on_cath"] == "v4.3" and c.funfam_built_on("2.60.40.10", 1129)["built_on_cath"] == "v4.3",
   "the two FunFams checked record CATH v4.3 in their seed alignments")
raises(c.NotFound, lambda: c.funfams("9.99.99.99"), "an unknown superfamily is NotFound, not an empty FunFam list")

# ---- stubbed failures ----
real_get = c._get
def stub(status, body, ctype="application/json"):
    c._get = lambda url, limit: (status, ctype, {}, body if isinstance(body, bytes) else json.dumps(body).encode())
def summary(**kw):
    base = {"domain_id": "1abcA01", "superfamily_id": "1.10.8.10", "atom_length": 1,
            "residues": [{"pdbres": "1", "seqres": 1, "aa": "A"}],
            "pdb_segments": [{"pdb_code": "1abc", "chain_code": "A", "start": "1", "stop": "9"}]}
    base.update(kw)
    stub(200, {"success": True, "data": base})
try:
    stub(200, {"success": True, "data": {"cath_id": "1.10.8.10"}}, "text/html")
    raises(c.CathError, lambda: c.api("superfamily/1.10.8.10", "1.10.8.10"), "JSON served as text/html is refused")
    stub(404, b"<html>Page not found</html>", "text/html")
    raises(c.CathError, lambda: c.api("domain_summary/1abcA01", "1abcA01"), "an HTML 404 is an error, not NotFound")
    stub(400, {"success": False, "messages": ["No object found for id '2abcA01' at /x/y.pm line 1."]})
    raises(c.CathError, lambda: c.api("domain_summary/1abcA01", "1abcA01"), "a not-found reply naming another id is an error")
    stub(400, {"success": False, "messages": ["No object found for id '1abcA01' because the backend timed out"]})
    raises(c.CathError, lambda: c.api("domain_summary/1abcA01", "1abcA01"), "a not-found prefix with another message is an error")
    stub(200, {"success": False, "data": []})
    raises(c.CathError, lambda: c.api("superfamily/1.10.8.10", "1.10.8.10"), "success false is an error")
    stub(200, b'{"success": true, "success": true, "data": {}}')
    raises(c.CathError, lambda: c.api("superfamily/1.10.8.10", "1.10.8.10"), "duplicate JSON keys are an error")
    stub(200, b'{"success": true, "data": {"x": NaN}}')
    raises(c.CathError, lambda: c.api("superfamily/1.10.8.10", "1.10.8.10"), "NaN in JSON is an error")
    summary(domain_id="1abcA02")
    raises(c.CathError, lambda: c.domain_residues("1abcA01"), "a summary for another domain is an error")
    summary(superfamily_id=None)
    raises(c.CathError, lambda: c.domain_residues("1abcA01"), "a summary without a superfamily is an error")
    summary(pdb_segments=[{"pdb_code": "1abc", "chain_code": "B", "start": "1", "stop": "9"}])
    raises(c.CathError, lambda: c.domain_boundaries("1abcA01"), "a boundary segment on another chain is an error")
    summary(pdb_segments=[{"pdb_code": "1abc", "chain_code": "A", "start": "1", "stop": "9?"}])
    raises(c.CathError, lambda: c.domain_boundaries("1abcA01"), "a malformed boundary residue is an error")
    summary(atom_length=2, residues=[{"pdbres": "2", "seqres": 2, "aa": "A"}, {"pdbres": "1", "seqres": 1, "aa": "A"}])
    raises(c.CathError, lambda: c.domain_residues("1abcA01"), "residues out of order are an error")
    summary(atom_length=2, residues=[{"pdbres": "1", "seqres": 1, "aa": "A"}, {"pdbres": "1", "seqres": 2, "aa": "A"}])
    raises(c.CathError, lambda: c.domain_residues("1abcA01"), "a repeated residue is an error")
    summary(residues=[{"pdbres": "1?", "seqres": 1, "aa": "A"}])
    raises(c.CathError, lambda: c.domain_residues("1abcA01"), "a malformed residue number is an error")
    summary(atom_length=3)
    raises(c.CathError, lambda: c.domain_residues("1abcA01"), "fewer residues with coordinates than atom_length is an error")
    seq = []
    def queue(*replies):
        seq[:] = list(replies)
        c._get = lambda url, limit: (lambda st, b: (st, "application/json", {}, json.dumps(b).encode()))(*seq.pop(0))
    queue((200, {"success": True, "data": {"cath_id": "1.10.8.10"}}),
          (200, {"success": True, "data": [{"superfamily_id": "1.10.8.20", "funfam_number": "1", "num_members_in_funfam": "5"}]}))
    raises(c.CathError, lambda: c.funfams("1.10.8.10"), "a FunFam row for another superfamily is an error")
    row = {"superfamily_id": "1.10.8.10", "funfam_number": "1", "num_members_in_funfam": "5"}
    queue((200, {"success": True, "data": {"cath_id": "1.10.8.10"}}), (200, {"success": True, "data": [row, row]}))
    raises(c.CathError, lambda: c.funfams("1.10.8.10"), "a FunFam listed twice is an error")
    queue((200, {"success": True, "data": {"cath_id": "1.10.8.10"}}), (200, {"success": True, "data": ["x"]}))
    raises(c.CathError, lambda: c.funfams("1.10.8.10"), "a FunFam row that is not a record is an error")
    queue((200, {"success": True, "data": {"cath_id": "1.10.8.11"}}))
    raises(c.CathError, lambda: c.funfams("1.10.8.10"), "a superfamily record for another id is an error")
    aln = "# STOCKHOLM 1.0\n#=GF AC 1.10.8.10/FF/000001\n"
    stub(200, {"success": True, "data": {"seed_alignment": aln.replace("000001", "000002") + "#=GF DR CATH: v4.3\n"}})
    raises(c.CathError, lambda: c.funfam_built_on("1.10.8.10", 1), "a seed alignment for another FunFam is an error")
    stub(200, {"success": True, "data": {"seed_alignment": aln}})
    raises(c.CathError, lambda: c.funfam_built_on("1.10.8.10", 1), "a seed alignment with no CATH version is an error")
    stub(200, {"success": True, "data": {"seed_alignment": aln + "#=GF DR CATH: v4.3\n#=GF DR CATH: v4.4\n"}})
    raises(c.CathError, lambda: c.funfam_built_on("1.10.8.10", 1), "a seed alignment with two CATH versions is an error")
    # downloads: a damaged cache is replaced; bytes that fail the pin never replace a good file
    good = open("cath_v4_4_0/cath-names-v4_4_0.txt", "rb").read()
    open("cath_v4_4_0/cath-names-v4_4_0.txt", "wb").write(good[:-1] + b"!")
    stub(200, good, "text/plain")
    ok(c.fetch("cath-names-v4_4_0.txt") == good and open("cath_v4_4_0/cath-names-v4_4_0.txt", "rb").read() == good,
       "a damaged cached file is downloaded again and replaced")
    url, size, _, rows = c.PINS["cath-names-v4_4_0.txt"]
    c.PINS["cath-names-v4_4_0.txt"] = (url, size, "0" * 64, rows)
    raises(c.CathError, lambda: c.fetch("cath-names-v4_4_0.txt"), "a download that fails its sha256 pin is refused")
    ok(open("cath_v4_4_0/cath-names-v4_4_0.txt", "rb").read() == good, "the cached file is untouched after a refused download")
finally:
    c._get = real_get

# transport: a short body and a lasting HTTP 429 are retried, then refused
class Reply:
    def __init__(self, status, body, length):
        self.status, self.left = status, [body]
        self.headers = {"Content-Type": "text/plain", "Content-Length": str(length)}
    def read(self, n): return self.left.pop() if self.left else b""
    def __enter__(self): return self
    def __exit__(self, *a): return False
real_open, real_sleep = urllib.request.urlopen, c.time.sleep
c.time.sleep = lambda s: None
try:
    urllib.request.urlopen = lambda req, timeout: Reply(200, b"abc", 10)
    raises(c.CathError, lambda: c._get("https://example.invalid/x", 100), "a short body is refused after retries")
    urllib.request.urlopen = lambda req, timeout: Reply(429, b"slow down", 9)
    raises(c.CathError, lambda: c._get("https://example.invalid/x", 100), "a lasting HTTP 429 is refused after retries")
finally:
    urllib.request.urlopen, c.time.sleep = real_open, real_sleep

# parsers
HDR = "# CATH VERSION: v4.4.0\n"
for name in c.PINS:
    url, size, sha, _ = c.PINS[name]
    c.PINS[name] = (url, size, sha, 1)
raises(c.CathError, lambda: c.parse_names(b"# CATH VERSION: v4.3.0\n1    1oaiA00    :Mainly Alpha\n"), "a file from another release is refused")
raises(c.CathError, lambda: c.parse_names((HDR + "1    1oaiA00    :Mainly Alpha\n1    1oaiA00    :Again\n").encode()), "a node listed twice is refused")
raises(c.CathError, lambda: c.parse_names((HDR + "1    1oai    :Mainly Alpha\n").encode()), "a malformed representative is refused")
row = "1igtB01     2    60    40    10    12     8    28     1     1   119 "
ok(c.parse_domain_list((HDR + row + "2.800\n").encode())["1igtB01"]["resolution"] == 2.8, "a domain-list row parses")
raises(c.CathError, lambda: c.parse_domain_list((HDR + row + "2.800 9\n").encode()), "a domain-list row with 13 columns is refused")
raises(c.CathError, lambda: c.parse_domain_list((HDR + row + "0.000\n").encode()), "a zero resolution is refused")
raises(c.CathError, lambda: c.parse_domain_list((HDR + row + "nan\n").encode()), "a NaN resolution is refused")
raises(c.CathError, lambda: c.parse_domain_list((HDR + row + "2.8A\n").encode()), "a non-numeric resolution is refused")
raises(c.CathError, lambda: c.parse_domain_list((HDR + row + "9" * 400 + ".000\n").encode()), "a resolution too large to be finite is refused")
raises(c.CathError, lambda: c.parse_domain_list((HDR + row + "2.800\n" + row + "2.800\n").encode()), "a domain listed twice is refused")
ok(c.parse_unclassified((HDR + "7kfrA00     6     1     1     1     1     1     1     1100000   521 1.560\n").encode()) == {"7kfrA00"},
   "an unclassified row with run-together columns parses")
raises(c.CathError, lambda: c.parse_unclassified((HDR + "1apyA00     1    10     8    10     1     1     1     1     1   161 2.000\n").encode()),
       "an unclassified row without the 6.1.1.1 placeholder is refused")
ok(c.parse_chopped_ids(b"1s1aA00\t1-241\n1ohfA01\t61-116,545-561,1-1\n") == {"1s1aA00", "1ohfA01"}, "chopping-file rows parse to their ids")
raises(c.CathError, lambda: c.parse_chopped_ids(b"1abcA01\t1-10,5\n"), "a malformed chopping range is refused")
raises(c.CathError, lambda: c.parse_chopped_ids(b"1abcA01\t1-10\n1abcA01\t1-10\n"), "a chopped domain listed twice is refused")
raises(c.CathError, lambda: c.check_consistency({"1abcA01": {"cath": "1.10.8.10"}}, {"1abcA01"}), "an id in both lists is refused")
name = "cath-names-v4_4_0.txt"
url, size, sha, _ = c.PINS[name]
c.PINS[name] = (url, size, sha, 2)
raises(c.CathError, lambda: c.parse_names((HDR + "1    1oaiA00    :Mainly Alpha\n").encode()), "a file with too few rows is refused")
print("all checks passed")
PYEOF
python3 -I tryit.py
```

Expect 66 `ok` lines ending in `all checks passed`. On 2026-12-15 the run took about 5 minutes, most of it downloading. I broke each of the helper's 38 guards one at a time, and Try it fails for every one at the check written for that guard.

## Sources

- CATH data and licence: https://www.cathdb.info/wiki?id=data:index
- Release files and format READMEs: https://download.cathdb.info/cath/releases/all-releases/v4_4_0/
- CATH REST API: https://www.cathdb.info/version/v4_4_0/api/rest/
- Waman VP et al. (2025) CATH v4.4: major expansion of CATH by experimental and predicted
  structural data. *Nucleic Acids Research* 53:D348–D355. doi:10.1093/nar/gkae1087. PMID 39565206.
- Edmunds NS et al. (2026) CATH and TED in 2026: expansion in the number and diversity of CATH
  superfamilies. *Nucleic Acids Research* gkag1208. doi:10.1093/nar/gkag1208. PMID 43016063.
