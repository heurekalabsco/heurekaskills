---
name: omnipath
description: Query OmniPath signalling prior knowledge — directed, signed protein interactions, kinase–substrate sites and ligand–receptor pairs from 100+ resources — keeping only evidence from resources OmniPath labels for commercial use, because the server's own licence filter has no effect. Rows carry sources, PMIDs and licences.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, protein-interaction, ppi, ligand]
covers: [omnipath, signalling network, signaling network, prior knowledge, causal interaction, directed interaction, signed interaction, stimulation, inhibition, activation, kinase substrate, enzyme substrate, phosphorylation, phosphosite, post-translational modification, ptm, ligand receptor, cell-cell communication, intercellular signalling, footprint analysis, decoupler, liana, corneto, protein interaction, human, uniprot accession, commercial use, licence filter, pypath, saez-rodriguez]
papers: [PMID:33749993, PMID:27898060]
access: [open]
datasets: ["https://omnipathdb.org/resources?format=json", "https://omnipathdb.org/interactions?partners=P04637&datasets=omnipath&organisms=9606&genesymbols=1&license=commercial&format=json&fields=sources,references,evidences,ncbi_tax_id_source,ncbi_tax_id_target", "https://omnipathdb.org/enzsub?organisms=9606&genesymbols=1&license=commercial&format=json&fields=sources,references,ncbi_tax_id&enzyme_substrate=AND&enzymes=P06493&substrates=P04637"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: omnipath-server 0.1.5 at omnipathdb.org (resource licence table of 228 resources, sha256 b28279401bfe…) / Python 3.14 standard library only / macOS arm64
  executed: 7
  unverified: 0
---

# OmniPath signalling prior knowledge, commercially usable part

OmniPath, from the Saez-Rodriguez group, merges about a hundred curated resources into one
human signalling network: who acts on whom, in which direction, whether it activates or
inhibits, which kinase modifies which residue, and which ligand binds which receptor. It is
the prior knowledge behind footprint and cell-communication methods such as decoupler and
LIANA.

**The data carries one licence per source resource, not one licence overall.** OmniPath's
own table at `/resources` labels each resource's purpose: on 2026-12-15, 166 of 228 were
labelled for commercial use and the rest academic or non-profit only (PhosphoSitePlus is CC
BY-NC-SA 3.0, HPRD has its own academic licence). **This skill keeps only evidence from
resources labelled commercial** and drops the rest, row by row. It does that itself, because
the server accepts `license=commercial` and ignores it: on 2026-12-15
`license=commercial` and `license=academic` returned byte-identical results for
interactions, enzyme–substrate, complexes, intercell and annotations. A query that relies on that parameter silently includes non-commercial data.

Two limits on what "commercial" means here. The labels are OmniPath's, not legal advice.
And they include share-alike (CC BY-SA, GPLv3), no-derivatives (CC BY-ND 3.0) and custom
terms (DSL, MPPI, "NAR Open Access", "Informal"), so check the per-source licence list that
every query hands back before you redistribute a table. The skill also refuses one labelling
inconsistency: `hprd_ProtMapper` is labelled CC BY 4.0, but it is a re-mining of HPRD, which
is academic-only, so it is excluded with HPRD.

**Nothing to obtain.** The web service at `https://omnipathdb.org` is keyless. Cite Türei et
al. 2021 (PMID 33749993) and the resources your rows come from.

Neighbouring skills: `string` scores functional association and `intact` gives raw
experimental interaction evidence, but neither says which way a signal flows or with what
sign; that is what OmniPath adds. `reactome` gives pathway context, and `uniprot` resolves
the accessions used here. SIGNOR is one of OmniPath's sources and is CC BY 4.0; go to it
directly when you need its full mechanism vocabulary.

## The helper

Standard library only. Save it next to your script; every block below imports it.

```bash
cat > omnipath_api.py <<'EOF'
"""OmniPath web service, filtered to resources OmniPath labels for commercial use.

The server accepts `license=commercial` but, measured 2026-12-15 on omnipath-server
0.1.5, returns identical results for every licence value. So the filtering is done
here, from each record's per-resource evidence and the /resources licence table.
"""
import hashlib
import http.client
import json
import re
import urllib.error
import urllib.parse
import urllib.request

BASE = "https://omnipathdb.org"
UA = "heurekaskills-omnipath/1.0"
MAX_BYTES = 100_000_000
ACC = re.compile(r"[OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9](?:[A-Z][A-Z0-9]{2}[0-9]){1,2}")
KINDS = ("directed", "positive", "negative", "undirected")


class OmniPathError(Exception):
    """Any failed, rejected, truncated or malformed reply."""


def get(path, params):
    """GET a JSON query. Bad queries come back as HTTP 200 with a nested error list."""
    url = f"{BASE}/{path}?" + urllib.parse.urlencode(params, safe=",")
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            ctype = r.headers.get_content_type()
            body = r.read(MAX_BYTES + 1)
    except urllib.error.HTTPError as e:
        raise OmniPathError(f"HTTP {e.code} for {url}") from e
    except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
        raise OmniPathError(f"request failed for {url}: {e}") from e
    if len(body) > MAX_BYTES:
        raise OmniPathError(f"reply over {MAX_BYTES} bytes for {url}; narrow the query")
    if ctype != "application/json":
        raise OmniPathError(f"expected application/json, got {ctype} for {url}")
    try:
        data = json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, ValueError) as e:
        raise OmniPathError(f"invalid or truncated JSON from {url}") from e
    if isinstance(data, list) and data and isinstance(data[0], list):
        raise OmniPathError(f"server rejected the query: {str(data[0][0])[:300]}")
    return data, url


def resources():
    """Licence table, {name: {purpose, license, url}}, plus the sha256 of the reply."""
    data, _ = get("resources", {"format": "json"})
    if not isinstance(data, dict) or len(data) < 100:
        raise OmniPathError("resources: expected a table of 100+ resources")
    out = {}
    for name, v in data.items():
        lic = v.get("license") if isinstance(v, dict) else None
        if not isinstance(lic, dict) or not isinstance(lic.get("purpose"), str):
            raise OmniPathError(f"resources: {name!r} has no licence purpose")
        out[name] = {"purpose": lic["purpose"], "license": lic.get("name"), "url": lic.get("url")}
    digest = hashlib.sha256(json.dumps(data, sort_keys=True).encode()).hexdigest()
    return out, digest


def usable(res):
    """Names labelled commercial, minus re-mined copies of a non-commercial primary
    (hprd_ProtMapper is labelled CC BY 4.0, but HPRD itself is academic-only)."""
    low = {k.lower(): k for k in res}
    ok = set()
    for name, lic in res.items():
        if lic["purpose"] != "commercial":
            continue
        primary = low.get(name.split("_")[0].lower())
        if primary and primary != name and res[primary]["purpose"] != "commercial":
            continue
        ok.add(name)
    return ok


def effective(names, ok):
    """Usable names in one record. An aggregator P (ProtMapper, MIMP...) listed with
    contributors X_P counts only if at least one contributor is usable."""
    names = set(names)
    keep = set()
    for n in names:
        if n not in ok:
            continue
        contrib = [x for x in names if x.endswith("_" + n)]
        if contrib and not any(x in ok for x in contrib):
            continue
        keep.add(n)
    return keep


def _accessions(ids):
    ids = list(dict.fromkeys(ids))
    if not ids:
        raise ValueError("give at least one UniProt accession")
    for a in ids:
        if not isinstance(a, str) or not ACC.fullmatch(a):
            raise ValueError(f"not a UniProt accession: {a!r}")
    return ids


def _name(e):
    return e["resource"] if e["via"] is None else f"{e['resource']}_{e['via']}"


def interactions(partners, res, datasets=("omnipath",)):
    """Human interactions touching any of `partners`, rebuilt from usable evidence only.

    Returns (rows, dropped, url). `dropped` counts evidence items removed because their
    resource is not usable commercially. Direction and sign come from the kept evidence.
    """
    ids = _accessions(partners)
    ds = set(datasets)
    params = {"partners": ",".join(ids), "datasets": ",".join(sorted(ds)), "organisms": "9606",
              "genesymbols": "1", "license": "commercial", "format": "json",
              "fields": "sources,references,evidences,ncbi_tax_id_source,ncbi_tax_id_target"}
    data, url = get("interactions", params)
    if not isinstance(data, list):
        raise OmniPathError("interactions: expected a list")
    ok = usable(res)
    want = set(ids)
    rows, dropped, seen = [], {}, set()
    for r in data:
        try:
            src, tgt, ev = r["source"], r["target"], r["evidences"]
            taxa = (r["ncbi_tax_id_source"], r["ncbi_tax_id_target"])
            items = [(k, e) for k in KINDS for e in ev[k]]
            ends = (ev["id_a"], ev["id_b"])
            names = {_name(e) for _, e in items if e["dataset"] in ds}
            refs_ok = all(isinstance(p, str) for _, e in items for p in e["references"])
        except (KeyError, TypeError) as e:
            raise OmniPathError(f"interactions: malformed record {str(r)[:200]}") from e
        if src not in want and tgt not in want:
            raise OmniPathError(f"interactions: {src}->{tgt} involves none of {ids}")
        if ends != (src, tgt) or taxa != (9606, 9606) or not refs_ok:
            raise OmniPathError(f"interactions: inconsistent record {src}->{tgt}")
        if (src, tgt) in seen:
            raise OmniPathError(f"interactions: {src}->{tgt} returned twice")
        seen.add((src, tgt))
        keep = effective(names, ok)
        for n in names - keep:
            dropped[n] = dropped.get(n, 0) + 1
        good = {k: [e for kk, e in items if kk == k and e["dataset"] in ds and _name(e) in keep]
                for k in KINDS}
        if not any(good.values()):
            continue
        rows.append({
            "source": src, "target": tgt,
            "source_genesymbol": r.get("source_genesymbol"), "target_genesymbol": r.get("target_genesymbol"),
            "directed": bool(good["directed"] or good["positive"] or good["negative"]),
            "stimulation": bool(good["positive"]),
            "inhibition": bool(good["negative"]),
            "n_stimulation": len({_name(e) for e in good["positive"]}),
            "n_inhibition": len({_name(e) for e in good["negative"]}),
            "sources": sorted({_name(e) for k in KINDS for e in good[k]}),
            "references": sorted({f"{_name(e)}:{p}" for k in KINDS for e in good[k] for p in e["references"]}),
        })
    return rows, dropped, url


def enzsub(res, enzymes=(), substrates=()):
    """Human enzyme-substrate (PTM) records. With both lists, both must match (AND);
    the server's default is OR. References are attributed to top-level resources only."""
    enz = _accessions(enzymes) if enzymes else []
    sub = _accessions(substrates) if substrates else []
    if not enz and not sub:
        raise ValueError("give enzymes, substrates or both")
    params = {"organisms": "9606", "genesymbols": "1", "license": "commercial", "format": "json",
              "fields": "sources,references,ncbi_tax_id",
              "enzyme_substrate": "AND" if enz and sub else "OR"}
    if enz:
        params["enzymes"] = ",".join(enz)
    if sub:
        params["substrates"] = ",".join(sub)
    data, url = get("enzsub", params)
    if not isinstance(data, list):
        raise OmniPathError("enzsub: expected a list")
    ok = usable(res)
    rows, dropped, seen = [], {}, set()
    for r in data:
        try:
            key = (r["enzyme"], r["substrate"], r["residue_type"], r["residue_offset"], r["modification"])
            srcs, refs, tax = r["sources"], r["references"], r["ncbi_tax_id"]
            names = set(srcs)
            reflist = [x for x in (refs or "").split(";") if x]
        except (KeyError, TypeError, AttributeError) as e:
            raise OmniPathError(f"enzsub: malformed record {str(r)[:200]}") from e
        if not isinstance(srcs, list) or not all(isinstance(s, str) for s in srcs) or tax != 9606:
            raise OmniPathError(f"enzsub: inconsistent record {key}")
        if (enz and key[0] not in enz) or (sub and key[1] not in sub):
            raise OmniPathError(f"enzsub: {key[0]}->{key[1]} is outside the query")
        if key in seen:
            raise OmniPathError(f"enzsub: {key} returned twice")
        seen.add(key)
        keep = effective(names, ok)
        for n in names - keep:
            dropped[n] = dropped.get(n, 0) + 1
        if not keep:
            continue
        rows.append({
            "enzyme": key[0], "substrate": key[1],
            "enzyme_genesymbol": r.get("enzyme_genesymbol"), "substrate_genesymbol": r.get("substrate_genesymbol"),
            "residue": f"{key[2]}{key[3]}", "modification": key[4],
            "sources": sorted(keep),
            "references": sorted(x for x in reflist if x.split(":", 1)[0] in keep),
        })
    return rows, dropped, url
EOF
```

What it does that a plain request does not:

- **Errors arrive as HTTP 200.** A bad parameter returns `[["Something is not entirely good: ..."]]`
  with status 200 and `application/json`. `get()` turns that into `OmniPathError`.
- **Long replies get cut off.** The server streams without a length and has ended a full
  dataset dump at 13.8 MB, mid-string. A truncated body is invalid JSON, so it raises rather
  than parsing as a short result. Replies over 100 MB are refused; narrow the query.
- **Licence filtering uses the `evidences` field**, which lists each supporting resource
  separately with its own sign, dataset and PMIDs. The helper keeps the usable evidence and
  rebuilds `directed`, `stimulation`, `inhibition` and `references` from it. On TP53's 344
  records, rebuilding from all evidence reproduced the server's own flags and references
  exactly, so the rule is OmniPath's, applied to fewer resources.
- **Aggregators count only through their contributors.** ProtMapper, MIMP and KEA re-mine
  other resources; a record lists both `ProtMapper` and `PhosphoSite_ProtMapper`. The helper
  keeps the aggregator only if at least one contributor it lists is usable.
- **Datasets are respected per evidence item.** A record in the `omnipath` dataset can carry
  evidence that belongs to `pathwayextra`; only evidence from the datasets you asked for is
  kept.

What it leaves out: the server's `consensus_direction`, `consensus_stimulation` and
`consensus_inhibition`. They are votes over all resources, non-commercial ones included, so
the helper reports `n_stimulation` and `n_inhibition`, the number of usable resources behind
each sign, and leaves the call to you.

An empty list means OmniPath has nothing for that query. It does not validate identifiers: an
accession it has never seen returns `[]`, the same as a protein with no interactions. Check
accessions with the `uniprot` skill first.

## The licence table

```python
from omnipath_api import resources, usable, get

res, digest = resources()
ok = usable(res)
print(f"{len(res)} resources, {len(ok)} usable commercially (licence table sha256 {digest[:12]})")
for name in ["SIGNOR", "IntAct", "PhosphoSite", "HPRD", "hprd_ProtMapper"]:
    lic = res[name]
    print(f"  {name:16} {lic['purpose']:11} {lic['license']:16} usable={name in ok}")

# The server's own licence switch: same rows whatever you pass.
q = {"partners": "P04637", "fields": "sources", "format": "json"}
a, _ = get("interactions", {**q, "license": "commercial"})
b, _ = get("interactions", {**q, "license": "academic"})
print("license=commercial and license=academic identical:", a == b)
```

Output on 2026-12-15:

```text
228 resources, 166 usable commercially (licence table sha256 b28279401bfe)
  SIGNOR           commercial  CC BY 4.0        usable=True
  IntAct           commercial  CC BY 4.0        usable=True
  PhosphoSite      academic    CC BY-NC-SA 3.0  usable=False
  HPRD             academic    HPRD             usable=False
  hprd_ProtMapper  commercial  CC BY 4.0        usable=False
license=commercial and license=academic identical: True
```

The last line is the reason this skill exists. If it ever prints `False`, the server has
started filtering; the helper's own filter still applies and does no harm.

## Directed, signed interactions

`partners` matches either end. Each row is one direction: MDM2 → TP53 and TP53 → MDM2 are
separate rows with separate evidence.

```python
from omnipath_api import resources, interactions

res, _ = resources()
rows, dropped, url = interactions(["P04637"], res)
print(f"{len(rows)} TP53 interactions with commercially usable evidence")
print("evidence dropped, by resource:", sorted(dropped.items(), key=lambda kv: -kv[1])[:5])
for r in rows:
    pair = (r["source_genesymbol"], r["target_genesymbol"])
    if pair in {("MDM2", "TP53"), ("TP53", "MDM2"), ("TP53", "BAX")}:
        sign = "inhibits" if r["inhibition"] and not r["stimulation"] else \
               "stimulates" if r["stimulation"] and not r["inhibition"] else "mixed or unsigned"
        print(f"  {pair[0]} -> {pair[1]}: {sign} "
              f"(+{r['n_stimulation']}/-{r['n_inhibition']} resources); "
              f"sources {', '.join(r['sources'])}; {len(r['references'])} references")
```

Output on 2026-12-15:

```text
332 TP53 interactions with commercially usable evidence
evidence dropped, by resource: [('HPRD', 100), ('HINT', 94), ('KEA', 36), ('PhosphoSite_KEA', 29), ('HPRD-phos', 28)]
  TP53 -> MDM2: stimulates (+1/-0 resources); sources BioGRID, DIP, InnateDB, IntAct, Lit-BM-17, SPIKE; 546 references
  MDM2 -> TP53: inhibits (+0/-2 resources); sources BioGRID, DIP, InnateDB, IntAct, Lit-BM-17, SIGNOR, SPIKE; 548 references
  TP53 -> BAX: stimulates (+2/-0 resources); sources SIGNOR, SPIKE; 3 references
```

Of the 344 records OmniPath returns for TP53, 12 have no usable evidence at all and are
dropped. `sources` and `references` cover every kept evidence item, including undirected
binding evidence from BioGRID and IntAct; the sign comes only from the signed items, which
is why MDM2 → TP53 has seven sources but `-2`.

## Enzyme–substrate sites

With both `enzymes` and `substrates`, the helper sends `enzyme_substrate=AND`. The server's
default is OR, which returns every substrate of the enzyme plus every enzyme of the substrate.

```python
from omnipath_api import resources, enzsub

res, _ = resources()
rows, dropped, url = enzsub(res, enzymes=["P06493"], substrates=["P04637"])
for r in sorted(rows, key=lambda r: int(r["residue"][1:])):
    print(f"CDK1 {r['modification']} of TP53 {r['residue']}: "
          f"{', '.join(r['sources'])}; {len(r['references'])} references")
print("dropped:", dict(sorted(dropped.items())))
```

Output on 2026-12-15:

```text
CDK1 phosphorylation of TP53 S313: ProtMapper, Sparser_ProtMapper; 1 references
CDK1 phosphorylation of TP53 S315: ProtMapper, REACH_ProtMapper, RLIMS-P_ProtMapper, SIGNOR, SIGNOR_ProtMapper, Sparser_ProtMapper; 10 references
CDK1 phosphorylation of TP53 S392: ProtMapper, Sparser_ProtMapper; 1 references
dropped: {'HPRD_MIMP': 2, 'KEA': 1, 'MIMP': 2, 'PhosphoSite': 1, 'PhosphoSite_MIMP': 2, 'PhosphoSite_ProtMapper': 1, 'phosphoELM_MIMP': 2}
```

Residue numbers are positions in the UniProt canonical sequence. Enzyme–substrate records
carry no per-evidence breakdown, so references are filtered by their resource prefix only.
That has one gap: references prefixed `ProtMapper:` are not split by contributor, so where a
record keeps ProtMapper through a usable contributor and also lists an unusable one (S315
lists `PhosphoSite_ProtMapper`, dropped), some `ProtMapper:` PMIDs may have reached
ProtMapper through PhosphoSitePlus. For a strict citation list, take the PMIDs of the
directly usable resources (here `SIGNOR:24173284`).

## Ligand–receptor pairs

Pass `datasets=("ligrecextra",)`. Receptors that are complexes come back with ids such as
`COMPLEX:P00533_P04626` and gene symbols joined by underscores (`EGFR_ERBB2`).

```python
from omnipath_api import resources, interactions

res, _ = resources()
rows, dropped, url = interactions(["P01133"], res, datasets=("ligrecextra",))
for r in rows:
    if r["source"] == "P01133":
        print(f"EGF -> {r['target_genesymbol']}: {len(r['sources'])} usable resources")
print("dropped:", dict(sorted(dropped.items())))
```

Output on 2026-12-15:

```text
EGF -> EGFR: 10 usable resources
EGF -> ERBB2: 5 usable resources
EGF -> ERBB3: 5 usable resources
EGF -> ADRB2: 2 usable resources
EGF -> CAV1: 5 usable resources
EGF -> LDLR: 2 usable resources
EGF -> FSHR: 4 usable resources
EGF -> ERBB4: 3 usable resources
EGF -> LRP2: 2 usable resources
EGF -> EGFR_ERBB2: 1 usable resources
dropped: {'Baccin2019': 5, 'DLRP_talklr': 1, 'HPMR_talklr': 1, 'HPRD_talklr': 3, 'Kirouac2010': 1, 'iTALK': 6}
```

The other datasets, `pathwayextra` and `kinaseextra`, go through the same function. The
transcription-factor datasets (`collectri`, `dorothea`, `tf_target`) were not tested here.

## Get the files

A filtered table plus a sidecar recording the query, the date, the hash of the licence table
it was filtered against, what was dropped, and the licence of every resource in the file.
Both are written to a temporary file and moved into place only when complete.

```python
import csv, datetime, hashlib, json, os, tempfile
from omnipath_api import resources, interactions

genes = ["P04637", "Q00987", "P38936"]          # TP53, MDM2, CDKN1A
res, digest = resources()
rows, dropped, url = interactions(genes, res)
if not rows:
    raise SystemExit("no usable interactions; nothing written")

def write_atomic(path, write):
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(os.path.abspath(path)), suffix=".part")
    try:
        with os.fdopen(fd, "w", newline="", encoding="utf-8") as fh:
            write(fh)
        os.replace(tmp, path)
    except BaseException:
        os.unlink(tmp)
        raise

cols = ["source", "target", "source_genesymbol", "target_genesymbol", "directed", "stimulation",
        "inhibition", "n_stimulation", "n_inhibition", "sources", "references"]
def tsv(fh):
    w = csv.writer(fh, delimiter="\t", lineterminator="\n")
    w.writerow(cols)
    for r in rows:
        w.writerow([";".join(r[c]) if isinstance(r[c], list) else r[c] for c in cols])
write_atomic("omnipath_interactions.tsv", tsv)

used = sorted({s for r in rows for s in r["sources"]})
side = {
    "file": "omnipath_interactions.tsv",
    "sha256": hashlib.sha256(open("omnipath_interactions.tsv", "rb").read()).hexdigest(),
    "rows": len(rows),
    "query_url": url,
    "retrieved": datetime.date.today().isoformat(),
    "resources_table_sha256": digest,
    "filter": "evidence kept only from resources OmniPath labels purpose=commercial, re-mined copies of non-commercial primaries excluded",
    "dropped_evidence": dict(sorted(dropped.items())),
    "licences": {s: {"license": res[s]["license"], "url": res[s]["url"]} for s in used},
}
write_atomic("omnipath_interactions.json", lambda fh: json.dump(side, fh, indent=1))
print(f"wrote {len(rows)} rows from {len(used)} resources to omnipath_interactions.tsv")
print("licences in this file:", sorted({v['license'] for v in side['licences'].values()}))
```

Output on 2026-12-15:

```text
wrote 660 rows from 21 resources to omnipath_interactions.tsv
licences in this file: ['CC BY 2.5', 'CC BY 4.0', 'CC BY-ND 3.0', 'CC BY-SA 3.0', 'DSL', 'GPLv3', 'MIT', 'MPPI', 'NAR Open Access']
```

OmniPath has no numbered releases. The web service is rebuilt in place, and its README at
`https://archive.omnipathdb.org/README.txt` dates each content update; the archive also keeps
a full dump of the current content (`omnipath_webservice_interactions__latest.tsv.gz`, 94.6
MB, last modified 2026-06-25). That dump has the same `evidences` column, so the same filter
applies to it; this skill does not download it. For reproducibility, keep the sidecar: its
`resources_table_sha256` changes whenever a resource's licence label does.

## Try it

**Data.** OmniPath's live web service, human (taxon 9606): the licence table, TP53's
interactions, and CDK1 → TP53 phosphorylation sites. Open, no account, reachable 2026-12-15.

**Run.** Writes the helper and the test into a fresh directory; about ten seconds.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > omnipath_api.py <<'EOF'
"""OmniPath web service, filtered to resources OmniPath labels for commercial use.

The server accepts `license=commercial` but, measured 2026-12-15 on omnipath-server
0.1.5, returns identical results for every licence value. So the filtering is done
here, from each record's per-resource evidence and the /resources licence table.
"""
import hashlib
import http.client
import json
import re
import urllib.error
import urllib.parse
import urllib.request

BASE = "https://omnipathdb.org"
UA = "heurekaskills-omnipath/1.0"
MAX_BYTES = 100_000_000
ACC = re.compile(r"[OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9](?:[A-Z][A-Z0-9]{2}[0-9]){1,2}")
KINDS = ("directed", "positive", "negative", "undirected")


class OmniPathError(Exception):
    """Any failed, rejected, truncated or malformed reply."""


def get(path, params):
    """GET a JSON query. Bad queries come back as HTTP 200 with a nested error list."""
    url = f"{BASE}/{path}?" + urllib.parse.urlencode(params, safe=",")
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            ctype = r.headers.get_content_type()
            body = r.read(MAX_BYTES + 1)
    except urllib.error.HTTPError as e:
        raise OmniPathError(f"HTTP {e.code} for {url}") from e
    except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
        raise OmniPathError(f"request failed for {url}: {e}") from e
    if len(body) > MAX_BYTES:
        raise OmniPathError(f"reply over {MAX_BYTES} bytes for {url}; narrow the query")
    if ctype != "application/json":
        raise OmniPathError(f"expected application/json, got {ctype} for {url}")
    try:
        data = json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, ValueError) as e:
        raise OmniPathError(f"invalid or truncated JSON from {url}") from e
    if isinstance(data, list) and data and isinstance(data[0], list):
        raise OmniPathError(f"server rejected the query: {str(data[0][0])[:300]}")
    return data, url


