---
name: silva
description: Use the SILVA rRNA reference taxonomy (CC BY 4.0) — the taxonomic path and rank of a SILVA taxon, the lineage of a 16S/18S reference sequence by its accession.start.stop id, and SSU 144 or LSU 138.2 taxonomy files pinned and MD5-checked — and how SILVA taxonomy differs from NCBI and GTDB
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, microbiology, taxonomy, metagenomics, rrna]
covers: [silva, silva taxonomy, 16s rrna, 18s rrna, 23s rrna, 28s rrna, ssu, lsu, small subunit, large subunit, ribosomal rna, rrna reference, ssu ref nr99, nr99, ssu ref, ssu parc, amplicon classification, 16s amplicon, reference database, taxonomic path, taxmap, acc_taxid, silva release 144, silva 138.2, dsmz, qiime reference, dada2 reference, digital sequence information, dsi, cali fund]
papers: [PMID:23193283, PMID:24293649]
access: [open]
datasets: [https://www.arb-silva.de/fileadmin/silva_databases/release_144/Exports/taxonomy/tax_slv_ssu_144.txt.gz, https://www.arb-silva.de/fileadmin/silva_databases/release_144/Exports/taxonomy/tax_slv_ssu_144.txt.gz.md5, https://www.arb-silva.de/fileadmin/silva_databases/release_138.2/Exports/taxonomy/tax_slv_lsu_138.2.txt.gz, https://www.arb-silva.de/fileadmin/silva_databases/release_138.2/Exports/taxonomy/tax_slv_lsu_138.2.txt.gz.md5, https://www.arb-silva.de/fileadmin/silva_databases/release_144/Exports/taxonomy/tax_slv_ssu_144.acc_taxid.gz, https://www.arb-silva.de/fileadmin/silva_databases/release_144/Exports/taxonomy/tax_slv_ssu_144.acc_taxid.gz.md5]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: SILVA SSU release 144 (August 26, 2026) and LSU release 138.2 export files, pinned by size, MD5 and SHA-256 / Python 3.14.6 standard library / macOS
  executed: 5
  unverified: 0
---

# SILVA — curated rRNA sequences and taxonomy

SILVA (DSMZ and MPI Bremen) is the reference set of quality-checked small-subunit (16S/18S,
**SSU**) and large-subunit (23S/28S, **LSU**) ribosomal RNA sequences for Bacteria, Archaea and
Eukarya, each placed on a curated SILVA taxonomy. It is the default reference for classifying
16S/18S amplicons. Everything SILVA offers for download is **CC BY 4.0**, for academic and
commercial use; when you share the material, credit SILVA and link the licence. Separately,
SILVA's terms say the data accessed through the database "may be subject to benefit-sharing
obligations" from the use of **Digital Sequence Information** under the UN Convention on
Biological Diversity, including Cali Fund contributions from commercial users.
No account or key is needed.

This skill works from SILVA's pinned release files, not a live API:

- **The taxonomy:** every taxon's full path, rank and numeric id, for SSU release **144**
  (August 26, 2026) and LSU release **138.2** (LSU was not re-released with 144).
- **Sequence ids to taxa:** which taxon each SSU Ref NR99 sequence is assigned to, by its
  `accession.start.stop` id.
- **Verified downloads:** each file is checked against its pinned size, SILVA's own MD5 and a
  SHA-256 before a line of it is read.

Next to the registry's neighbours: `gtdb` gives a genome-based taxonomy for Bacteria and
Archaea, `mgnify` gives taxonomy already assigned to metagenomes, `ena` and `ncbi-datasets`
give a sequence's own INSDC record and NCBI taxonomy, and `rnacentral` imports SILVA among many
other rRNA sources. SILVA is the one to use when you need the reference taxonomy a 16S/18S
classifier was trained on.

## Terms of use

From SILVA's licence page (checked 2026-12-15, https://www.arb-silva.de/silva-license-information/):

> The SILVA databases, its taxonomy, and all files provided for download are licensed under
> Create Commons Attribution 4.0 (CC-BY 4.0). All data is freely available for academic and
> commercial use as long as SILVA is credited as original author and a link to the full
> license is provided.

And, on the same page, under "Terms of use":

> The data accessed through this database may be subject to benefit-sharing obligations from
> the use of Digital Sequence Information (DSI) arising from the UN Convention on Biological
> Diversity (CBD)’s multilateral mechanism, including monetary contributions to the Cali Fund
> from commercial users.

The CC BY licence and the DSI notice are separate. The licence's conditions apply when you
share the material: credit SILVA (cite Quast et al. 2013 and Yilmaz et al. 2014), link the
licence, and say what you changed. The DSI notice covers the data accessed through the
database, and any obligation arises from the use of DSI; SILVA links the CBD's guide for
databases (https://www.cbd.int/califund/guides/guide%20for%20database.pdf). A commercial user
should read that guide; this skill does not decide whether it applies.

## The data model

**Releases.** SILVA releases are numbered (138.1, 138.2, 144). Each lives in its own folder,
`release_<N>/Exports/`, and every file there has a matching `.md5`. The `current/` folder moves
with each release, so this skill never uses it. SSU 144 re-annotated all prokaryotic taxonomy
from LPSN and introduced **kingdoms** (Pseudomonadati, Bacillati and so on) between domain and
phylum, so a 144 path and a 138.2 path for the same organism differ. Never mix releases.

**SSU and LSU are separate taxonomies.** They have their own files and their own numeric ids;
SILVA's README says the ids "do not match". Taxid 65376 is Escherichia-Shigella in SSU 144 and is
not an id at all in LSU 138.2.

**Datasets inside a release.** Parc is every sequence that passed quality checks (15,439,037
SSU in 144); Ref is the near-full-length subset (9,183,096); **Ref NR99** clusters Ref at 99%
identity (905,628). Classifiers are usually trained on NR99. The `acc_taxid` file used here
covers NR99 only, so a sequence that is in Ref or Parc but not NR99 is not in it.

**Taxonomy file** (`tax_slv_ssu_144.txt`), one row per taxon, five tab-separated fields:

| Field | Meaning |
|---|---|
| path | full path ending in `;`, e.g. `Bacteria;Pseudomonadati;…;Pseudomonas;` |
| taxid | numeric id, stable across releases where the taxon is unchanged |
| rank | `domain`, `kingdom`, `phylum`, `class`, `order`, `family`, `genus`, and others such as `superorder` or `major_clade` |
| remark | empty, `a` (environmental: no cultivated sequence in the taxon) or `w` (scheduled for revision) |
| release | the release in which this path appeared; empty on the three domain rows |

**Sequence ids.** A SILVA sequence id is `<INSDC accession>.<start>.<stop>`, the rRNA region
within the INSDC entry, e.g. `HG374866.9.1343`. One INSDC entry (a genome) can contain several
rRNA regions with different ids, and SILVA may place them in different taxa.

**Traps measured on 2026-12-15:**

- **Paths end at different ranks.** The deepest rank a sequence is assigned to is a genus for
  671,063 NR99 sequences, but a superorder for 122,874 (mostly eukaryotes), an order for 53,787
  and a class for 23,176. Never assume seven ranks.
- **Names repeat.** A path is unique; a name is not. LSU 138.2 lists Escherichia-Shigella twice,
  under Proteobacteria (taxid 28078, from 138.1) and under Pseudomonadota (39766, from 138.2).
  Look taxa up by path or taxid; `named()` returns every match.
- **`--other` taxa.** 808 SSU 144 taxa are named with the suffix `--other`, SILVA's mark for a
  clade that does not contain the nomenclatural type. They are real taxa, not errors.
- **FASTA headers carry the source organism after the path.** In the NR99 FASTA, the header
  `>HG374866.9.1343 Bacteria;…;Pseudomonas;Rhizoctonia solani` is a *Pseudomonas* 16S in an
  INSDC entry submitted as the fungus *Rhizoctonia solani*. The last field is the entry's
  organism name, not a rank, and the sequences are written in RNA (`U`).
- **The server sometimes stops early.** One 16 MB download ended 155 KB short with no error;
  the helper compares every byte count with the pin and starts again.

**SILVA, NCBI and GTDB taxonomies.** SILVA's taxonomy is built on a phylogenetic tree of rRNA
genes, with names from LPSN for prokaryotes (since 144, with GTDB consulted). The NCBI taxonomy
is the name attached to each INSDC record, curated by NCBI; it is not rRNA-based, and these
SILVA exports carry no NCBI mapping (get an accession's NCBI taxon from `ena` or
`ncbi-datasets`). GTDB (`gtdb`) classifies whole genomes, Bacteria and Archaea only, and its
names often differ from SILVA's. Amplicon pipelines can be trained on a GTDB-derived 16S
reference instead of SILVA; whichever you use, report it with its release, because the same
reads get different names under each.

## Look up taxa

Write the helper once (Python standard library only). It loads a pinned file from a local
cache or downloads it, and refuses it unless the size, MD5 and SHA-256 all match the pin and
the gzip stream is intact. `Taxonomy(key)` and `acc_taxid(tax)` load the file pinned for that
subunit and release themselves, so bytes from one file can never be parsed as another.
Sequence ids are kept exactly as written; zero-padded coordinates are refused. A failure raises `SilvaError` and is never reported as "not found";
`NotFound` means only that the id is not in that pinned file. The parsers check every row: five
fields, a well-formed path, a numeric id, a known remark, no duplicates, a parent row for every
path, and the pinned row count.

```bash
(set -o noclobber; cat > silva.py <<'PYEOF'
"""SILVA rRNA taxonomy: pinned release files, verified before use.

Standard library only. Every file is pinned by size, md5 (SILVA's own) and sha256;
nothing is parsed until the exact bytes have matched all three.
"""
import gzip, hashlib, json, os, re, tempfile, zlib, urllib.request, urllib.error, http.client

BASE = "https://www.arb-silva.de/fileadmin/silva_databases"
UA = "heurekaskills-silva/1.0 (+https://github.com/heurekalabsco/heurekaskills)"
PINS = {
    ("ssu", "144", "taxonomy"): dict(
        path="release_144/Exports/taxonomy/tax_slv_ssu_144.txt.gz", size=133183,
        md5="61cebfb9ab82d3b81e506a2e247e6aad",
        sha256="88a4123775689299e5f14f8aa1da0a581519f3b3a5240c9233e7999651b0c74a", rows=12405),
    ("lsu", "138.2", "taxonomy"): dict(
        path="release_138.2/Exports/taxonomy/tax_slv_lsu_138.2.txt.gz", size=95209,
        md5="84e26437303aee4ffa7c4207fc0d9639",
        sha256="4e493930de850abf835240fa068bc0c1cf0a3c9db069436943127db69f79c4dd", rows=8789),
    ("ssu", "144", "acc_taxid"): dict(
        path="release_144/Exports/taxonomy/tax_slv_ssu_144.acc_taxid.gz", size=6952038,
        md5="1e03eb3a557671d5718a43b8fd6da20a",
        sha256="e67595ea5b4aedbddf9babd14c7d8dd93d4e0c363ef53e6aadf93e00117320cd", rows=905628),
}
GZIP_TYPES = {"application/gzip", "application/x-gzip", "application/octet-stream"}


class SilvaError(Exception):
    """A download, pin or format failure. Never means 'not found'."""


class NotFound(SilvaError):
    """The id or path is not in the pinned file (a fact about that file only)."""


def _open(url, timeout=120):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "identity"})
    try:
        return urllib.request.urlopen(req, timeout=timeout)
    except urllib.error.HTTPError as e:
        raise SilvaError(f"HTTP {e.code} for {url}") from None
    except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
        raise SilvaError(f"request failed for {url}: {e}") from None


def _check(data, pin):
    if len(data) != pin["size"]:
        raise SilvaError(f"size {len(data)} != pinned {pin['size']}")
    if hashlib.md5(data).hexdigest() != pin["md5"]:
        raise SilvaError("md5 does not match the pin")
    if hashlib.sha256(data).hexdigest() != pin["sha256"]:
        raise SilvaError("sha256 does not match the pin")
    try:
        gzip.decompress(data)          # full read: checks the gzip CRC and length trailer
    except (OSError, EOFError, zlib.error) as e:
        raise SilvaError(f"gzip damaged: {e}") from None


def published_md5(key):
    """SILVA's own .md5 file for a pinned file; raise if it disagrees with the pin."""
    pin = PINS[key]
    url = f"{BASE}/{pin['path']}.md5"
    try:
        with _open(url, timeout=60) as r:
            if r.status != 200:
                raise SilvaError(f"HTTP {r.status} for {url}")
            clen = r.headers.get("Content-Length")
            body = r.read(4097)                 # to EOF, bounded
    except (http.client.HTTPException, OSError) as e:
        raise SilvaError(f"md5 file transfer failed: {e}") from None
    if len(body) > 4096:
        raise SilvaError("md5 file is unexpectedly large")
    if clen is None or not clen.isdigit() or int(clen) != len(body):
        raise SilvaError(f"md5 file is {len(body)} bytes, Content-Length {clen}")
    m = re.fullmatch(rb"([0-9a-f]{32}) [ *]?(\S+)\s*", body)
    if not m or m.group(2).decode() != os.path.basename(pin["path"]):
        raise SilvaError(f"unexpected md5 file: {body[:80]!r}")
    if m.group(1).decode() != pin["md5"]:
        raise SilvaError("SILVA's published md5 differs from the pin: the file was re-uploaded")
    return pin["md5"]


def _download(pin, url, tries=3):
    last = None
    for _ in range(tries):
        try:
            with _open(url) as r:
                ctype = (r.headers.get("Content-Type") or "").split(";")[0].strip().lower()
                if r.status != 200 or ctype not in GZIP_TYPES:
                    raise SilvaError(f"HTTP {r.status} {ctype or 'no content-type'} for {url}")
                clen = r.headers.get("Content-Length")
                if clen is None or not clen.isdigit() or int(clen) != pin["size"]:
                    raise SilvaError(f"Content-Length {clen} != pinned {pin['size']}")
                chunks, got = [], 0
                while got <= pin["size"]:
                    b = r.read(min(1 << 20, pin["size"] + 1 - got))
                    if not b:
                        break
                    chunks.append(b); got += len(b)
            data = b"".join(chunks)
            if len(data) < pin["size"]:
                last = SilvaError(f"short read: {len(data)} of {pin['size']} bytes")
                continue                     # SILVA's server sometimes ends early; start again
            _check(data, pin)
            return data
        except (http.client.HTTPException, OSError) as e:
            last = SilvaError(f"transfer failed: {e}")
    raise last


def _write(path, data):
    d = os.path.dirname(path) or "."
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".part-")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data); f.flush(); os.fsync(f.fileno())
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise


def load(key, dest="silva_files"):
    """Return the verified bytes of a pinned file, from cache or a fresh download."""
    try:
        return _load(key, dest)
    except OSError as e:                        # e.g. an unwritable cache directory
        raise SilvaError(f"cache error for {key}: {e}") from None


def _load(key, dest):
    if key not in PINS:
        raise SilvaError(f"no pin for {key}; pinned: {sorted(PINS)}")
    pin = PINS[key]
    url = f"{BASE}/{pin['path']}"
    os.makedirs(dest, exist_ok=True)
    path = os.path.join(dest, os.path.basename(pin["path"]))
    if os.path.exists(path):
        with open(path, "rb") as f:
            data = f.read(pin["size"] + 1)      # read once; verify and parse these bytes
        try:
            _check(data, pin)
        except SilvaError:
            data = None                         # corrupt cache: fetch again, replace only when verified
        if data is not None:
            _sidecar(path, pin, url)
            return data
    data = _download(pin, url)
    _write(path, data)
    _sidecar(path, pin, url)
    return data


def _sidecar(path, pin, url):
    meta = {"url": url, "size": pin["size"], "md5": pin["md5"], "sha256": pin["sha256"]}
    side = path + ".json"
    try:
        with open(side) as f:
            if json.load(f) == meta:
                return
    except (OSError, ValueError):
        pass
    _write(side, json.dumps(meta, indent=1).encode())


PATH_RE = re.compile(r"[^;\t\r\n]+(?:;[^;\t\r\n]+)*;")
ACC_RE = re.compile(r"([A-Za-z0-9_]+\.([1-9][0-9]*)\.([1-9][0-9]*))\t([1-9][0-9]*)")


def _taxid(x):
    """A taxid as an int: an int above 0, or a decimal string such as '66046' read from a TSV."""
    if type(x) is int and x > 0:
        return x
    if type(x) is str and re.fullmatch(r"[1-9][0-9]*", x):
        return int(x)
    raise ValueError(f"not a taxid: {x!r}")


class Taxonomy:
    """tax_slv_[ls]su_<release>.txt: one row per taxon path.

    Taxonomy(key) loads and verifies the pinned file for that key itself, so the bytes
    always belong to the subunit and release the key names.
    """

    def __init__(self, key, dest="silva_files"):
        if key not in PINS or key[2] != "taxonomy":
            raise SilvaError(f"not a pinned taxonomy: {key}")
        self._parse(key, load(key, dest))

    @classmethod
    def _from_bytes(cls, key, data):            # for tests with stub data only
        t = cls.__new__(cls); t._parse(key, data); return t

    def _parse(self, key, data):
        self.key = key
        self.by_id, self.by_path = {}, {}
        try:
            text = gzip.decompress(data).decode("utf-8")
        except (OSError, EOFError, zlib.error, UnicodeDecodeError) as e:
            raise SilvaError(f"cannot read {key}: {e}") from None
        lines = text.split("\n")
        if lines[-1] != "":
            raise SilvaError("file does not end with a newline (truncated?)")
        for n, line in enumerate(lines[:-1], 1):
            f = line.split("\t")
            if len(f) != 5:
                raise SilvaError(f"line {n}: {len(f)} fields, expected 5")
            p, tid, rank, remark, rel = f
            if not PATH_RE.fullmatch(p):
                raise SilvaError(f"line {n}: malformed path {p!r}")
            if not tid.isascii() or not tid.isdigit():
                raise SilvaError(f"line {n}: malformed taxid {tid!r}")
            if not re.fullmatch(r"[a-z_]+", rank):
                raise SilvaError(f"line {n}: malformed rank {rank!r}")
            if remark not in ("", "a", "w"):
                raise SilvaError(f"line {n}: unknown remark {remark!r}")
            if rel and not re.fullmatch(r"[0-9]+(?:\.[0-9]+)?", rel):
                raise SilvaError(f"line {n}: malformed release {rel!r}")
            tid = int(tid)
            if tid in self.by_id or p in self.by_path:
                raise SilvaError(f"line {n}: duplicate taxid or path")
            row = {"path": p, "taxid": tid, "rank": rank,
                   "environmental": remark == "a", "under_revision": remark == "w",
                   "since_release": rel or None}
            self.by_id[tid] = row
            self.by_path[p] = row
        if len(self.by_id) != PINS[key]["rows"]:
            raise SilvaError(f"{len(self.by_id)} rows, pinned {PINS[key]['rows']}")
        for p in self.by_path:
            segs = p[:-1].split(";")
            for i in range(1, len(segs)):
                if ";".join(segs[:i]) + ";" not in self.by_path:
                    raise SilvaError(f"{p!r} has no parent row")

    def taxon(self, taxid=None, path=None):
        if (taxid is None) == (path is None):
            raise ValueError("give exactly one of taxid or path")
        if path is None:
            taxid = _taxid(taxid)
        row = self.by_id.get(taxid) if path is None else self.by_path.get(path)
        if row is None:
            raise NotFound(f"{taxid if path is None else path!r} is not in {self.key}")
        return row

    def lineage(self, taxid):
        """[(rank, name, taxid), ...] from domain down to this taxon."""
        segs = self.taxon(taxid=_taxid(taxid))["path"][:-1].split(";")
        out = []
        for i in range(1, len(segs) + 1):
            r = self.by_path[";".join(segs[:i]) + ";"]
            out.append((r["rank"], segs[i - 1], r["taxid"]))
        return out

    def named(self, name):
        """Every taxon whose last segment is exactly `name` (names are not unique)."""
        return [r for p, r in self.by_path.items() if p[:-1].split(";")[-1] == name]


def acc_taxid(tax, dest="silva_files", _data=None):
    """tax_slv_ssu_<release>.acc_taxid: SSU Ref NR99 sequence id -> taxid. Returns a dict.

    Loads and verifies the map pinned for the taxonomy's own subunit and release.
    Keys are the ids exactly as written in the file.
    """
    key = (tax.key[0], tax.key[1], "acc_taxid")
    if key not in PINS:
        raise SilvaError(f"no pinned sequence-id map for {tax.key[:2]}")
    data = load(key, dest) if _data is None else _data
    try:
        text = gzip.decompress(data).decode("ascii")
    except (OSError, EOFError, zlib.error, UnicodeDecodeError) as e:
        raise SilvaError(f"cannot read {key}: {e}") from None
    lines = text.split("\n")
    if lines[-1] != "":
        raise SilvaError("file does not end with a newline (truncated?)")
    out = {}
    for n, line in enumerate(lines[:-1], 1):
        m = ACC_RE.fullmatch(line)
        if not m:
            raise SilvaError(f"line {n}: malformed row {line[:60]!r}")
        sid, start, stop, tid = m.group(1), int(m.group(2)), int(m.group(3)), int(m.group(4))
        if stop < start:
            raise SilvaError(f"line {n}: bad region {start}..{stop}")
        if sid in out:
            raise SilvaError(f"line {n}: duplicate id {sid}")
        if tid not in tax.by_id:
            raise SilvaError(f"line {n}: taxid {tid} is not in {tax.key}")
        out[sid] = tid
    if len(out) != PINS[key]["rows"]:
        raise SilvaError(f"{len(out)} rows, pinned {PINS[key]['rows']}")
    return out
PYEOF
) && python3 -c "import silva; print('silva.py ready:', len(silva.PINS), 'pinned files')"
```

The lineage of a taxon, ranks included:

```python
import collections, silva
SSU = ("ssu", "144", "taxonomy")
ssu = silva.Taxonomy(SSU)
print(len(ssu.by_id), "SSU taxa in release 144")
for rank, name, taxid in ssu.lineage(66046):
    print(f"  {rank:<8} {name:<22} {taxid}")
ranks = collections.Counter(r["rank"] for r in ssu.by_id.values())
print("ranks:", ", ".join(f"{k} {v}" for k, v in ranks.most_common(8)), "...")
other = [r for r in ssu.by_id.values() if r["path"][:-1].split(";")[-1].endswith("--other")]
print(len(other), "taxa named '--other', e.g.", other[0]["path"])
```

```text
12405 SSU taxa in release 144
  domain   Bacteria               3
  kingdom  Pseudomonadati         63168
  phylum   Pseudomonadota         63574
  class    Gammaproteobacteria    64783
  order    Pseudomonadales        65840
  family   Pseudomonadaceae       66038
  genus    Pseudomonas            66046
ranks: genus 8130, family 2007, order 1245, class 560, phylum 227, subclass 75, subphylum 38, subfamily 25 ...
808 taxa named '--other', e.g. Archaea;Incertae Sedis;Candidatus Korarchaeota;Candidatus Korarchaeia;Candidatus Korarchaeales;Candidatus Korarchaeaceae;Candidatus Korarchaeum--other;
```

## Map reference sequences to taxa

The 7 MB `acc_taxid` file assigns each SSU Ref NR99 sequence a taxid. An id that is absent is
not in NR99 144; it may still be in Ref or Parc.

```python
import collections, silva
SSU = ("ssu", "144", "taxonomy")
ssu = silva.Taxonomy(SSU)
ids = silva.acc_taxid(ssu)
print(len(ids), "SSU Ref NR99 144 sequence ids")
sid = "HG374866.9.1343"
acc, start, stop = sid.split(".")
row = ssu.taxon(taxid=ids[sid])
print(f"{sid}: INSDC {acc}, bases {start}..{stop} -> {row['rank']} {row['path']}")
depth = collections.Counter(ssu.by_id[t]["rank"] for t in ids.values())
print("deepest rank assigned:", ", ".join(f"{k} {v}" for k, v in depth.most_common(6)))
print("in NR99?", "AAAA02020713.1.1297" in ids, "| X99999.1.100 in NR99?", "X99999.1.100" in ids)
```

```text
905628 SSU Ref NR99 144 sequence ids
HG374866.9.1343: INSDC HG374866, bases 9..1343 -> genus Bacteria;Pseudomonadati;Pseudomonadota;Gammaproteobacteria;Pseudomonadales;Pseudomonadaceae;Pseudomonas;
deepest rank assigned: genus 671063, superorder 122874, order 53787, class 23176, subclass 19893, infraclass 5434
in NR99? True | X99999.1.100 in NR99? False
```

## Get the files

This writes each pinned taxonomy as a TSV, after checking SILVA's published `.md5` against the
pin. A mismatch means SILVA re-uploaded the file; the helper stops rather than mixing versions.

```python
import csv, hashlib, silva
for key in [("ssu", "144", "taxonomy"), ("lsu", "138.2", "taxonomy")]:
    print(key, "published md5 matches pin:", silva.published_md5(key) == silva.PINS[key]["md5"])
    tax = silva.Taxonomy(key)
    out = f"silva_{key[0]}_{key[1]}_taxonomy.tsv"
    with open(out, "w", newline="") as f:
        w = csv.writer(f, delimiter="\t", lineterminator="\n")
        w.writerow(["subunit", "release", "taxid", "rank", "name", "path", "since_release", "environmental"])
        for t in sorted(tax.by_id):
            r = tax.by_id[t]
            w.writerow([key[0], key[1], t, r["rank"], r["path"][:-1].split(";")[-1], r["path"],
                        r["since_release"] or "", r["environmental"]])
    print(" ", out, len(tax.by_id), "rows")
```

```text
('ssu', '144', 'taxonomy') published md5 matches pin: True
  silva_ssu_144_taxonomy.tsv 12405 rows
('lsu', '138.2', 'taxonomy') published md5 matches pin: True
  silva_lsu_138.2_taxonomy.tsv 8789 rows
```

**The sequence files** (for training a classifier) are large and are not downloaded here. Their
sizes and SILVA's MD5s, read on 2026-12-15, so a download can be checked the same way:

```text
SILVA_144_SSURef_NR99_tax_silva_trunc.fasta.gz              324,168,455 bytes  md5 ccead7bba52075f5d8ba2bfab5adc4c1
SILVA_144_SSURef_NR99_tax_silva_full_align_trunc.fasta.gz 1,981,111,382 bytes  md5 b1b22cd92d9194895f8deb03f522c7a0
SILVA_138.2_LSURef_NR99_tax_silva_trunc.fasta.gz             69,533,755 bytes  md5 97bb7c30f48dcedb4ec33f1b50542426
```

They are in `https://www.arb-silva.de/fileadmin/silva_databases/release_144/Exports/` and `https://www.arb-silva.de/fileadmin/silva_databases/release_138.2/Exports/`. `load()`
holds a whole file in memory, so for these, download to disk with your own tool, compare the
size and MD5 above, and never use a file that fails either.

## Joining to other skills

- **`ena`:** a SILVA id's accession (the part before `.start.stop`) is an INSDC accession; ENA
  gives the entry, its organism and its NCBI taxon. The region coordinates say which rRNA copy.
- **`gtdb`:** compare a genome's GTDB lineage with the SILVA lineage of its 16S; expect
  different names at several ranks.
- **`mgnify`:** MGnify's amplicon pipeline reports taxonomy from a SILVA release; match the
  release before joining.
- **`rnacentral`:** RNAcentral imports SILVA sequences; it gives cross-references, not SILVA's
  taxonomy.
- **`scikit-bio`:** read the TSVs written above into a taxonomy table for diversity analysis.

Join on (subunit, release, taxid) or (subunit, release, path), never on a path or taxid alone
and never on a name: the same path can exist in SSU and LSU and in two releases with different
meanings. The TSVs written above carry `subunit` and `release` columns for exactly this.

## Try it

**Data:** SILVA SSU 144 taxonomy (133 KB), LSU 138.2 taxonomy (95 KB) and the SSU 144 NR99
`acc_taxid` map (7 MB), pinned by size, MD5 and SHA-256, plus SILVA's published `.md5` files.
**Run:** the block writes its own copy of the helper in a fresh directory, checks it against
the live files, then against stubbed failures: a short body, an HTML reply, a missing
Content-Length, an altered byte, a re-uploaded MD5, a damaged gzip, and malformed rows.
**Expect:** `all 60 checks passed`. The counts and ids are fixed by the pins, so a failure means
SILVA changed a released file or the helper broke.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > silva.py <<'PYEOF'
"""SILVA rRNA taxonomy: pinned release files, verified before use.

Standard library only. Every file is pinned by size, md5 (SILVA's own) and sha256;
nothing is parsed until the exact bytes have matched all three.
"""
import gzip, hashlib, json, os, re, tempfile, zlib, urllib.request, urllib.error, http.client

BASE = "https://www.arb-silva.de/fileadmin/silva_databases"
UA = "heurekaskills-silva/1.0 (+https://github.com/heurekalabsco/heurekaskills)"
PINS = {
    ("ssu", "144", "taxonomy"): dict(
        path="release_144/Exports/taxonomy/tax_slv_ssu_144.txt.gz", size=133183,
        md5="61cebfb9ab82d3b81e506a2e247e6aad",
        sha256="88a4123775689299e5f14f8aa1da0a581519f3b3a5240c9233e7999651b0c74a", rows=12405),
    ("lsu", "138.2", "taxonomy"): dict(
        path="release_138.2/Exports/taxonomy/tax_slv_lsu_138.2.txt.gz", size=95209,
        md5="84e26437303aee4ffa7c4207fc0d9639",
        sha256="4e493930de850abf835240fa068bc0c1cf0a3c9db069436943127db69f79c4dd", rows=8789),
    ("ssu", "144", "acc_taxid"): dict(
        path="release_144/Exports/taxonomy/tax_slv_ssu_144.acc_taxid.gz", size=6952038,
        md5="1e03eb3a557671d5718a43b8fd6da20a",
        sha256="e67595ea5b4aedbddf9babd14c7d8dd93d4e0c363ef53e6aadf93e00117320cd", rows=905628),
}
GZIP_TYPES = {"application/gzip", "application/x-gzip", "application/octet-stream"}


class SilvaError(Exception):
    """A download, pin or format failure. Never means 'not found'."""


class NotFound(SilvaError):
    """The id or path is not in the pinned file (a fact about that file only)."""


def _open(url, timeout=120):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "identity"})
    try:
        return urllib.request.urlopen(req, timeout=timeout)
    except urllib.error.HTTPError as e:
        raise SilvaError(f"HTTP {e.code} for {url}") from None
    except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
        raise SilvaError(f"request failed for {url}: {e}") from None


