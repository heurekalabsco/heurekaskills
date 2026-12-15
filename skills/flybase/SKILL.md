---
name: flybase
description: Look up Drosophila genes, alleles, phenotypes and genetic interactions in FlyBase (CC BY 4.0, no key) from the md5-pinned FB2026_03 release files — current and secondary FBgn ids resolved through FlyBase's own tables, never by symbol, listed splits refused, every allele joined to its gene by id, and suppressor or enhancer direction kept
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, model-organisms, drosophila, phenotypes, genetic-interactions]
covers: [flybase, drosophila, drosophila melanogaster, fruit fly, fly genetics, fbgn, fbal, allele, alleles, phenotype, genotype phenotype, genetic interaction, suppressor, enhancer, secondary id, gene id history, merged gene, split gene, deficiency, rnai line, gal4, flybase controlled vocabulary, fly anatomy, model organism]
papers: [PMID:42932930, PMID:38301657]
access: [open]
datasets: [https://s3ftp.flybase.org/releases/FB2026_03/precomputed_files/synonyms/fb_synonym_fb_2026_03.tsv.gz, https://s3ftp.flybase.org/releases/FB2026_03/precomputed_files/genes/fbgn_annotation_ID_fb_2026_03.tsv.gz, https://s3ftp.flybase.org/releases/FB2026_03/precomputed_files/alleles/fbal_to_fbgn_fb_2026_03.tsv.gz, https://s3ftp.flybase.org/releases/FB2026_03/precomputed_files/alleles/genotype_phenotype_data_fb_2026_03.tsv.gz, https://s3ftp.flybase.org/releases/FB2026_03/precomputed_files/genes/gene_genetic_interactions_fb_2026_03.tsv.gz]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: FlyBase release FB2026_03 precomputed files (generated 2026-08-29 to 2026-09-18, md5-pinned) from s3ftp.flybase.org / Python 3.14.6 standard library / macOS 27.2
  executed: 7
  unverified: 0
---

# FlyBase — Drosophila genes, alleles, phenotypes and genetic interactions

FlyBase is the database of *Drosophila* genetics and genomics. Its curators read the fly
literature and record every gene, every allele, the phenotypes of the genotypes those alleles
were studied in, and which mutations suppress or enhance which. FlyBase publishes all of it as
tab-separated files with each quarterly release. This skill reads five of those files from
release **FB2026_03**, pinned by size and md5, and joins them on FlyBase identifiers. The data
is **CC BY 4.0**, commercial use included. No account or key.

What FlyBase's own files add next to the registry's neighbours:

- **`alliance-genome`** carries a harmonised subset of FlyBase: genes, orthology, disease
  models and phenotype annotations in the Alliance's common model. It does not carry FlyBase's
  allele-level genotype–phenotype table, the gene-level genetic interaction table, or the FBgn
  id history. Use `alliance-genome` for fly–human orthologs; use this skill for what a fly
  allele does and what modifies it.
- **`bgee`** reports where a fly gene is expressed in wild-type animals. This skill reports
  what happens when the gene is mutated.
- **`impc`** is the mouse counterpart for phenotypes; **`ncbi-gene`** carries the fly genes'
  NCBI records and cross-references.

## Terms of use

FlyBase's About page, checked 2026-12-15: "All annotations and data produced by FlyBase that
are accessible from flybase.org are distributed under a Creative Commons Attribution 4.0
International License (CC BY 4.0). Different licensing and copyright terms may apply for data
provided by these resources that are not distributed by FlyBase." The five files used here are
FlyBase's own curated reports. Cite FlyBase (Marygold et al. 2026, *Genetics*, PMID 42932930)
and the release, FB2026_03.

The same page names `https://s3ftp.flybase.org` as the reference copy of FlyBase. The older
host `ftp.flybase.net` failed its TLS handshake from both curl and Python on 2026-12-15, so the
helper uses the S3 host only.

FlyBase is transitioning into the Alliance of Genome Resources (Marygold et al. 2026). The
release files are immutable, so a pinned release keeps working whatever happens to the live
site; a later release needs new pins.

## The data model

| Prefix | What it identifies | Example |
|---|---|---|
| `FBgn` | a gene (fly, or a foreign gene used in flies, such as `Scer\GAL4`) | `FBgn0003975` vg |
| `FBal` | an allele: a mutation, insertion, RNAi line or transgene of a gene | `FBal0117621` a[7] |
| `FBab` | an aberration, such as a deficiency `Df(...)` | `FBab0029358` Df(2R)a[EX1] |
| `FBti`, `FBba`, `FBtp` | an insertion, a balancer, a transgenic construct | |
| `FBrf` | a reference | `FBrf0127089` |

**Gene ids change.** When curators merge two genes, the retired FBgn becomes a *secondary* id of
the surviving gene. When they split one, the old id becomes a secondary id of two or more genes.
Papers and older datasets quote retired ids, so resolve every FBgn before joining:

- a **current** FBgn is one listed in the synonym table of this release (40,905 genes from all
  organisms in FB2026_03);
- a **secondary** FBgn maps to its current gene(s) through `fbgn_annotation_ID`, which records
  13,889 secondary ids in FB2026_03. **788 of them map to more than one current gene**. Those
  are splits the table lists, and the helper raises `Ambiguous` rather than pick one;
- that table covers **annotated *D. melanogaster* genes only**, the ones with a CG or CR
  annotation id. A retired id of an unannotated gene is not in any release file, and the
  helper reports it as `Unresolved`, never as "no data";
- so `Ambiguous` catches only the splits the table records. If a gene was split and only one
  of the resulting genes is annotated, the table lists one successor, and the helper returns
  it as an ordinary resolution with `via_secondary: True`. For any id that came through a
  secondary mapping, and for every `Unresolved` id, FlyBase's web ID Validator
  (https://flybase.org/convert/id) gives the full history.

Never match on symbols. Symbols change, are reused across species (`Hsap\PTPRA` is the human
gene in FlyBase), and an allele symbol such as `a[7]` contains its gene's symbol only by
convention.

**Alleles to genes.** `fbal_to_fbgn` assigns every allele to one gene (308,912 alleles in
FB2026_03, none assigned to two genes). All 92,965 alleles that appear in the phenotype table
are in it. A UAS–RNAi line such as `Kyat[GD12085]` belongs to the gene it targets. A GAL4 driver
such as `Scer\GAL4[NP577]` belongs to the yeast gene `Scer\GAL4`, not to the fly gene near its
insertion. FlyBase's documentation describes this file, but the release's own `md5sum.txt`
does not list it, so the helper pins its size and md5 as measured on 2026-12-15.

**Phenotypes are recorded per genotype.** A row of `genotype_phenotype_data` names a whole
genotype: components separated by spaces, homologous chromosomes by `/`, and `+` for a
wild-type homolog. For example, `Df(2R)a[EX1]/a[7]` is a deficiency over an allele.
`phenotypes()` returns every row whose genotype contains an allele of the gene and lists which
alleles matched; the other components stay in the row. A genotype in which the gene is removed
only by a deficiency (`FBab`) is not matched, because a deficiency is not an allele of a gene.

Each row's `term` is one of:

- `FBcv`, a phenotypic class such as `lethal` or `female sterile`;
- `FBbt`, the anatomical part affected, such as `wing`;
- `GO`, a biological process;
- `SO`, a sequence feature.

Qualifiers are pairs of a name and an `FBcv`, `FBdv` (developmental stage) or `GO` id, such as
`("adult stage", "FBdv:00005369")`. A reference of `unattributed` is FlyBase's own value
(15,038 phenotype rows in FB2026_03), not a parsing gap.

**Genetic interactions are directional.** In `gene_genetic_interactions`, FlyBase's
documentation says `suppressible` "indicates that phenotypes caused by mutation of the gene(s)
listed in the starting genotype … are suppressed by mutation of the gene(s) listed in the
interacting genotype", and `enhanceable` the same with "enhanced". The helper returns the
starting and interacting genes as lists and the queried gene's `role`, so the direction is
never lost. One row is one reference: the same interaction reported twice appears twice.

## Set up the helper

Standard library only. It downloads each file into `flybase_FB2026_03/`:

1. It writes the download to a temporary file and checks its size and md5 against the pins.
2. Only then does it move the file into place, with a `.json` sidecar recording the URL, size,
   md5 and sha256.
3. A cached copy whose md5 no longer matches is downloaded again.

As each file is read, the helper checks its exact column header, its exact release-stamp line
(the `Using datasource` or `Generated from` line naming FB2026_03), the field count of every
non-empty line, and, for the two files that end with a `## Finished` footer, that exact footer
as the last line. A changed format or a cut file stops with `FlyBaseError` instead of returning
fewer rows. The sidecar is rewritten from the verified file whenever it is missing, unreadable
or disagrees.

```bash
cat > flybase.py <<'PYEOF'
"""FlyBase release FB2026_03: pinned precomputed files, verified, parsed, joined on FBgn."""
import gzip, hashlib, http.client, json, os, re, tempfile, urllib.error, urllib.request

RELEASE = "FB2026_03"
BASE = "https://s3ftp.flybase.org/releases/FB2026_03/precomputed_files/"
UA = {"User-Agent": "heurekaskills-flybase/1.0"}
# name: (path under BASE, bytes, md5, exact column-header line, fields per row,
#        exact release-stamp line, exact last line or None if the file has no footer) -- measured 2026-12-15
DS = "## Using datasource: dbi:Pg:dbname=fb_2026_03_reporting;host=flysql25;port=5432"
FILES = {
    "synonyms": ("synonyms/fb_synonym_fb_2026_03.tsv.gz", 11943023, "a7814e7469ae6bd417c92184cc3a4782",
        "##primary_FBid\torganism_abbreviation\tcurrent_symbol\tcurrent_fullname\tfullname_synonym(s)\tsymbol_synonym(s)", 6,
        DS + "...", None),
    "annotation_ids": ("genes/fbgn_annotation_ID_fb_2026_03.tsv.gz", 239903, "561ce54bf4a7d67426b8a547a64ed39c",
        "##gene_symbol\torganism_abbreviation\tprimary_FBgn#\tsecondary_FBgn#(s)\tannotation_ID\tsecondary_annotation_ID(s)", 6,
        DS + "...", None),
    "allele_genes": ("alleles/fbal_to_fbgn_fb_2026_03.tsv.gz", 3831186, "24a5a1becfeb47e64642ffa042f92cdf",
        "#\tAlleleID\tAlleleSymbol\tGeneID\tGeneSymbol", 4, "# Generated from FlyBase release FB2026_03", None),
    "phenotypes": ("alleles/genotype_phenotype_data_fb_2026_03.tsv.gz", 4295132, "d95f46bbf2f6390b695ccc3c4c1403c7",
        "#genotype_symbols\tgenotype_FBids\tphenotype_name\tphenotype_id\tqualifier_names\tqualifier_ids\treference", 7,
        "## Using datasource: fb_2026_03_reporting", "## Finished FlyBase genotype-phenotype report."),
    "interactions": ("genes/gene_genetic_interactions_fb_2026_03.tsv.gz", 330824, "22620ed7c9a71397bd1dc8fdfec35e0b",
        "##Starting_gene(s)_symbol\tStarting_gene(s)_FBgn\tInteracting_gene(s)_symbol\tInteracting_gene(s)_FBgn"
        "\tInteraction_type\tPublication_FBrf", 6,
        DS, "## Finished derive_gene_genetic_interaction: Sat Aug 29 05:43:12 2026"),
}
FBGN, FBAL, FBRF = re.compile(r"FBgn\d{7}"), re.compile(r"FBal\d{7}"), re.compile(r"FBrf\d{7}")
COMPONENT = re.compile(r"FB(al|ab|ti|ba|tp)\d{7}")      # allele, aberration, insertion, balancer, construct
TERM = re.compile(r"(FBcv|FBbt|GO|SO):\d+")          # phenotypic class, anatomy, GO process, SO
QUALIFIER = re.compile(r"(FBcv|FBdv|GO):\d+")          # phenotypic class, developmental stage, GO
DEST = "flybase_FB2026_03"


class FlyBaseError(Exception):
    """A download, checksum or file-format failure. Never means 'no data'."""


class Unresolved(FlyBaseError):
    """Not a current FBgn in FB2026_03 and not a recorded secondary FBgn of an annotated gene."""


class Ambiguous(FlyBaseError):
    """A secondary FBgn that FlyBase records against more than one current gene (a split)."""

    def __init__(self, fbgn, current):
        super().__init__(f"{fbgn} is a secondary id of {len(current)} current genes: {', '.join(current)}")
        self.current = current


def _digest_handle(f):
    md5, sha, n = hashlib.md5(), hashlib.sha256(), 0
    for block in iter(lambda: f.read(1 << 20), b""):
        md5.update(block); sha.update(block); n += len(block)
    return n, md5.hexdigest(), sha.hexdigest()


def _digest(path):
    with open(path, "rb") as f:
        return _digest_handle(f)


def _sidecar(path, url, n, md5, sha):
    """Write the sidecar from verified values unless it already says exactly that."""
    want = {"url": url, "release": RELEASE, "bytes": n, "md5": md5, "sha256": sha}
    try:
        with open(path + ".json") as f:
            if json.load(f) == want:
                return
    except (OSError, ValueError):
        pass                                          # missing or unreadable: rewrite it
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path) or ".", suffix=".json.part")
    with os.fdopen(fd, "w") as f:
        json.dump(want, f, indent=1)
    os.replace(tmp, path + ".json")


def fetch(name, dest=DEST):
    """Return the local path of a pinned file, downloading and verifying it if needed."""
    rel, size, md5 = FILES[name][:3]
    url, path = BASE + rel, os.path.join(dest, os.path.basename(rel))
    os.makedirs(dest, exist_ok=True)
    if os.path.exists(path):
        n, got_md5, sha = _digest(path)
        if (n, got_md5) == (size, md5):              # a bad cached copy falls through and is replaced
            _sidecar(path, url, n, got_md5, sha)
            return path
    fd, tmp = tempfile.mkstemp(dir=dest, suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out:
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
                    length = r.headers.get("Content-Length")
                    if r.status != 200 or length != str(size):     # a 206 or 304 is not the file
                        raise FlyBaseError(f"{url}: HTTP {r.status}, Content-Length {length}, pinned {size}")
                    got = 0
                    while got <= size:
                        block = r.read(min(1 << 20, size + 1 - got))
                        if not block:
                            break
                        got += len(block); out.write(block)
            except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
                raise FlyBaseError(f"{url}: {e}") from e
        n, got_md5, sha = _digest(tmp)
        if (n, got_md5) != (size, md5):
            raise FlyBaseError(f"{url}: {n} bytes, md5 {got_md5}; pinned {size} bytes, md5 {md5}")
        os.replace(tmp, path)
        _sidecar(path, url, n, got_md5, sha)
        return path
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def rows(name, dest=DEST):
    """Yield the data rows of a pinned file as lists of fields, checking its header, stamp and footer."""
    rel, size, md5, header, ncols, stamp, footer = FILES[name]
    path, comments, started, last = fetch(name, dest), [], False, None
    try:
        # verify and parse the same open handle, so the bytes parsed are the bytes checked
        with open(path, "rb") as raw, gzip.open(raw, "rt", encoding="utf-8", newline="\n") as f:
            if _digest_handle(raw)[:2] != (size, md5):
                raise FlyBaseError(f"{rel}: the cached file changed after it was verified")
            raw.seek(0)
            for i, line in enumerate(f, 1):
                line = line.rstrip("\n")
                if line == "":
                    continue
                if last is not None and last == footer:
                    raise FlyBaseError(f"{rel}:{i}: content after the footer")
                last = line
                if line.startswith("#"):
                    if started and line != footer:
                        raise FlyBaseError(f"{rel}:{i}: comment line inside the data")
                    if not started:
                        comments.append(line)
                    continue
                if not started:
                    if not comments or comments[-1] != header:
                        raise FlyBaseError(f"{rel}: column header is not the pinned one")
                    if stamp not in comments:
                        raise FlyBaseError(f"{rel}: release stamp is not {stamp!r}")
                    started = True
                fields = line.split("\t")
                if len(fields) != ncols:
                    raise FlyBaseError(f"{rel}:{i}: {len(fields)} fields, expected {ncols}")
                yield fields
    except (OSError, EOFError, UnicodeDecodeError) as e:
        raise FlyBaseError(f"{rel}: {e}") from e
    if not started:
        raise FlyBaseError(f"{rel}: no data rows")
    if footer is not None and last != footer:
        raise FlyBaseError(f"{rel}: the file does not end with its footer {footer!r}")


_tables = {}


def tables(dest=DEST):
    """Genes, secondary-id map and allele-to-gene map, built once from the pinned files."""
    if dest in _tables:
        return _tables[dest]
    genes = {}
    for fbid, org, symbol, fullname, _, _ in rows("synonyms", dest):
        if fbid.startswith("FBgn"):
            if not FBGN.fullmatch(fbid) or fbid in genes:
                raise FlyBaseError(f"synonyms: bad or repeated gene id {fbid!r}")
            genes[fbid] = {"fbgn": fbid, "organism": org, "symbol": symbol, "fullname": fullname}
    secondary = {}
    for _, _, current, older, _, _ in rows("annotation_ids", dest):
        if current not in genes:
            raise FlyBaseError(f"annotation_ids: {current} is not a current gene in the synonym table")
        for old in filter(None, older.split(",")):
            if not FBGN.fullmatch(old) or old in genes:
                raise FlyBaseError(f"annotation_ids: secondary id {old!r} is malformed or current")
            secondary.setdefault(old, set()).add(current)
    allele_gene = {}
    for fbal, allele_symbol, fbgn, _ in rows("allele_genes", dest):
        if not FBAL.fullmatch(fbal) or fbgn not in genes or fbal in allele_gene:
            raise FlyBaseError(f"allele_genes: bad, unknown-gene or repeated row {fbal} {fbgn}")
        allele_gene[fbal] = (fbgn, allele_symbol)
    _tables[dest] = (genes, secondary, allele_gene)
    return _tables[dest]


def resolve(fbgn, dest=DEST):
    """Current FBgn id(s) for an FBgn id: itself if current, the gene(s) it was merged into if secondary."""
    if not isinstance(fbgn, str) or not FBGN.fullmatch(fbgn):
        raise ValueError(f"not an FBgn id: {fbgn!r}")
    genes, secondary, _ = tables(dest)
    if fbgn in genes:
        return (fbgn,)
    if fbgn in secondary:
        return tuple(sorted(secondary[fbgn]))
    raise Unresolved(f"{fbgn}: not current in {RELEASE} and not a recorded secondary id of an annotated gene")


def gene(fbgn, dest=DEST):
    """The current gene record for an FBgn id. A secondary id the table lists against more than one
    current gene raises Ambiguous; a split whose other successors are not annotated is not visible."""
    current = resolve(fbgn, dest)
    if len(current) > 1:
        raise Ambiguous(fbgn, current)
    return dict(tables(dest)[0][current[0]], requested=fbgn, via_secondary=current[0] != fbgn)


def alleles(fbgn, dest=DEST):
    """{FBal: allele symbol} for every allele FlyBase assigns to the gene."""
    g = gene(fbgn, dest)["fbgn"]
    return {a: s for a, (gid, s) in tables(dest)[2].items() if gid == g}


def phenotypes(fbgn, dest=DEST):
    """Phenotype rows for every genotype that contains an allele of the gene."""
    mine, allele_gene, out = alleles(fbgn, dest), tables(dest)[2], []
    for symbols, ids, name, term, qual_names, qual_ids, ref in rows("phenotypes", dest):
        parts, names = re.split(r"[ /]", ids), re.split(r"[ /]", symbols)
        q_names, q_ids = qual_names.split("|"), qual_ids.split("|")
        quals = list(zip(q_names, q_ids)) if qual_names or qual_ids else []
        if (len(parts) != len(names) or len(q_names) != len(q_ids)
                or not all(n and QUALIFIER.fullmatch(q) for n, q in quals)
                or not all(p == "+" or (COMPONENT.fullmatch(p) and (p[:4] != "FBal" or p in allele_gene))
                           for p in parts)
                or not TERM.fullmatch(term) or not (ref == "unattributed" or FBRF.fullmatch(ref))):
            raise FlyBaseError(f"phenotypes: malformed row {ids!r} {term!r} {ref!r}")
        hits = sorted(set(parts) & set(mine))
        if hits:
            out.append({"genotype": symbols, "genotype_ids": ids, "alleles_of_gene": hits,
                        "phenotype": name, "term": term,
                        "qualifiers": quals,
                        "reference": ref})
    return out


def interactions(fbgn, dest=DEST):
    """Gene-level genetic interactions the gene takes part in, with its role kept."""
    g, genes, out = gene(fbgn, dest)["fbgn"], tables(dest)[0], []
    for s_sym, s_ids, i_sym, i_ids, kind, ref in rows("interactions", dest):
        start, other = s_ids.split("|"), i_ids.split("|")
        if (len(start) != len(s_sym.split("|")) or len(other) != len(i_sym.split("|"))
                or any(x not in genes for x in start + other)
                or kind not in ("suppressible", "enhanceable")
                or not (ref == "unattributed" or FBRF.fullmatch(ref))):
            raise FlyBaseError(f"interactions: malformed row {s_ids} {i_ids} {kind} {ref}")
        if g in start or g in other:
            role = "both" if g in start and g in other else "starting" if g in start else "interacting"
            out.append({"role": role, "starting": start,
                        "interacting": other, "type": kind, "reference": ref})
    return out
PYEOF
```

## Get the files

The five files total about 20 MB; on 2026-12-15 they downloaded in 30 to 60 seconds.

```python
import json
import flybase as fb

for name in fb.FILES:
    path = fb.fetch(name)
    meta = json.load(open(path + ".json"))
    print(f"{name:15} {meta['bytes']:>9} bytes  md5 {meta['md5']}  {path}")
```

Output, 2026-12-15:

```text
synonyms         11943023 bytes  md5 a7814e7469ae6bd417c92184cc3a4782  flybase_FB2026_03/fb_synonym_fb_2026_03.tsv.gz
annotation_ids     239903 bytes  md5 561ce54bf4a7d67426b8a547a64ed39c  flybase_FB2026_03/fbgn_annotation_ID_fb_2026_03.tsv.gz
allele_genes      3831186 bytes  md5 24a5a1becfeb47e64642ffa042f92cdf  flybase_FB2026_03/fbal_to_fbgn_fb_2026_03.tsv.gz
phenotypes        4295132 bytes  md5 d95f46bbf2f6390b695ccc3c4c1403c7  flybase_FB2026_03/genotype_phenotype_data_fb_2026_03.tsv.gz
interactions       330824 bytes  md5 22620ed7c9a71397bd1dc8fdfec35e0b  flybase_FB2026_03/gene_genetic_interactions_fb_2026_03.tsv.gz
```

## Resolve an FBgn id

```python
import flybase as fb

for fbgn in ["FBgn0000008", "FBgn0034701", "FBgn0052954", "FBgn9999999"]:
    try:
        g = fb.gene(fbgn)
        via = " via a secondary id" if g["via_secondary"] else ""
        print(f"{fbgn} -> {g['fbgn']} {g['symbol']} ({g['fullname']}, {g['organism']}){via}")
    except fb.Ambiguous as e:
        print(f"{fbgn} -> split: {', '.join(e.current)}; choose by the paper's context, not by symbol")
    except fb.Unresolved as e:
        print(f"{fbgn} -> unresolved: {e}")
```

Output, FB2026_03:

```text
FBgn0000008 -> FBgn0000008 a (arc, Dmel)
FBgn0034701 -> FBgn0000008 a (arc, Dmel) via a secondary id
FBgn0052954 -> split: FBgn0000055, FBgn0000056; choose by the paper's context, not by symbol
FBgn9999999 -> unresolved: FBgn9999999: not current in FB2026_03 and not a recorded secondary id of an annotated gene
```

`resolve()` returns a tuple of current ids, and `gene()` returns one record or raises
`Ambiguous`, `Unresolved` or `ValueError` (not an FBgn id). The record carries `requested` and
`via_secondary`; keep both next to `fbgn` in anything you publish, so the mapping can be
checked.

## Alleles and phenotypes of a gene

```python
from collections import Counter
import flybase as fb

g = fb.gene("FBgn0003975")                                   # vestigial
al = fb.alleles(g["fbgn"])
ph = fb.phenotypes(g["fbgn"])
refs = {r["reference"] for r in ph} - {"unattributed"}
print(f"{g['symbol']} {g['fbgn']}: {len(al)} alleles, {len(ph)} phenotype rows from {len(refs)} "
      f"references, {sum(r['reference'] == 'unattributed' for r in ph)} rows unattributed")
print("terms by ontology:", dict(Counter(r["term"].split(":")[0] for r in ph)))
print("most frequent phenotypic classes (FBcv):")
for name, n in Counter(r["phenotype"] for r in ph if r["term"].startswith("FBcv:")).most_common(5):
    print(f"  {n:4}  {name}")
single = [r for r in ph if r["genotype_ids"] in al and r["term"] == "FBbt:00004729"]
print(f"single-allele genotypes affecting the wing (FBbt:00004729): {len(single)}")
for r in single[:3]:
    print(" ", r["genotype"], "|", r["phenotype"], "|", r["qualifiers"], "|", r["reference"])
```

Output, FB2026_03:

```text
vg FBgn0003975: 463 alleles, 884 phenotype rows from 74 references, 1 rows unattributed
terms by ontology: {'FBbt': 472, 'FBcv': 412}
most frequent phenotypic classes (FBcv):
   139  visible
    70  female sterile
    52  male sterile
    44  lethal
    19  female fertile
single-allele genotypes affecting the wing (FBbt:00004729): 183
  vg[1] | wing | [] | FBrf0090425
  vg[1] | wing | [] | FBrf0109032
  vg[1] | wing | [] | FBrf0036848
```

The rows count annotations, not animals or experiments. One paper usually contributes several
rows, one per phenotypic class and anatomical part. `vg[1]` appears three times above because
three papers report it. An empty list from `phenotypes()` means FlyBase has curated no
phenotype for any allele of that gene in this release. That is a statement about curation, not
evidence that mutants are normal. Count references as distinct `FBrf` ids and leave
`unattributed` out of the count; it is not a reference.

## Genetic interactions of a gene

```python
from collections import Counter, defaultdict
import flybase as fb

g = fb.gene("FBgn0026379")                                   # Pten
rows = fb.interactions(g["fbgn"])
refs = {r["reference"] for r in rows} - {"unattributed"}
print(f"{g['symbol']}: {len(rows)} interaction rows from {len(refs)} references "
      f"({sum(r['reference'] == 'unattributed' for r in rows)} unattributed)")
print(dict(Counter((r["role"], r["type"]) for r in rows)))
genes = fb.tables()[0]
single, joint = defaultdict(set), []
for r in rows:
    if r["role"] == "starting" and r["type"] == "suppressible":
        if r["starting"] == [g["fbgn"]] and len(r["interacting"]) == 1:
            single[r["interacting"][0]].add(r["reference"])
        else:
            joint.append(r)
print("single genes whose mutation suppresses Pten mutant phenotypes, by distinct references:")
for fbgn, rs in sorted(single.items(), key=lambda kv: (-len(kv[1] - {"unattributed"}), kv[0]))[:5]:
    print(f"  {len(rs - {'unattributed'}):3}  {genes[fbgn]['symbol']:10} {fbgn}")
print(f"{len(joint)} more rows involve a joint genotype; they credit the genes together, not each alone:")
for r in joint[:2]:
    print("  ", "+".join(genes[x]["symbol"] for x in r["starting"]), "suppressed by",
          "+".join(genes[x]["symbol"] for x in r["interacting"]), r["reference"])
```

Output, FB2026_03:

```text
Pten: 119 interaction rows from 48 references (0 unattributed)
{('starting', 'suppressible'): 60, ('interacting', 'enhanceable'): 16, ('starting', 'enhanceable'): 16, ('interacting', 'suppressible'): 27}
single genes whose mutation suppresses Pten mutant phenotypes, by distinct references:
    6  Akt        FBgn0010379
    6  Pi3K92E    FBgn0015279
    3  mTor       FBgn0021796
    1  bsk        FBgn0000229
    1  Hr3        FBgn0000448
9 more rows involve a joint genotype; they credit the genes together, not each alone:
   Pten+Ras85D suppressed by Tep1 FBrf0245801
   Pten+Ras85D suppressed by yki FBrf0245801
```

Read `("starting", "suppressible")` as "Pten mutant phenotypes are suppressed by a mutation in
the partner", and `("interacting", "suppressible")` as "Pten mutation suppresses the partner's
mutant phenotypes". A row whose starting or interacting side lists several genes describes a
joint genotype (Pten together with Ras85D above). It is evidence about the combination, so the
example lists those rows separately instead of crediting each gene alone, and counts distinct
`FBrf` ids per partner. The table is a summary FlyBase computes from its allele-level
interaction curation. It includes loss- and gain-of-function alleles and alleles on transgenic constructs,
so read the cited reference before calling a partner a loss-of-function suppressor.

## Joining to other skills

Join on current FBgn ids, never on symbols. For any join that needs one gene per id, go through
`gene()`, not `resolve()`: `resolve()` returns every successor of a split id, and joining on that
tuple would attach one record to several genes. Handle `Ambiguous` and `Unresolved` explicitly:

```python
import flybase as fb

def current_fbgn(fbgn):
    """One current FBgn for a join, or None with the reason recorded; never a guess."""
    try:
        return fb.gene(fbgn)["fbgn"], None
    except fb.Ambiguous as e:
        return None, f"split into {', '.join(e.current)}"
    except fb.Unresolved:
        return None, "not in the FB2026_03 tables; check the ID Validator"

for old in ["FBgn0034701", "FBgn0052954", "FBgn9999999"]:
    print(old, current_fbgn(old))
```

Output, FB2026_03:

```text
FBgn0034701 ('FBgn0000008', None)
FBgn0052954 (None, 'split into FBgn0000055, FBgn0000056')
FBgn9999999 (None, 'not in the FB2026_03 tables; check the ID Validator')
```

Rows that come back as `None` stay in your table with their reason; drop them only on purpose.
`alliance-genome` keys fly genes as `FB:FBgn…`; strip the `FB:` prefix to join. For human orthologs, go through
`alliance-genome`'s orthology with its stringency filter rather than reading FlyBase's own
ortholog file. That file draws on third-party predictions, and this skill does not cover it.
`bgee` uses FBgn ids for fly genes. Phenotype and interaction rows carry `FBrf` references
(`fbal_to_fbgn` carries none); FlyBase's `fbrf_pmid_pmcid_doi` file in the same release maps
them to PMIDs if you need the papers. `unattributed` has no paper to map.

## Try it

Self-contained: it makes its own directory, writes the helper, downloads the five pinned files
(about 20 MB), checks durable facts of release FB2026_03, then feeds each guard a stubbed bad
download, file or row so a broken guard fails here.

Release files never change, so every value below is exact for FB2026_03. These are the
invariants:

- 40,905 current genes, 13,889 secondary ids and 308,912 alleles;
- `FBgn0034701` resolves to `a` (`FBgn0000008`);
- `FBgn0052954` is refused as a split;
- `a` has 51 alleles and 64 phenotype rows;
- FlyBase's own documented example holds: Pten phenotypes are suppressed by Akt1 (`FBrf0127089`);
  in the same paper Pten mutation enhances Pi3K92E phenotypes, where Pten's role is
  `interacting`.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > flybase.py <<'PYEOF'
"""FlyBase release FB2026_03: pinned precomputed files, verified, parsed, joined on FBgn."""
import gzip, hashlib, http.client, json, os, re, tempfile, urllib.error, urllib.request

RELEASE = "FB2026_03"
BASE = "https://s3ftp.flybase.org/releases/FB2026_03/precomputed_files/"
UA = {"User-Agent": "heurekaskills-flybase/1.0"}
# name: (path under BASE, bytes, md5, exact column-header line, fields per row,
#        exact release-stamp line, exact last line or None if the file has no footer) -- measured 2026-12-15
DS = "## Using datasource: dbi:Pg:dbname=fb_2026_03_reporting;host=flysql25;port=5432"
FILES = {
    "synonyms": ("synonyms/fb_synonym_fb_2026_03.tsv.gz", 11943023, "a7814e7469ae6bd417c92184cc3a4782",
        "##primary_FBid\torganism_abbreviation\tcurrent_symbol\tcurrent_fullname\tfullname_synonym(s)\tsymbol_synonym(s)", 6,
        DS + "...", None),
    "annotation_ids": ("genes/fbgn_annotation_ID_fb_2026_03.tsv.gz", 239903, "561ce54bf4a7d67426b8a547a64ed39c",
        "##gene_symbol\torganism_abbreviation\tprimary_FBgn#\tsecondary_FBgn#(s)\tannotation_ID\tsecondary_annotation_ID(s)", 6,
        DS + "...", None),
    "allele_genes": ("alleles/fbal_to_fbgn_fb_2026_03.tsv.gz", 3831186, "24a5a1becfeb47e64642ffa042f92cdf",
        "#\tAlleleID\tAlleleSymbol\tGeneID\tGeneSymbol", 4, "# Generated from FlyBase release FB2026_03", None),
    "phenotypes": ("alleles/genotype_phenotype_data_fb_2026_03.tsv.gz", 4295132, "d95f46bbf2f6390b695ccc3c4c1403c7",
        "#genotype_symbols\tgenotype_FBids\tphenotype_name\tphenotype_id\tqualifier_names\tqualifier_ids\treference", 7,
        "## Using datasource: fb_2026_03_reporting", "## Finished FlyBase genotype-phenotype report."),
    "interactions": ("genes/gene_genetic_interactions_fb_2026_03.tsv.gz", 330824, "22620ed7c9a71397bd1dc8fdfec35e0b",
        "##Starting_gene(s)_symbol\tStarting_gene(s)_FBgn\tInteracting_gene(s)_symbol\tInteracting_gene(s)_FBgn"
        "\tInteraction_type\tPublication_FBrf", 6,
        DS, "## Finished derive_gene_genetic_interaction: Sat Aug 29 05:43:12 2026"),
}
FBGN, FBAL, FBRF = re.compile(r"FBgn\d{7}"), re.compile(r"FBal\d{7}"), re.compile(r"FBrf\d{7}")
COMPONENT = re.compile(r"FB(al|ab|ti|ba|tp)\d{7}")      # allele, aberration, insertion, balancer, construct
TERM = re.compile(r"(FBcv|FBbt|GO|SO):\d+")          # phenotypic class, anatomy, GO process, SO
QUALIFIER = re.compile(r"(FBcv|FBdv|GO):\d+")          # phenotypic class, developmental stage, GO
DEST = "flybase_FB2026_03"


class FlyBaseError(Exception):
    """A download, checksum or file-format failure. Never means 'no data'."""


class Unresolved(FlyBaseError):
    """Not a current FBgn in FB2026_03 and not a recorded secondary FBgn of an annotated gene."""


class Ambiguous(FlyBaseError):
    """A secondary FBgn that FlyBase records against more than one current gene (a split)."""

    def __init__(self, fbgn, current):
        super().__init__(f"{fbgn} is a secondary id of {len(current)} current genes: {', '.join(current)}")
        self.current = current


def _digest_handle(f):
    md5, sha, n = hashlib.md5(), hashlib.sha256(), 0
    for block in iter(lambda: f.read(1 << 20), b""):
        md5.update(block); sha.update(block); n += len(block)
    return n, md5.hexdigest(), sha.hexdigest()


def _digest(path):
    with open(path, "rb") as f:
        return _digest_handle(f)


def _sidecar(path, url, n, md5, sha):
    """Write the sidecar from verified values unless it already says exactly that."""
    want = {"url": url, "release": RELEASE, "bytes": n, "md5": md5, "sha256": sha}
    try:
        with open(path + ".json") as f:
            if json.load(f) == want:
                return
    except (OSError, ValueError):
        pass                                          # missing or unreadable: rewrite it
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path) or ".", suffix=".json.part")
    with os.fdopen(fd, "w") as f:
        json.dump(want, f, indent=1)
    os.replace(tmp, path + ".json")