def resources():
    """Licence table, {name: {purpose, license, url}}, plus the sha256 of the reply."""
    data, _ = get("resources", {"format": "json"})
    if not isinstance(data, dict) or len(data) < 100:
        raise OmniPathError("resources: expected a table of 100+ resources")
    out = {}
    for name, v in data.items():
        lic = v.get("license") if isinstance(v, dict) else None
        if not isinstance(lic, dict) or not isinstance(lic.get("purpose"), str):
            raise OmniPathError(f"resources: {name!r} has no licence purpose")
        out[name] = {"purpose": lic["purpose"], "license": lic.get("name"), "url": lic.get("url")}
    digest = hashlib.sha256(json.dumps(data, sort_keys=True).encode()).hexdigest()
    return out, digest


def usable(res):
    """Names labelled commercial, minus re-mined copies of a non-commercial primary
    (hprd_ProtMapper is labelled CC BY 4.0, but HPRD itself is academic-only)."""
    low = {k.lower(): k for k in res}
    ok = set()
    for name, lic in res.items():
        if lic["purpose"] != "commercial":
            continue
        primary = low.get(name.split("_")[0].lower())
        if primary and primary != name and res[primary]["purpose"] != "commercial":
            continue
        ok.add(name)
    return ok


def effective(names, ok):
    """Usable names in one record. An aggregator P (ProtMapper, MIMP...) listed with
    contributors X_P counts only if at least one contributor is usable."""
    names = set(names)
    keep = set()
    for n in names:
        if n not in ok:
            continue
        contrib = [x for x in names if x.endswith("_" + n)]
        if contrib and not any(x in ok for x in contrib):
            continue
        keep.add(n)
    return keep