def _check(data, pin):
    if len(data) != pin["size"]:
        raise SilvaError(f"size {len(data)} != pinned {pin['size']}")
    if hashlib.md5(data).hexdigest() != pin["md5"]:
        raise SilvaError("md5 does not match the pin")
    if hashlib.sha256(data).hexdigest() != pin["sha256"]:
        raise SilvaError("sha256 does not match the pin")
    try:
        gzip.decompress(data)          # full read: checks the gzip CRC and length trailer
    except (OSError, EOFError, zlib.error) as e:
        raise SilvaError(f"gzip damaged: {e}") from None


def published_md5(key):
    """SILVA's own .md5 file for a pinned file; raise if it disagrees with the pin."""
    pin = PINS[key]
    url = f"{BASE}/{pin['path']}.md5"
    try:
        with _open(url, timeout=60) as r:
            if r.status != 200:
                raise SilvaError(f"HTTP {r.status} for {url}")
            clen = r.headers.get("Content-Length")
            body = r.read(4097)                 # to EOF, bounded
    except (http.client.HTTPException, OSError) as e:
        raise SilvaError(f"md5 file transfer failed: {e}") from None
    if len(body) > 4096:
        raise SilvaError("md5 file is unexpectedly large")
    if clen is None or not clen.isdigit() or int(clen) != len(body):
        raise SilvaError(f"md5 file is {len(body)} bytes, Content-Length {clen}")
    m = re.fullmatch(rb"([0-9a-f]{32}) [ *]?(\S+)\s*", body)
    if not m or m.group(2).decode() != os.path.basename(pin["path"]):
        raise SilvaError(f"unexpected md5 file: {body[:80]!r}")
    if m.group(1).decode() != pin["md5"]:
        raise SilvaError("SILVA's published md5 differs from the pin: the file was re-uploaded")
    return pin["md5"]