def fetch(name, dest=DEST):
    """Return the local path of a pinned file, downloading and verifying it if needed."""
    rel, size, md5 = FILES[name][:3]
    url, path = BASE + rel, os.path.join(dest, os.path.basename(rel))
    os.makedirs(dest, exist_ok=True)
    if os.path.exists(path):
        n, got_md5, sha = _digest(path)
        if (n, got_md5) == (size, md5):              # a bad cached copy falls through and is replaced
            _sidecar(path, url, n, got_md5, sha)
            return path
    fd, tmp = tempfile.mkstemp(dir=dest, suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out:
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
                    length = r.headers.get("Content-Length")
                    if r.status != 200 or length != str(size):     # a 206 or 304 is not the file
                        raise FlyBaseError(f"{url}: HTTP {r.status}, Content-Length {length}, pinned {size}")
                    got = 0
                    while got <= size:
                        block = r.read(min(1 << 20, size + 1 - got))
                        if not block:
                            break
                        got += len(block); out.write(block)
            except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
                raise FlyBaseError(f"{url}: {e}") from e
        n, got_md5, sha = _digest(tmp)
        if (n, got_md5) != (size, md5):
            raise FlyBaseError(f"{url}: {n} bytes, md5 {got_md5}; pinned {size} bytes, md5 {md5}")
        os.replace(tmp, path)
        _sidecar(path, url, n, got_md5, sha)
        return path
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def rows(name, dest=DEST):
    """Yield the data rows of a pinned file as lists of fields, checking its header, stamp and footer."""
    rel, size, md5, header, ncols, stamp, footer = FILES[name]
    path, comments, started, last = fetch(name, dest), [], False, None
    try:
        # verify and parse the same open handle, so the bytes parsed are the bytes checked
        with open(path, "rb") as raw, gzip.open(raw, "rt", encoding="utf-8", newline="\n") as f:
            if _digest_handle(raw)[:2] != (size, md5):
                raise FlyBaseError(f"{rel}: the cached file changed after it was verified")
            raw.seek(0)
            for i, line in enumerate(f, 1):
                line = line.rstrip("\n")
                if line == "":
                    continue
                if last is not None and last == footer:
                    raise FlyBaseError(f"{rel}:{i}: content after the footer")
                last = line
                if line.startswith("#"):
                    if started and line != footer:
                        raise FlyBaseError(f"{rel}:{i}: comment line inside the data")
                    if not started:
                        comments.append(line)
                    continue
                if not started:
                    if not comments or comments[-1] != header:
                        raise FlyBaseError(f"{rel}: column header is not the pinned one")
                    if stamp not in comments:
                        raise FlyBaseError(f"{rel}: release stamp is not {stamp!r}")
                    started = True
                fields = line.split("\t")
                if len(fields) != ncols:
                    raise FlyBaseError(f"{rel}:{i}: {len(fields)} fields, expected {ncols}")
                yield fields
    except (OSError, EOFError, UnicodeDecodeError) as e:
        raise FlyBaseError(f"{rel}: {e}") from e
    if not started:
        raise FlyBaseError(f"{rel}: no data rows")
    if footer is not None and last != footer:
        raise FlyBaseError(f"{rel}: the file does not end with its footer {footer!r}")


_tables = {}


def tables(dest=DEST):
    """Genes, secondary-id map and allele-to-gene map, built once from the pinned files."""
    if dest in _tables:
        return _tables[dest]
    genes = {}
    for fbid, org, symbol, fullname, _, _ in rows("synonyms", dest):
        if fbid.startswith("FBgn"):
            if not FBGN.fullmatch(fbid) or fbid in genes:
                raise FlyBaseError(f"synonyms: bad or repeated gene id {fbid!r}")
            genes[fbid] = {"fbgn": fbid, "organism": org, "symbol": symbol, "fullname": fullname}
    secondary = {}
    for _, _, current, older, _, _ in rows("annotation_ids", dest):
        if current not in genes:
            raise FlyBaseError(f"annotation_ids: {current} is not a current gene in the synonym table")
        for old in filter(None, older.split(",")):
            if not FBGN.fullmatch(old) or old in genes:
                raise FlyBaseError(f"annotation_ids: secondary id {old!r} is malformed or current")
            secondary.setdefault(old, set()).add(current)
    allele_gene = {}
    for fbal, allele_symbol, fbgn, _ in rows("allele_genes", dest):
        if not FBAL.fullmatch(fbal) or fbgn not in genes or fbal in allele_gene:
            raise FlyBaseError(f"allele_genes: bad, unknown-gene or repeated row {fbal} {fbgn}")
        allele_gene[fbal] = (fbgn, allele_symbol)
    _tables[dest] = (genes, secondary, allele_gene)
    return _tables[dest]


def resolve(fbgn, dest=DEST):
    """Current FBgn id(s) for an FBgn id: itself if current, the gene(s) it was merged into if secondary."""
    if not isinstance(fbgn, str) or not FBGN.fullmatch(fbgn):
        raise ValueError(f"not an FBgn id: {fbgn!r}")
    genes, secondary, _ = tables(dest)
    if fbgn in genes:
        return (fbgn,)
    if fbgn in secondary:
        return tuple(sorted(secondary[fbgn]))
    raise Unresolved(f"{fbgn}: not current in {RELEASE} and not a recorded secondary id of an annotated gene")


def gene(fbgn, dest=DEST):
    """The current gene record for an FBgn id. A secondary id the table lists against more than one
    current gene raises Ambiguous; a split whose other successors are not annotated is not visible."""
    current = resolve(fbgn, dest)
    if len(current) > 1:
        raise Ambiguous(fbgn, current)
    return dict(tables(dest)[0][current[0]], requested=fbgn, via_secondary=current[0] != fbgn)


def alleles(fbgn, dest=DEST):
    """{FBal: allele symbol} for every allele FlyBase assigns to the gene."""
    g = gene(fbgn, dest)["fbgn"]
    return {a: s for a, (gid, s) in tables(dest)[2].items() if gid == g}


def phenotypes(fbgn, dest=DEST):
    """Phenotype rows for every genotype that contains an allele of the gene."""
    mine, allele_gene, out = alleles(fbgn, dest), tables(dest)[2], []
    for symbols, ids, name, term, qual_names, qual_ids, ref in rows("phenotypes", dest):
        parts, names = re.split(r"[ /]", ids), re.split(r"[ /]", symbols)
        q_names, q_ids = qual_names.split("|"), qual_ids.split("|")
        quals = list(zip(q_names, q_ids)) if qual_names or qual_ids else []
        if (len(parts) != len(names) or len(q_names) != len(q_ids)
                or not all(n and QUALIFIER.fullmatch(q) for n, q in quals)
                or not all(p == "+" or (COMPONENT.fullmatch(p) and (p[:4] != "FBal" or p in allele_gene))
                           for p in parts)
                or not TERM.fullmatch(term) or not (ref == "unattributed" or FBRF.fullmatch(ref))):
            raise FlyBaseError(f"phenotypes: malformed row {ids!r} {term!r} {ref!r}")
        hits = sorted(set(parts) & set(mine))
        if hits:
            out.append({"genotype": symbols, "genotype_ids": ids, "alleles_of_gene": hits,
                        "phenotype": name, "term": term,
                        "qualifiers": quals,
                        "reference": ref})
    return out


def interactions(fbgn, dest=DEST):
    """Gene-level genetic interactions the gene takes part in, with its role kept."""
    g, genes, out = gene(fbgn, dest)["fbgn"], tables(dest)[0], []
    for s_sym, s_ids, i_sym, i_ids, kind, ref in rows("interactions", dest):
        start, other = s_ids.split("|"), i_ids.split("|")
        if (len(start) != len(s_sym.split("|")) or len(other) != len(i_sym.split("|"))
                or any(x not in genes for x in start + other)
                or kind not in ("suppressible", "enhanceable")
                or not (ref == "unattributed" or FBRF.fullmatch(ref))):
            raise FlyBaseError(f"interactions: malformed row {s_ids} {i_ids} {kind} {ref}")
        if g in start or g in other:
            role = "both" if g in start and g in other else "starting" if g in start else "interacting"
            out.append({"role": role, "starting": start,
                        "interacting": other, "type": kind, "reference": ref})
    return out
PYEOF
cat > tryit.py <<'PYEOF'
import gzip, io, os, sys, tempfile, urllib.request
sys.path.insert(0, os.getcwd())
import flybase as fb

def ok(cond, what):
    if not cond:
        sys.exit(f"FAIL: {what}")
    print("ok  ", what)

def raises(kind, fn, what):
    try:
        fn()
    except kind as e:
        print("ok  ", what, "->", type(e).__name__)
        return e
    except Exception as e:
        sys.exit(f"FAIL: {what}: raised {type(e).__name__}: {e}")
    sys.exit(f"FAIL: {what}: did not raise {kind.__name__}")

# --- live, against the pinned release FB2026_03 (durable: the release files never change) ---
genes, secondary, allele_gene = fb.tables()
ok((len(genes), len(secondary), len(allele_gene)) == (40905, 13889, 308912), "table sizes for FB2026_03")
ok(fb.resolve("FBgn0000008") == ("FBgn0000008",), "a current FBgn resolves to itself")
a = fb.gene("FBgn0034701")
ok((a["fbgn"], a["symbol"], a["requested"]) == ("FBgn0000008", "a", "FBgn0034701"),
   "secondary FBgn0034701 maps to arc (a), FBgn0000008")
e = raises(fb.Ambiguous, lambda: fb.gene("FBgn0052954"), "a split secondary id is refused")
ok(e.current == ("FBgn0000055", "FBgn0000056"), "the split names both current genes")
raises(fb.Unresolved, lambda: fb.resolve("FBgn9999999"), "an unknown FBgn is Unresolved, not empty")
raises(ValueError, lambda: fb.resolve("CG6741"), "an annotation id is not an FBgn")
al = fb.alleles("FBgn0000008")
ok(len(al) == 51 and al["FBal0117621"] == "a[7]", "51 alleles of a, including a[7]")
ph = fb.phenotypes("FBgn0000008")
ok(len(ph) == 64, "64 phenotype rows for genotypes carrying an allele of a")
row = [r for r in ph if r["genotype_ids"] == "FBab0029358/FBal0117621" and r["term"] == "FBbt:00004510"]
ok(len(row) == 1 and row[0]["alleles_of_gene"] == ["FBal0117621"] and row[0]["reference"] == "FBrf0127206",
   "Df(2R)a[EX1]/a[7] affects the ommatidium (FBrf0127206)")
pten = fb.interactions("FBgn0026379")
ok(len(pten) == 119, "119 interaction rows for Pten")
ok({"role": "starting", "starting": ["FBgn0026379"], "interacting": ["FBgn0010379"],
    "type": "suppressible", "reference": "FBrf0127089"} in pten,
   "Pten phenotypes are suppressed by Akt1 (FlyBase's documented example)")
ok({"role": "interacting", "starting": ["FBgn0015279"], "interacting": ["FBgn0026379"],
    "type": "enhanceable", "reference": "FBrf0127089"} in pten,
   "Pi3K92E phenotypes are enhanced by Pten: Pten's role there is interacting")

# --- stubbed failures: each guard must fire ---
dest = tempfile.mkdtemp(dir=".")

class Resp(io.BytesIO):
    def __init__(self, body, length, status=200):
        super().__init__(body); self.status = status; self.headers = {"Content-Length": length}
    def __enter__(self): return self
    def __exit__(self, *a): self.close()

real_urlopen, real_fetch = urllib.request.urlopen, fb.fetch
good = open(fb.fetch("annotation_ids"), "rb").read()
def serve(body, length, status=200):
    urllib.request.urlopen = lambda req, timeout=None: Resp(body, length, status)
serve(good, str(len(good)), 206)
raises(fb.FlyBaseError, lambda: fb.fetch("annotation_ids", dest), "a 206 reply, even with the right bytes")
serve(good, str(len(good) + 1))
raises(fb.FlyBaseError, lambda: fb.fetch("annotation_ids", dest), "a Content-Length other than the pinned size")
bad = bytearray(good); bad[100] ^= 1
serve(bytes(bad), str(len(good)))
raises(fb.FlyBaseError, lambda: fb.fetch("annotation_ids", dest), "same size, wrong md5")
serve(good + b"x", str(len(good)))
raises(fb.FlyBaseError, lambda: fb.fetch("annotation_ids", dest), "a body longer than the pinned size")
ok(os.listdir(dest) == [], "a failed download leaves nothing behind")
serve(good, str(len(good)))
p = fb.fetch("annotation_ids", dest)
open(p, "r+b").write(bytes(bad[:200]))                     # corrupt the cached copy in place
ok(fb.fetch("annotation_ids", dest) == p and open(p, "rb").read() == good, "a corrupt cache is fetched again")
open(p + ".json", "w").write('{"md5": "stale"')                # partial sidecar on a good file
fb.fetch("annotation_ids", dest)
import json
ok(json.load(open(p + ".json"))["md5"] == fb.FILES["annotation_ids"][2], "a partial sidecar is rewritten")
meta = json.load(open(p + ".json"))
open(p + ".json", "w").write(json.dumps(dict(meta, release="FB2026_04")))
fb.fetch("annotation_ids", dest)
ok(json.load(open(p + ".json"))["release"] == "FB2026_03", "a sidecar that disagrees is rewritten")
urllib.request.urlopen = real_urlopen

def gz(text):
    path = os.path.join(dest, "stub.tsv.gz")
    with gzip.open(path, "wt", encoding="utf-8") as f:
        f.write(text)
    return path
_, _, _, H, _, STAMP, FOOT = fb.FILES["interactions"]
head = "## FlyBase gene genetic interactions report\n" + STAMP + "\n"
row = "Pten\tFBgn0026379\tAkt1\tFBgn0010379\tsuppressible\tFBrf0127089\n"
def rows_of(text, pin=True):
    real_pins, path = fb.FILES["interactions"], gz(text)
    if pin:                                         # pin the stub's own bytes, as fetch() would have
        n, md5, _ = fb._digest(path)
        fb.FILES["interactions"] = (real_pins[0], n, md5) + real_pins[3:]
    fb.fetch = lambda name, d=None: path
    try:
        return list(fb.rows("interactions"))
    finally:
        fb.fetch, fb.FILES["interactions"] = real_fetch, real_pins
end = FOOT + "\n"
raises(fb.FlyBaseError, lambda: rows_of(head + H + "\n" + row + end, pin=False),
       "bytes that differ from the pins when parsed")
ok(rows_of(head + H + "\n" + row + end) == [row.rstrip("\n").split("\t")], "a well-formed file parses")
raises(fb.FlyBaseError, lambda: rows_of(head + H + "\n" + row), "a file cut before its footer")
raises(fb.FlyBaseError, lambda: rows_of(head + H + "\n" + row + "## Finished? no\n"), "a footer that is not the pinned one")
raises(fb.FlyBaseError, lambda: rows_of(head.replace("2026_03", "2026_04") + "# FB2026_03\n" + H + "\n" + row + end),
       "another release's datasource, with FB2026_03 mentioned elsewhere")
raises(fb.FlyBaseError, lambda: rows_of(head + H + "\n" + row + "\t\t\n" + end), "a line of empty fields")
raises(fb.FlyBaseError, lambda: rows_of(head + H.replace("Interaction_type", "Type") + "\n" + row + end), "a changed header")
raises(fb.FlyBaseError, lambda: rows_of(head + H + "\n" + row.replace("\tFBrf", "\t\tFBrf") + end), "a row with 7 fields")
raises(fb.FlyBaseError, lambda: rows_of(head + H + "\n" + row + "# note\n" + row + end), "a comment line inside the data")
raises(fb.FlyBaseError, lambda: rows_of(head + H + "\n" + row + end + row + end), "rows after the footer")
raises(fb.FlyBaseError, lambda: rows_of(head + H + "\n" + end), "a file with no data rows")

def with_rows(name, fields, call):
    real_rows = fb.rows
    fb.rows = lambda n, d=fb.DEST: iter([fields]) if n == name else real_rows(n, d)
    try:
        return call()
    finally:
        fb.rows = real_rows
raises(fb.FlyBaseError, lambda: with_rows("interactions",
       ["Pten", "FBgn0026379", "Akt1", "FBgn0010379", "rescues", "FBrf0127089"],
       lambda: fb.interactions("FBgn0026379")), "an unknown interaction type")
raises(fb.FlyBaseError, lambda: with_rows("interactions",
       ["Pten", "FBgn0026379", "Akt1", "FBgn0000000", "suppressible", "FBrf0127089"],
       lambda: fb.interactions("FBgn0026379")), "an interaction naming a gene that is not current")
raises(fb.FlyBaseError, lambda: with_rows("interactions",
       ["Pten|x", "FBgn0026379", "Akt1", "FBgn0010379", "suppressible", "FBrf0127089"],
       lambda: fb.interactions("FBgn0026379")), "interaction symbols and ids that disagree in number")
raises(fb.FlyBaseError, lambda: with_rows("phenotypes",
       ["a[7]", "FBal9999999", "viable", "FBcv:0000349", "", "", "FBrf0127206"],
       lambda: fb.phenotypes("FBgn0000008")), "a phenotype genotype with an allele no gene owns")
raises(fb.FlyBaseError, lambda: with_rows("phenotypes",
       ["a[7] b[1]", "FBal0117621", "viable", "FBcv:0000349", "", "", "FBrf0127206"],
       lambda: fb.phenotypes("FBgn0000008")), "genotype symbols and ids that disagree in number")
raises(fb.FlyBaseError, lambda: with_rows("phenotypes",
       ["a[7]", "FBal0117621", "viable", "FBcv:0000349", "maternal effect|germline clone", "FBcv:0000161",
        "FBrf0127206"], lambda: fb.phenotypes("FBgn0000008")), "qualifier names and ids that disagree in number")
raises(fb.FlyBaseError, lambda: with_rows("phenotypes",
       ["a[7]", "FBal0117621", "viable", "FBcv:0000349", "maternal effect", "", "FBrf0127206"],
       lambda: fb.phenotypes("FBgn0000008")), "a qualifier name without an ontology id")
raises(fb.FlyBaseError, lambda: with_rows("phenotypes",
       ["a[7]", "FBal0117621", "viable", "viable", "", "", "FBrf0127206"],
       lambda: fb.phenotypes("FBgn0000008")), "a phenotype term that is not an ontology id")
fb._tables.clear()
raises(fb.FlyBaseError, lambda: with_rows("allele_genes", ["FBal0000001", "x[1]", "FBgn0000000", "x"],
       fb.tables), "an allele assigned to a gene that is not current")
fb._tables.clear()
raises(fb.FlyBaseError, lambda: with_rows("annotation_ids", ["a", "Dmel", "FBgn0000008", "FBgn0000014", "CG6741", ""],
       fb.tables), "a secondary id that is also a current id")
fb._tables.clear()
print("all checks passed")
PYEOF
python3 -I tryit.py
```

Expect 41 `ok` lines ending in `all checks passed`. On 2026-12-15 the run took 30 to
50 seconds, most of it downloading. Each of 29 single-check mutations of the helper makes it
fail. One check is not tested: the read cap (`while got <= size`). A body that runs past the
pinned size also fails the md5 check, so removing the cap changes no result. It is there to
bound memory and disk.

## Sources

- FlyBase About, licences and availability: https://wiki.flybase.org/wiki/FlyBase:About
- FlyBase file formats: https://wiki.flybase.org/wiki/FlyBase:Downloads_Overview
- Release files: https://s3ftp.flybase.org/releases/FB2026_03/precomputed_files/
- Marygold SJ et al. (2026) FlyBase: Development and metamorphosis into the Alliance.
  *Genetics* iyag247. doi:10.1093/genetics/iyag247. PMID 42932930.
- Öztürk-Çolak A et al. (2024) FlyBase: updates to the *Drosophila* genes and genomes database.
  *Genetics* 227:iyad211. PMID 38301657.