def _accessions(ids):
    ids = list(dict.fromkeys(ids))
    if not ids:
        raise ValueError("give at least one UniProt accession")
    for a in ids:
        if not isinstance(a, str) or not ACC.fullmatch(a):
            raise ValueError(f"not a UniProt accession: {a!r}")
    return ids


def _name(e):
    return e["resource"] if e["via"] is None else f"{e['resource']}_{e['via']}"


def interactions(partners, res, datasets=("omnipath",)):
    """Human interactions touching any of `partners`, rebuilt from usable evidence only.

    Returns (rows, dropped, url). `dropped` counts evidence items removed because their
    resource is not usable commercially. Direction and sign come from the kept evidence.
    """
    ids = _accessions(partners)
    ds = set(datasets)
    params = {"partners": ",".join(ids), "datasets": ",".join(sorted(ds)), "organisms": "9606",
              "genesymbols": "1", "license": "commercial", "format": "json",
              "fields": "sources,references,evidences,ncbi_tax_id_source,ncbi_tax_id_target"}
    data, url = get("interactions", params)
    if not isinstance(data, list):
        raise OmniPathError("interactions: expected a list")
    ok = usable(res)
    want = set(ids)
    rows, dropped, seen = [], {}, set()
    for r in data:
        try:
            src, tgt, ev = r["source"], r["target"], r["evidences"]
            taxa = (r["ncbi_tax_id_source"], r["ncbi_tax_id_target"])
            items = [(k, e) for k in KINDS for e in ev[k]]
            ends = (ev["id_a"], ev["id_b"])
            names = {_name(e) for _, e in items if e["dataset"] in ds}
            refs_ok = all(isinstance(p, str) for _, e in items for p in e["references"])
        except (KeyError, TypeError) as e:
            raise OmniPathError(f"interactions: malformed record {str(r)[:200]}") from e
        if src not in want and tgt not in want:
            raise OmniPathError(f"interactions: {src}->{tgt} involves none of {ids}")
        if ends != (src, tgt) or taxa != (9606, 9606) or not refs_ok:
            raise OmniPathError(f"interactions: inconsistent record {src}->{tgt}")
        if (src, tgt) in seen:
            raise OmniPathError(f"interactions: {src}->{tgt} returned twice")
        seen.add((src, tgt))
        keep = effective(names, ok)
        for n in names - keep:
            dropped[n] = dropped.get(n, 0) + 1
        good = {k: [e for kk, e in items if kk == k and e["dataset"] in ds and _name(e) in keep]
                for k in KINDS}
        if not any(good.values()):
            continue
        rows.append({
            "source": src, "target": tgt,
            "source_genesymbol": r.get("source_genesymbol"), "target_genesymbol": r.get("target_genesymbol"),
            "directed": bool(good["directed"] or good["positive"] or good["negative"]),
            "stimulation": bool(good["positive"]),
            "inhibition": bool(good["negative"]),
            "n_stimulation": len({_name(e) for e in good["positive"]}),
            "n_inhibition": len({_name(e) for e in good["negative"]}),
            "sources": sorted({_name(e) for k in KINDS for e in good[k]}),
            "references": sorted({f"{_name(e)}:{p}" for k in KINDS for e in good[k] for p in e["references"]}),
        })
    return rows, dropped, url