def _download(pin, url, tries=3):
    last = None
    for _ in range(tries):
        try:
            with _open(url) as r:
                ctype = (r.headers.get("Content-Type") or "").split(";")[0].strip().lower()
                if r.status != 200 or ctype not in GZIP_TYPES:
                    raise SilvaError(f"HTTP {r.status} {ctype or 'no content-type'} for {url}")
                clen = r.headers.get("Content-Length")
                if clen is None or not clen.isdigit() or int(clen) != pin["size"]:
                    raise SilvaError(f"Content-Length {clen} != pinned {pin['size']}")
                chunks, got = [], 0
                while got <= pin["size"]:
                    b = r.read(min(1 << 20, pin["size"] + 1 - got))
                    if not b:
                        break
                    chunks.append(b); got += len(b)
            data = b"".join(chunks)
            if len(data) < pin["size"]:
                last = SilvaError(f"short read: {len(data)} of {pin['size']} bytes")
                continue                     # SILVA's server sometimes ends early; start again
            _check(data, pin)
            return data
        except (http.client.HTTPException, OSError) as e:
            last = SilvaError(f"transfer failed: {e}")
    raise last


def _write(path, data):
    d = os.path.dirname(path) or "."
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".part-")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data); f.flush(); os.fsync(f.fileno())
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise


def load(key, dest="silva_files"):
    """Return the verified bytes of a pinned file, from cache or a fresh download."""
    try:
        return _load(key, dest)
    except OSError as e:                        # e.g. an unwritable cache directory
        raise SilvaError(f"cache error for {key}: {e}") from None


def _load(key, dest):
    if key not in PINS:
        raise SilvaError(f"no pin for {key}; pinned: {sorted(PINS)}")
    pin = PINS[key]
    url = f"{BASE}/{pin['path']}"
    os.makedirs(dest, exist_ok=True)
    path = os.path.join(dest, os.path.basename(pin["path"]))
    if os.path.exists(path):
        with open(path, "rb") as f:
            data = f.read(pin["size"] + 1)      # read once; verify and parse these bytes
        try:
            _check(data, pin)
        except SilvaError:
            data = None                         # corrupt cache: fetch again, replace only when verified
        if data is not None:
            _sidecar(path, pin, url)
            return data
    data = _download(pin, url)
    _write(path, data)
    _sidecar(path, pin, url)
    return data


def _sidecar(path, pin, url):
    meta = {"url": url, "size": pin["size"], "md5": pin["md5"], "sha256": pin["sha256"]}
    side = path + ".json"
    try:
        with open(side) as f:
            if json.load(f) == meta:
                return
    except (OSError, ValueError):
        pass
    _write(side, json.dumps(meta, indent=1).encode())


PATH_RE = re.compile(r"[^;\t\r\n]+(?:;[^;\t\r\n]+)*;")
ACC_RE = re.compile(r"([A-Za-z0-9_]+\.([1-9][0-9]*)\.([1-9][0-9]*))\t([1-9][0-9]*)")


def _taxid(x):
    """A taxid as an int: an int above 0, or a decimal string such as '66046' read from a TSV."""
    if type(x) is int and x > 0:
        return x
    if type(x) is str and re.fullmatch(r"[1-9][0-9]*", x):
        return int(x)
    raise ValueError(f"not a taxid: {x!r}")


class Taxonomy:
    """tax_slv_[ls]su_<release>.txt: one row per taxon path.

    Taxonomy(key) loads and verifies the pinned file for that key itself, so the bytes
    always belong to the subunit and release the key names.
    """

    def __init__(self, key, dest="silva_files"):
        if key not in PINS or key[2] != "taxonomy":
            raise SilvaError(f"not a pinned taxonomy: {key}")
        self._parse(key, load(key, dest))

    @classmethod
    def _from_bytes(cls, key, data):            # for tests with stub data only
        t = cls.__new__(cls); t._parse(key, data); return t

    def _parse(self, key, data):
        self.key = key
        self.by_id, self.by_path = {}, {}
        try:
            text = gzip.decompress(data).decode("utf-8")
        except (OSError, EOFError, zlib.error, UnicodeDecodeError) as e:
            raise SilvaError(f"cannot read {key}: {e}") from None
        lines = text.split("\n")
        if lines[-1] != "":
            raise SilvaError("file does not end with a newline (truncated?)")
        for n, line in enumerate(lines[:-1], 1):
            f = line.split("\t")
            if len(f) != 5:
                raise SilvaError(f"line {n}: {len(f)} fields, expected 5")
            p, tid, rank, remark, rel = f
            if not PATH_RE.fullmatch(p):
                raise SilvaError(f"line {n}: malformed path {p!r}")
            if not tid.isascii() or not tid.isdigit():
                raise SilvaError(f"line {n}: malformed taxid {tid!r}")
            if not re.fullmatch(r"[a-z_]+", rank):
                raise SilvaError(f"line {n}: malformed rank {rank!r}")
            if remark not in ("", "a", "w"):
                raise SilvaError(f"line {n}: unknown remark {remark!r}")
            if rel and not re.fullmatch(r"[0-9]+(?:\.[0-9]+)?", rel):
                raise SilvaError(f"line {n}: malformed release {rel!r}")
            tid = int(tid)
            if tid in self.by_id or p in self.by_path:
                raise SilvaError(f"line {n}: duplicate taxid or path")
            row = {"path": p, "taxid": tid, "rank": rank,
                   "environmental": remark == "a", "under_revision": remark == "w",
                   "since_release": rel or None}
            self.by_id[tid] = row
            self.by_path[p] = row
        if len(self.by_id) != PINS[key]["rows"]:
            raise SilvaError(f"{len(self.by_id)} rows, pinned {PINS[key]['rows']}")
        for p in self.by_path:
            segs = p[:-1].split(";")
            for i in range(1, len(segs)):
                if ";".join(segs[:i]) + ";" not in self.by_path:
                    raise SilvaError(f"{p!r} has no parent row")

    def taxon(self, taxid=None, path=None):
        if (taxid is None) == (path is None):
            raise ValueError("give exactly one of taxid or path")
        if path is None:
            taxid = _taxid(taxid)
        row = self.by_id.get(taxid) if path is None else self.by_path.get(path)
        if row is None:
            raise NotFound(f"{taxid if path is None else path!r} is not in {self.key}")
        return row

    def lineage(self, taxid):
        """[(rank, name, taxid), ...] from domain down to this taxon."""
        segs = self.taxon(taxid=_taxid(taxid))["path"][:-1].split(";")
        out = []
        for i in range(1, len(segs) + 1):
            r = self.by_path[";".join(segs[:i]) + ";"]
            out.append((r["rank"], segs[i - 1], r["taxid"]))
        return out

    def named(self, name):
        """Every taxon whose last segment is exactly `name` (names are not unique)."""
        return [r for p, r in self.by_path.items() if p[:-1].split(";")[-1] == name]