def enzsub(res, enzymes=(), substrates=()):
    """Human enzyme-substrate (PTM) records. With both lists, both must match (AND);
    the server's default is OR. References are attributed to top-level resources only."""
    enz = _accessions(enzymes) if enzymes else []
    sub = _accessions(substrates) if substrates else []
    if not enz and not sub:
        raise ValueError("give enzymes, substrates or both")
    params = {"organisms": "9606", "genesymbols": "1", "license": "commercial", "format": "json",
              "fields": "sources,references,ncbi_tax_id",
              "enzyme_substrate": "AND" if enz and sub else "OR"}
    if enz:
        params["enzymes"] = ",".join(enz)
    if sub:
        params["substrates"] = ",".join(sub)
    data, url = get("enzsub", params)
    if not isinstance(data, list):
        raise OmniPathError("enzsub: expected a list")
    ok = usable(res)
    rows, dropped, seen = [], {}, set()
    for r in data:
        try:
            key = (r["enzyme"], r["substrate"], r["residue_type"], r["residue_offset"], r["modification"])
            srcs, refs, tax = r["sources"], r["references"], r["ncbi_tax_id"]
            names = set(srcs)
            reflist = [x for x in (refs or "").split(";") if x]
        except (KeyError, TypeError, AttributeError) as e:
            raise OmniPathError(f"enzsub: malformed record {str(r)[:200]}") from e
        if not isinstance(srcs, list) or not all(isinstance(s, str) for s in srcs) or tax != 9606:
            raise OmniPathError(f"enzsub: inconsistent record {key}")
        if (enz and key[0] not in enz) or (sub and key[1] not in sub):
            raise OmniPathError(f"enzsub: {key[0]}->{key[1]} is outside the query")
        if key in seen:
            raise OmniPathError(f"enzsub: {key} returned twice")
        seen.add(key)
        keep = effective(names, ok)
        for n in names - keep:
            dropped[n] = dropped.get(n, 0) + 1
        if not keep:
            continue
        rows.append({
            "enzyme": key[0], "substrate": key[1],
            "enzyme_genesymbol": r.get("enzyme_genesymbol"), "substrate_genesymbol": r.get("substrate_genesymbol"),
            "residue": f"{key[2]}{key[3]}", "modification": key[4],
            "sources": sorted(keep),
            "references": sorted(x for x in reflist if x.split(":", 1)[0] in keep),
        })
    return rows, dropped, url
EOF
cat > tryit_test.py <<'EOF'
import io, json
import omnipath_api as op

# ---- live: the licence table and the filter rule
res, digest = op.resources()
ok = op.usable(res)
assert len(res) >= 200, len(res)
assert "SIGNOR" in ok and "IntAct" in ok
for name in ("PhosphoSite", "HPRD", "hprd_ProtMapper"):
    assert name in res and name not in ok, name
print(f"ok   licence table: {len(res)} resources, {len(ok)} usable; PhosphoSite, HPRD, hprd_ProtMapper excluded")

# ---- live: signed, directed interactions rebuilt from usable evidence
rows, dropped, _ = op.interactions(["P04637"], res)
by = {(r["source"], r["target"]): r for r in rows}
mdm2 = by[("Q00987", "P04637")]
assert mdm2["inhibition"] and not mdm2["stimulation"] and "SIGNOR" in mdm2["sources"], mdm2["sources"]
bax = by[("P04637", "Q07812")]
assert bax["stimulation"] and not bax["inhibition"] and bax["directed"]
assert all(s in ok for r in rows for s in r["sources"])
assert all(res[s]["purpose"] == "commercial" for r in rows for s in r["sources"])
assert all(ref.split(":", 1)[0] in r["sources"] for r in rows for ref in r["references"])
assert dropped.get("HPRD", 0) > 0
print(f"ok   TP53: {len(rows)} interactions; MDM2 -| TP53 (SIGNOR), TP53 -> BAX; no unusable source in any row")