def acc_taxid(tax, dest="silva_files", _data=None):
    """tax_slv_ssu_<release>.acc_taxid: SSU Ref NR99 sequence id -> taxid. Returns a dict.

    Loads and verifies the map pinned for the taxonomy's own subunit and release.
    Keys are the ids exactly as written in the file.
    """
    key = (tax.key[0], tax.key[1], "acc_taxid")
    if key not in PINS:
        raise SilvaError(f"no pinned sequence-id map for {tax.key[:2]}")
    data = load(key, dest) if _data is None else _data
    try:
        text = gzip.decompress(data).decode("ascii")
    except (OSError, EOFError, zlib.error, UnicodeDecodeError) as e:
        raise SilvaError(f"cannot read {key}: {e}") from None
    lines = text.split("\n")
    if lines[-1] != "":
        raise SilvaError("file does not end with a newline (truncated?)")
    out = {}
    for n, line in enumerate(lines[:-1], 1):
        m = ACC_RE.fullmatch(line)
        if not m:
            raise SilvaError(f"line {n}: malformed row {line[:60]!r}")
        sid, start, stop, tid = m.group(1), int(m.group(2)), int(m.group(3)), int(m.group(4))
        if stop < start:
            raise SilvaError(f"line {n}: bad region {start}..{stop}")
        if sid in out:
            raise SilvaError(f"line {n}: duplicate id {sid}")
        if tid not in tax.by_id:
            raise SilvaError(f"line {n}: taxid {tid} is not in {tax.key}")
        out[sid] = tid
    if len(out) != PINS[key]["rows"]:
        raise SilvaError(f"{len(out)} rows, pinned {PINS[key]['rows']}")
    return out