# ---- live: enzyme-substrate, both ends required
ez, _, url = op.enzsub(res, enzymes=["P06493"], substrates=["P04637"])
assert "enzyme_substrate=AND" in url
s315 = [r for r in ez if r["residue"] == "S315" and r["modification"] == "phosphorylation"]
assert s315 and "SIGNOR" in s315[0]["sources"]
assert all(r["enzyme"] == "P06493" and r["substrate"] == "P04637" for r in ez)
print("ok   CDK1 phosphorylates TP53 S315 (SIGNOR); every row is CDK1 -> TP53")

# ---- observed, not asserted: the server's own licence switch
q = {"partners": "P04637", "fields": "sources", "format": "json"}
same = op.get("interactions", {**q, "license": "commercial"})[0] == op.get("interactions", {**q, "license": "academic"})[0]
print(f"note server license=commercial vs academic identical: {same} (True on 2026-12-15)")

# ---- stubbed failures
def raises(exc, fn, *a, **k):
    try:
        fn(*a, **k)
    except exc:
        return True
    raise AssertionError(f"{fn.__name__} did not raise {exc.__name__}")

class Reply:
    def __init__(self, body, ctype="application/json"):
        self.body, self.ctype = body, ctype
        self.headers = self
    def get_content_type(self):
        return self.ctype
    def read(self, n=-1):
        return self.body[:n] if n >= 0 else self.body
    def __enter__(self):
        return self
    def __exit__(self, *a):
        return False

real_urlopen = op.urllib.request.urlopen
def serve(body, ctype="application/json"):
    op.urllib.request.urlopen = lambda req, timeout=None: Reply(body, ctype)
try:
    serve(b'[\n["Something is not entirely good:\\n ==> Unknown argument: `x`"]]')
    raises(op.OmniPathError, op.get, "interactions", {})
    serve(b'[{"source": "P04637", "targ')
    raises(op.OmniPathError, op.get, "interactions", {})
    serve(b"[]", "text/plain")
    raises(op.OmniPathError, op.get, "interactions", {})
    serve(b"[]" + b" " * 64)
    old = op.MAX_BYTES; op.MAX_BYTES = 16
    raises(op.OmniPathError, op.get, "interactions", {})
    op.MAX_BYTES = old
    table = {f"R{i}": {"license": {"name": "CC BY 4.0", "purpose": "commercial"}} for i in range(150)}
    table["R7"] = {"license": {"name": "CC BY 4.0"}}
    serve(json.dumps(table).encode())
    raises(op.OmniPathError, op.resources)
finally:
    op.urllib.request.urlopen = real_urlopen
print("ok   stub: error list, truncated JSON, non-JSON type, oversize and a licence-less table all raise")

R = {"SIGNOR": "commercial", "IntAct": "commercial", "PhosphoSite": "academic",
     "ProtMapper": "commercial", "PhosphoSite_ProtMapper": "academic",
     "REACH_ProtMapper": "commercial", "HPRD": "academic", "hprd_ProtMapper": "commercial"}
fake = {k: {"purpose": v, "license": "x", "url": None} for k, v in R.items()}
okf = op.usable(fake)
assert "hprd_ProtMapper" not in okf and "SIGNOR" in okf
assert op.effective({"ProtMapper", "PhosphoSite_ProtMapper"}, okf) == set()
assert op.effective({"ProtMapper", "REACH_ProtMapper", "PhosphoSite_ProtMapper"}, okf) == {"ProtMapper", "REACH_ProtMapper"}