PYEOF
cat > try_silva.py <<'PYEOF'
import gzip, hashlib, io, json, os, sys
import silva

n = 0
def ok(cond, msg):
    global n
    if not cond:
        print("FAIL", msg); sys.exit(1)
    n += 1; print("ok  ", msg)

def raises(exc, fn, text, msg):
    try:
        fn()
    except exc as e:
        if type(e) is not exc or text not in str(e):
            print("FAIL", msg, "->", type(e).__name__, e); sys.exit(1)
        ok(True, msg); return
    except Exception as e:
        print("FAIL", msg, "-> wrong exception", type(e).__name__, e); sys.exit(1)
    print("FAIL", msg, "-> no exception"); sys.exit(1)

# ---- live, against the pinned files ----
SSU, LSU = ("ssu", "144", "taxonomy"), ("lsu", "138.2", "taxonomy")
for k in (SSU, LSU, ("ssu", "144", "acc_taxid")):
    ok(silva.published_md5(k) == silva.PINS[k]["md5"], f"SILVA's published md5 matches the pin for {k}")
ssu = silva.Taxonomy(SSU)
ok(len(ssu.by_id) == 12405, "SSU 144 taxonomy has 12,405 taxa")
ecoli = "Bacteria;Pseudomonadati;Pseudomonadota;Gammaproteobacteria;Enterobacterales;Enterobacteriaceae;Escherichia-Shigella;"
row = ssu.taxon(path=ecoli)
ok(row["taxid"] == 65376 and row["rank"] == "genus" and row["since_release"] == "144",
   "Escherichia-Shigella is SSU taxid 65376, genus, path introduced in 144")
ok(ssu.lineage(65376) == [("domain", "Bacteria", 3), ("kingdom", "Pseudomonadati", 63168),
   ("phylum", "Pseudomonadota", 63574), ("class", "Gammaproteobacteria", 64783),
   ("order", "Enterobacterales", 65316), ("family", "Enterobacteriaceae", 65319),
   ("genus", "Escherichia-Shigella", 65376)], "SSU 144 lineage of Escherichia-Shigella, with kingdom rank")
ok(ssu.taxon(taxid=3)["since_release"] is None, "the domain rows carry no release")
ok(ssu.lineage("66046") == ssu.lineage(66046), "a taxid read from a TSV as text works")
for badid in (True, 66046.0, "066046", " 66046", 0, -3):
    raises(ValueError, lambda badid=badid: ssu.taxon(taxid=badid), "not a taxid", f"taxid {badid!r} is refused")
raises(silva.NotFound, lambda: ssu.taxon(taxid=99999999), "is not in", "unknown taxid is NotFound")
ok([r["taxid"] for r in ssu.named("Pseudomonas")] == [66046], "named() matches whole names only (not Pseudomonadota, Pseudomonadales)")
raises(silva.SilvaError, lambda: silva.Taxonomy(("ssu", "144", "acc_taxid")), "not a pinned taxonomy", "Taxonomy refuses a key that is not a taxonomy file")

lsu = silva.Taxonomy(LSU)
ok(len(lsu.by_id) == 8789, "LSU 138.2 taxonomy has 8,789 taxa")
es = sorted((r["taxid"], r["since_release"]) for r in lsu.named("Escherichia-Shigella"))
ok(es == [(28078, "138.1"), (39766, "138.2")], "LSU 138.2 lists Escherichia-Shigella twice (138.1 and 138.2 paths)")
ok(lsu.by_id.get(65376) is None or lsu.by_id[65376]["path"] != ecoli, "SSU and LSU taxids are separate number spaces")

ids = silva.acc_taxid(ssu)
ok(len(ids) == 905628, "SSU Ref NR99 144 maps 905,628 sequence ids")
ok(ids["AAAA02020713.1.1297"] == 65376, "AAAA02020713.1.1297 (region 1..1297) is Escherichia-Shigella")
ok(ssu.by_id[ids["AAAA02020732.66.1488"]]["path"] == ecoli, "AAAA02020732.66.1488 resolves to the same genus path")

# cache: a damaged cache file of the same size is re-fetched, never used
p = os.path.join("silva_files", "tax_slv_ssu_144.txt.gz")
b = bytearray(open(p, "rb").read()); b[100] ^= 1; open(p, "wb").write(bytes(b))
ok(hashlib.sha256(silva.load(SSU)).hexdigest() == silva.PINS[SSU]["sha256"], "a same-size corrupt cache is re-downloaded")
ok(json.load(open(p + ".json"))["sha256"] == silva.PINS[SSU]["sha256"], "sidecar records the pinned sha256")

# a cache directory that cannot be written is a SilvaError
ro = "ro_cache"; os.makedirs(ro); os.chmod(ro, 0o500)
try:
    raises(silva.SilvaError, lambda: silva.load(SSU, dest=ro), "cache error", "an unwritable cache raises SilvaError")
finally:
    os.chmod(ro, 0o700)

# ---- stubbed failures ----
good = open(p, "rb").read()

class Resp(io.BytesIO):
    def __init__(self, body, status=200, ctype="application/gzip", clen="auto"):
        super().__init__(body); self.status = status
        self.headers = {"Content-Type": ctype}
        if clen is not None:
            self.headers["Content-Length"] = str(len(body) if clen == "auto" else clen)
    def __enter__(self): return self
    def __exit__(self, *a): self.close()

def with_open(responses, fn):
    real = silva._open
    it = iter(responses)
    silva._open = lambda url, timeout=120: next(it)
    try:
        return fn()
    finally:
        silva._open = real

pin = silva.PINS[SSU]
url = "stub"
raises(silva.SilvaError, lambda: with_open([Resp(good[:-10], clen=pin["size"]) for _ in range(3)],
       lambda: silva._download(pin, url)), "short read", "a body shorter than Content-Length is refused after retries")
ok(with_open([Resp(good[:-10], clen=pin["size"]), Resp(good)], lambda: silva._download(pin, url)) == good,
   "a short body is retried and the full one accepted")
raises(silva.SilvaError, lambda: with_open([Resp(b"<html>", ctype="text/html")], lambda: silva._download(pin, url)),
       "text/html", "an HTML reply is refused")