def ev(resource, via=None, dataset="omnipath", refs=("1",)):
    return {"resource": resource, "via": via, "dataset": dataset, "references": list(refs), "attrs": {}}
def rec(src, tgt, positive=(), negative=(), undirected=(), tax=(9606, 9606), ends=None):
    a, b = ends or (src, tgt)
    return {"source": src, "target": tgt, "ncbi_tax_id_source": tax[0], "ncbi_tax_id_target": tax[1],
            "evidences": {"id_a": a, "id_b": b, "directed": [], "positive": list(positive),
                          "negative": list(negative), "undirected": list(undirected)}}

real_get = op.get
def answer(data):
    op.get = lambda path, params: (data, "stub://" + path)
try:
    answer([rec("Q00987", "P04637", negative=[ev("SIGNOR"), ev("PhosphoSite")],
                positive=[ev("SIGNOR", dataset="pathwayextra")])])
    rows, dropped, _ = op.interactions(["P04637"], fake)
    assert rows[0]["inhibition"] and not rows[0]["stimulation"], rows[0]
    assert rows[0]["sources"] == ["SIGNOR"] and dropped == {"PhosphoSite": 1}
    answer([rec("Q00987", "P04637", negative=[ev("PhosphoSite")])])
    rows, dropped, _ = op.interactions(["P04637"], fake)
    assert rows == [] and dropped == {"PhosphoSite": 1}
    answer([rec("P0DP24", "P48995", negative=[ev("SIGNOR")])])
    raises(op.OmniPathError, op.interactions, ["P04637"], fake)
    answer([rec("Q00987", "P04637", negative=[ev("SIGNOR")])] * 2)
    raises(op.OmniPathError, op.interactions, ["P04637"], fake)
    answer([rec("Q00987", "P04637", negative=[ev("SIGNOR")], ends=("P04637", "Q00987"))])
    raises(op.OmniPathError, op.interactions, ["P04637"], fake)
    answer([rec("Q00987", "P04637", negative=[ev("SIGNOR")], tax=(10090, 10090))])
    raises(op.OmniPathError, op.interactions, ["P04637"], fake)
    answer([{"source": "Q00987", "target": "P04637"}])
    raises(op.OmniPathError, op.interactions, ["P04637"], fake)
    answer([{"enzyme": "P06493", "substrate": "O15392", "residue_type": "T", "residue_offset": 34,
             "modification": "phosphorylation", "sources": ["SIGNOR"], "references": "SIGNOR:1",
             "ncbi_tax_id": 9606}])
    raises(op.OmniPathError, op.enzsub, fake, enzymes=["P06493"], substrates=["P04637"])
    answer([{"enzyme": "P06493", "substrate": "P04637", "residue_type": "S", "residue_offset": 315,
             "modification": "phosphorylation", "sources": ["ProtMapper", "PhosphoSite_ProtMapper", "SIGNOR"],
             "references": "ProtMapper:9;SIGNOR:24173284", "ncbi_tax_id": 9606}])
    rows, dropped, _ = op.enzsub(fake, enzymes=["P06493"], substrates=["P04637"])
    assert rows[0]["sources"] == ["SIGNOR"] and rows[0]["references"] == ["SIGNOR:24173284"], rows[0]
finally:
    op.get = real_get
raises(ValueError, op.interactions, ["TP53"], fake)
print("ok   stub: unusable and other-dataset evidence dropped; foreign, duplicate, mismatched, mouse and malformed rows raise")
print("all checks passed")
EOF
python3 tryit_test.py
```

**Expect.**

- Invariants: no returned row cites a resource whose licence purpose is not `commercial`;
  every reference's prefix is one of the row's sources; PhosphoSite, HPRD and
  `hprd_ProtMapper` are excluded; every enzyme–substrate row is the requested pair. The stubbed
  part shows that an error list sent with HTTP 200, a truncated body, a non-JSON type, an
  oversized body, a licence table missing a purpose, a row involving neither partner, a
  duplicate row, mismatched evidence ends, a mouse row and a malformed row all raise, and that
  evidence from an unusable resource or another dataset never shapes a row.
- Observed values (2026-12-15, omnipath-server 0.1.5): 228 resources, 166 usable; 332 TP53
  interactions; MDM2 inhibits TP53 with SIGNOR among the sources; TP53 stimulates BAX; CDK1
  phosphorylates TP53 S315 per SIGNOR; and the server returns identical rows for
  `license=commercial` and `license=academic`.

```text
ok   licence table: 228 resources, 166 usable; PhosphoSite, HPRD, hprd_ProtMapper excluded
ok   TP53: 332 interactions; MDM2 -| TP53 (SIGNOR), TP53 -> BAX; no unusable source in any row
ok   CDK1 phosphorylates TP53 S315 (SIGNOR); every row is CDK1 -> TP53
note server license=commercial vs academic identical: True (True on 2026-12-15)
ok   stub: error list, truncated JSON, non-JSON type, oversize and a licence-less table all raise
ok   stub: unusable and other-dataset evidence dropped; foreign, duplicate, mismatched, mouse and malformed rows raise
all checks passed
```

Each of the helper's checks was removed in turn (18 mutations, including the dataset filter,
the aggregator rule, the re-mined-copy rule, the AND switch and the reference filter), and
this block failed every time.

## What this does not cover

- Complexes, intercell role annotations and the annotations query. The filter here was built
  and tested for interactions and enzyme–substrate records only.
- Mouse and rat. The helper asks for taxon 9606 and refuses rows from any other.
- The transcription-factor regulons (CollecTRI, DoRothEA), which were not tested.