raises(silva.SilvaError, lambda: with_open([Resp(good, clen=None)], lambda: silva._download(pin, url)),
       "Content-Length None", "a reply without Content-Length is refused")
bad = bytearray(good); bad[200] ^= 1
raises(silva.SilvaError, lambda: with_open([Resp(bytes(bad))], lambda: silva._download(pin, url)),
       "md5 does not match", "a same-size altered body fails the md5 pin")
raises(silva.SilvaError, lambda: with_open([Resp(b"0" * 32 + b"  tax_slv_ssu_144.txt.gz\n")],
       lambda: silva.published_md5(SSU)), "re-uploaded", "a changed published md5 is reported as a re-upload")
md5body = (pin["md5"] + "  tax_slv_ssu_144.txt.gz\n").encode()
raises(silva.SilvaError, lambda: with_open([Resp(md5body, clen=len(md5body) + 15)], lambda: silva.published_md5(SSU)),
       "Content-Length", "a short md5 file is refused")
raises(silva.SilvaError, lambda: with_open([Resp(pin["md5"].encode() + b"  other.txt.gz\n")],
       lambda: silva.published_md5(SSU)), "unexpected md5 file", "an md5 file for another file is refused")

# each integrity check, on its own
def pin_for(data, **over):
    d = dict(size=len(data), md5=hashlib.md5(data).hexdigest(), sha256=hashlib.sha256(data).hexdigest()); d.update(over); return d
raises(silva.SilvaError, lambda: silva._check(good, pin_for(good, size=len(good) + 1)), "size", "a size that differs from the pin is refused")
raises(silva.SilvaError, lambda: silva._check(good, pin_for(good, sha256="0" * 64)), "sha256", "a sha256 that differs from the pin is refused")
cut = good[:-8] + b"\0" * 8
raises(silva.SilvaError, lambda: silva._check(cut, pin_for(cut)), "gzip damaged", "a gzip with a bad CRC trailer is refused even when pinned")

def gz(text): return gzip.compress(text.encode())
small = dict(silva.PINS); silva.PINS = small
small[("ssu", "t", "taxonomy")] = dict(rows=3)
small[("ssu", "t", "acc_taxid")] = dict(rows=1)
T = ("ssu", "t", "taxonomy")
base = "A;\t1\tdomain\t\t\nA;B;\t2\tphylum\t\t144\nA;B;C;\t3\tgenus\ta\t144\n"
t = silva.Taxonomy._from_bytes(T, gz(base))
ok(t.by_id[3]["environmental"] is True, "remark 'a' reads as environmental")
ok([r["taxid"] for r in t.named("B")] == [2], "named() matches the last segment exactly")
for txt, why, msg in [
    (base.replace("\tgenus\ta\t144", "\tgenus\t144"), "4 fields", "a row with 4 fields is refused"),
    (base.replace("\t3\t", "\tx3\t"), "malformed taxid", "a non-numeric taxid is refused"),
    (base.replace("\t3\t", "\t2\t"), "duplicate", "a duplicate taxid is refused"),
    (base.replace("A;B;C;", "A;Z;C;"), "no parent", "a path with no parent row is refused"),
    (base.replace("\ta\t", "\tq\t"), "unknown remark", "an unknown remark is refused"),
    (base.replace("A;B;C;", "A;B;;"), "malformed path", "an empty path segment is refused"),
    (base[:-1], "newline", "a file cut mid-line is refused"),
    (base + "A;B;D;\t4\tgenus\t\t144\n", "4 rows", "a row count other than the pin is refused"),
    (base.replace("\tgenus\t", "\tGenus\t"), "malformed rank", "a malformed rank is refused"),
    (base.replace("\t144\n", "\t14x\n", 1), "malformed release", "a malformed release is refused"),
    (base.replace("A;B;C;\t3", "A;B;\t3"), "duplicate", "a duplicate path is refused"),
]:
    raises(silva.SilvaError, lambda txt=txt: silva.Taxonomy._from_bytes(T, gz(txt)), why, msg)
for txt, why, msg in [
    ("X1.1.10\t3\n", None, None),
    ("X1.1.10\t9\n", "is not in", "an acc_taxid row naming an unknown taxid is refused"),
    ("X1.10.1\t3\n", "bad region", "a region with stop before start is refused"),
    ("X1.1\t3\n", "malformed row", "an id without start.stop is refused"),
    ("X1.1.10\t3\nX1.1.10\t3\n", "duplicate", "a duplicate sequence id is refused"),
    ("X1.1.10\t3x\n", "malformed row", "trailing text after the taxid is refused"),
    ("X1.01.10\t3\n", "malformed row", "a zero-padded coordinate is refused, never normalised"),
    ("X1.1.10\t3\nX2.1.10\t3\n", "2 rows", "an acc_taxid row count other than the pin is refused"),
]:
    if why is None:
        ok(silva.acc_taxid(t, _data=gz(txt)) == {"X1.1.10": 3}, "a well-formed acc_taxid row maps")
    else:
        raises(silva.SilvaError, lambda txt=txt: silva.acc_taxid(t, _data=gz(txt)), why, msg)
raises(silva.SilvaError, lambda: silva.Taxonomy._from_bytes(T, b"not gzip"), "cannot read", "a non-gzip file is refused")
raw = gzip.compress(b"A;\t1\tdomain\t\t\n"); broken = raw[:10] + b"\xff" * (len(raw) - 18) + raw[-8:]
raises(silva.SilvaError, lambda: silva._check(broken, pin_for(broken)), "gzip damaged", "a corrupt deflate stream raises SilvaError, not zlib.error")
print(f"all {n} checks passed")
PYEOF
python3 try_silva.py
```

Removing or weakening any one of the helper's 39 checks makes this fail, measured on
2026-12-15: size, MD5, SHA-256, gzip integrity and error wrapping, the published MD5 (its file
name, its value and its length), content type, Content-Length, short reads, cache verification,
cache write errors, the taxonomy key, every row check (fields, path, taxid, rank, remark,
release, duplicate ids and duplicate paths, parents), both row counts, strict sequence ids,
`NotFound`, lineage order, exact name matching and taxid parsing.

## Sources

- SILVA: https://www.arb-silva.de/ — licence: https://www.arb-silva.de/silva-license-information/
- Release 144 notes: https://www.arb-silva.de/documentation/release-144
- Export file README: https://www.arb-silva.de/fileadmin/silva_databases/release_144/Exports/README.txt
- Quast C, et al. The SILVA ribosomal RNA gene database project: improved data processing and
  web-based tools. Nucleic Acids Res 2013;41:D590–D596 (PMID 23193283)
- Yilmaz P, et al. The SILVA and "All-species Living Tree Project (LTP)" taxonomic frameworks.
  Nucleic Acids Res 2014;42:D643–D648 (PMID 24293649)
