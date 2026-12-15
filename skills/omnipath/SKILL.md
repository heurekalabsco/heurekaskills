---
name: omnipath
description: Query OmniPath signalling prior knowledge — directed, signed protein interactions, kinase–substrate sites and ligand–receptor pairs — keeping only evidence from primary resources under permissive licences (CC BY, CC0, MIT, BSD, Apache), because the server's own licence filter has no effect. Rows carry sources, PMIDs and licences.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, protein-interaction, ppi, ligand]
covers: [omnipath, signalling network, signaling network, prior knowledge, causal interaction, directed interaction, signed interaction, stimulation, inhibition, activation, kinase substrate, enzyme substrate, phosphorylation, phosphosite, post-translational modification, ptm, ligand receptor, cell-cell communication, intercellular signalling, footprint analysis, decoupler, liana, corneto, protein interaction, human, uniprot accession, commercial use, licence filter, pypath, saez-rodriguez]
papers: [PMID:33749993, PMID:27898060]
access: [open]
datasets: ["https://omnipathdb.org/resources?format=json", "https://omnipathdb.org/interactions?partners=P04637&datasets=omnipath&organisms=9606&genesymbols=1&license=commercial&format=json&fields=sources,references,evidences,ncbi_tax_id_source,ncbi_tax_id_target", "https://omnipathdb.org/enzsub?organisms=9606&genesymbols=1&license=commercial&format=json&fields=sources,references,ncbi_tax_id&enzyme_substrate=AND&enzymes=P06493&substrates=P04637", "https://rest.uniprot.org/uniprotkb/P04637?fields=accession&format=json"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: omnipath-server 0.1.5 at omnipathdb.org (resource licence table of 228 resources, sha256 b28279401bfe…) / UniProt REST / Python 3.14 standard library only / macOS arm64
  executed: 7
  unverified: 0
---

# OmniPath signalling prior knowledge, permissively licensed part

OmniPath, from the Saez-Rodriguez group, merges about a hundred curated resources into one
human signalling network: who acts on whom, in which direction, whether it activates or
inhibits, which kinase modifies which residue, and which ligand binds which receptor. It is
the prior knowledge behind footprint and cell-communication methods such as decoupler and
LIANA.

**The data carries one licence per source resource, not one licence overall**, and this skill
keeps only part of it. OmniPath's `/resources` table names each resource's licence. The
helper keeps evidence only from resources whose licence is on a short allowlist (CC BY of any
version, CC0, MIT, BSD, Apache 2.0, ODbL) and drops everything else: non-commercial (CC BY-NC,
PhosphoSitePlus), no-derivatives (CC BY-ND, DIP), share-alike (CC BY-SA, GPLv3, LGPLv3),
custom terms (HPRD, DSL, MPPI, "NAR Open Access", "Informal"), and any resource with no licence
name. On 2026-12-15 that left 65 of 228 resources. "Usable" on this page means exactly that
allowlist; the licence names are OmniPath's, and the sidecar every export writes lists each
resource's licence and URL so you can check them.

The filtering happens here because the server's own switch does not work. It accepts
`license=commercial`, but on 2026-12-15 `license=commercial` and `license=academic` returned
byte-identical results for interactions, enzyme–substrate, complexes, intercell and annotations.
A query that relies on that parameter silently includes non-commercial data.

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
"""OmniPath web service, restricted to evidence from permissively licensed primary resources.

The server accepts `license=commercial` but, measured 2026-12-15 on omnipath-server
0.1.5, returns identical results for every licence value. So the filtering is done
here: an allowlist of licences, primary resources only, no aggregators.
"""
import hashlib
import http.client
import json
import re
import urllib.error
import urllib.parse
import urllib.request

BASE = "https://omnipathdb.org"
UNIPROT = "https://rest.uniprot.org/uniprotkb"
UA = "heurekaskills-omnipath/2.0"
MAX_BYTES = 100_000_000
ACC = re.compile(r"[OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9](?:[A-Z][A-Z0-9]{2}[0-9]){1,2}")
ALLOWED = re.compile(r"CC BY \d(?:\.\d)?|CC0 1\.0|MIT|BSD|Apache 2\.0|ODbL(?: \d\.\d)?")
PMID = re.compile(r"[0-9]+")
KINDS = ("directed", "positive", "negative", "undirected")


class OmniPathError(Exception):
    """Any failed, rejected, partial or malformed reply."""


class UnknownAccession(OmniPathError):
    """UniProt has no active entry for the accession."""


def _fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            status, ctype = r.status, r.headers.get_content_type()
            length = r.headers.get("Content-Length")
            body = r.read(MAX_BYTES + 1)
    except urllib.error.HTTPError as e:
        raise OmniPathError(f"HTTP {e.code} for {url}") from e
    except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
        raise OmniPathError(f"request failed for {url}: {e}") from e
    if status != 200:
        raise OmniPathError(f"HTTP {status} for {url}; only a complete 200 reply is accepted")
    if len(body) > MAX_BYTES:
        raise OmniPathError(f"reply over {MAX_BYTES} bytes for {url}; narrow the query")
    if length is not None and (not length.isdigit() or int(length) != len(body)):
        raise OmniPathError(f"short reply for {url}: {len(body)} bytes, header says {length}")
    if ctype != "application/json":
        raise OmniPathError(f"expected application/json, got {ctype} for {url}")
    try:
        return json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, ValueError) as e:
        raise OmniPathError(f"invalid or truncated JSON from {url}") from e


def get(path, params):
    """GET a query. Bad queries come back as HTTP 200 with a nested error list."""
    url = f"{BASE}/{path}?" + urllib.parse.urlencode(params, safe=",")
    data = _fetch(url)
    if isinstance(data, dict) and "error" in data:
        raise OmniPathError(f"server error: {str(data['error'])[:300]}")
    if isinstance(data, list) and not all(isinstance(x, dict) for x in data):
        raise OmniPathError(f"server rejected the query or sent a malformed list: {str(data)[:300]}")
    return data, url


def resources():
    """Licence table {name: {license, url, allowed}} and the sha256 of the reply."""
    data, _ = get("resources", {"format": "json"})
    if not isinstance(data, dict) or len(data) < 100:
        raise OmniPathError("resources: expected a table of 100+ resources")
    out = {}
    for name, v in data.items():
        lic = v.get("license") if isinstance(v, dict) else None
        if not isinstance(lic, dict):
            raise OmniPathError(f"resources: {name!r} has no licence record")
        lname, url = lic.get("name"), lic.get("url")
        out[name] = {"license": lname, "url": url,
                     "allowed": isinstance(lname, str) and bool(ALLOWED.fullmatch(lname))}
    # An aggregator re-distributes other resources: it is the Y of some X_Y entry.
    for name in data:
        if "_" in name and name.rsplit("_", 1)[1] in out:
            out[name.rsplit("_", 1)[1]]["allowed"] = False
            out[name]["allowed"] = False
    digest = hashlib.sha256(json.dumps(data, sort_keys=True).encode()).hexdigest()
    return out, digest


def allowed(res):
    """Names of primary resources under an allowlisted licence."""
    return {name for name, v in res.items() if v["allowed"]}


def uniprot_status(acc):
    """'active', or raise UnknownAccession (never assigned, deleted, demerged)."""
    url = f"{UNIPROT}/{acc}?fields=accession&format=json"
    try:
        data = _fetch(url)
    except OmniPathError as e:
        if str(e).startswith("HTTP 404"):
            raise UnknownAccession(f"{acc}: UniProt has no such entry") from e
        raise
    if not isinstance(data, dict) or data.get("primaryAccession") != acc:
        raise OmniPathError(f"UniProt answered for something other than {acc}")
    if data.get("entryType") == "Inactive":
        raise UnknownAccession(f"{acc}: inactive in UniProt ({data.get('inactiveReason')})")
    return "active"


def _accessions(ids):
    ids = list(dict.fromkeys(ids))
    if not ids:
        raise ValueError("give at least one UniProt accession")
    for a in ids:
        if not isinstance(a, str) or not ACC.fullmatch(a):
            raise ValueError(f"not a UniProt accession: {a!r}")
    return ids


def _evidence(r):
    """Validated evidence items of one interaction record, as (kind, item) pairs."""
    ev = r["evidences"]
    if not isinstance(ev, dict) or (ev["id_a"], ev["id_b"]) != (r["source"], r["target"]):
        raise OmniPathError(f"interactions: evidence does not match {r['source']}->{r['target']}")
    items = []
    for k in KINDS:
        if not isinstance(ev[k], list):
            raise OmniPathError(f"interactions: evidence {k} is not a list")
        for e in ev[k]:
            refs = e["references"]
            if not isinstance(e["resource"], str) or not isinstance(e["dataset"], str) or \
                    not (e["via"] is None or isinstance(e["via"], str)) or not isinstance(refs, list) or \
                    not all(isinstance(p, str) and PMID.fullmatch(p) for p in refs):
                raise OmniPathError(f"interactions: malformed evidence {str(e)[:200]}")
            items.append((k, e))
    return items


def interactions(partners, res, datasets=("omnipath",)):
    """Human interactions touching any of `partners`, rebuilt from allowlisted primary evidence.

    Returns (rows, dropped, url). `dropped` counts evidence items removed, by resource name
    (composites appear as resource_via). A row with no kept directed or signed item is undirected.
    """
    ids = _accessions(partners)
    ds = set(datasets)
    params = {"partners": ",".join(ids), "datasets": ",".join(sorted(ds)), "organisms": "9606",
              "genesymbols": "1", "license": "commercial", "format": "json",
              "fields": "sources,references,evidences,ncbi_tax_id_source,ncbi_tax_id_target"}
    data, url = get("interactions", params)
    if not isinstance(data, list):
        raise OmniPathError("interactions: expected a list")
    ok = allowed(res)
    want = set(ids)
    rows, dropped, seen = [], {}, set()
    for r in data:
        try:
            src, tgt = r["source"], r["target"]
            taxa = (r["ncbi_tax_id_source"], r["ncbi_tax_id_target"])
            items = _evidence(r)
            items = [(k, e) for k, e in items if e["dataset"] in ds]
        except (KeyError, TypeError) as e:
            raise OmniPathError(f"interactions: malformed record {str(r)[:200]}") from e
        if src not in want and tgt not in want:
            raise OmniPathError(f"interactions: {src}->{tgt} involves none of {ids}")
        if taxa != (9606, 9606):
            raise OmniPathError(f"interactions: {src}->{tgt} is not human")
        if (src, tgt) in seen:
            raise OmniPathError(f"interactions: {src}->{tgt} returned twice")
        seen.add((src, tgt))
        kept = {k: [] for k in KINDS}
        for k, e in items:
            if e["via"] is None and e["resource"] in ok:
                kept[k].append(e)
            else:
                name = e["resource"] if e["via"] is None else f"{e['resource']}_{e['via']}"
                dropped[name] = dropped.get(name, 0) + 1
        if not any(kept.values()):
            continue
        signed = kept["positive"] + kept["negative"] + kept["directed"]
        rows.append({
            "source": src, "target": tgt,
            "source_genesymbol": r.get("source_genesymbol"), "target_genesymbol": r.get("target_genesymbol"),
            "directed": bool(signed),
            "stimulation": bool(kept["positive"]),
            "inhibition": bool(kept["negative"]),
            "n_stimulation": len({e["resource"] for e in kept["positive"]}),
            "n_inhibition": len({e["resource"] for e in kept["negative"]}),
            "sources": sorted({e["resource"] for k in KINDS for e in kept[k]}),
            "references": sorted({f"{e['resource']}:{p}" for k in KINDS for e in kept[k] for p in e["references"]}),
        })
    return rows, dropped, url


def enzsub(res, enzymes=(), substrates=()):
    """Human enzyme-substrate (PTM) records from allowlisted primary resources.
    With both lists, both must match (AND); the server's default is OR."""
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
    ok = allowed(res)
    rows, dropped, seen = [], {}, set()
    for r in data:
        try:
            key = (r["enzyme"], r["substrate"], r["residue_type"], r["residue_offset"], r["modification"])
            srcs, refs, tax = r["sources"], r["references"], r["ncbi_tax_id"]
        except (KeyError, TypeError) as e:
            raise OmniPathError(f"enzsub: malformed record {str(r)[:200]}") from e
        if not isinstance(srcs, list) or not all(isinstance(s, str) for s in srcs) or tax != 9606:
            raise OmniPathError(f"enzsub: inconsistent record {key}")
        if refs is None:
            refs = ""
        if not isinstance(refs, str):
            raise OmniPathError(f"enzsub: references are not a string for {key}")
        reflist = [x for x in refs.split(";") if x]
        if not all(":" in x and PMID.fullmatch(x.split(":", 1)[1]) for x in reflist):
            raise OmniPathError(f"enzsub: malformed references for {key}: {refs[:200]}")
        if (enz and key[0] not in enz) or (sub and key[1] not in sub):
            raise OmniPathError(f"enzsub: {key[0]}->{key[1]} is outside the query")
        if key in seen:
            raise OmniPathError(f"enzsub: {key} returned twice")
        seen.add(key)
        keep = {s for s in srcs if s in ok}
        for s in set(srcs) - keep:
            dropped[s] = dropped.get(s, 0) + 1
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
  with status 200 and `application/json`. `get()` raises `OmniPathError` for that, for any list
  that is not a list of records, and for a JSON object with an `error` key.
- **Only a complete 200 reply counts.** A 206, a body shorter than its `Content-Length`, a
  non-JSON type, invalid JSON or a body over 100 MB raises. The server streams long replies
  without a length and has ended a full dataset dump at 13.8 MB mid-string; that arrives as
  invalid JSON and raises rather than parsing as a short result.
- **Primary resources only.** OmniPath also carries composites, named `X_Y`, where resource `Y`
  re-mined resource `X` (`PhosphoSite_ProtMapper`), and aggregators, the `Y`s themselves
  (ProtMapper, MIMP, KEA, talklr, LRdb, SignaLink3, CollecTRI, DoRothEA, Baccin2019, Cellinker).
  Their direction, sign and references cannot be separated by contributor, so the helper drops
  all of them, whatever their licence label: `hprd_ProtMapper` is labelled CC BY 4.0 but is a
  re-mining of HPRD. On TP53 this costs 2 records (324 would survive the licence allowlist
  alone; 322 survive both).
- **Each row is rebuilt from the kept evidence items' own fields.** The `evidences` field lists
  every supporting resource with its own sign, dataset and PMIDs. `directed`, `stimulation`,
  `inhibition`, `sources` and `references` come only from kept items, and a row with no kept
  directed or signed item is undirected. Each source counts once per sign. Only evidence from
  the datasets you asked for is used: a record in the `omnipath` dataset can carry items that
  belong to `pathwayextra`.
- **References are checked.** Each evidence item's references must be a list of PMID strings;
  anything else raises rather than turning into made-up citations.

What it leaves out: the server's `consensus_direction`, `consensus_stimulation` and
`consensus_inhibition`. They are votes over all resources, excluded ones included, so the
helper reports `n_stimulation` and `n_inhibition`, the number of kept resources behind each
sign, and leaves the call to you.

An empty result does not mean the protein is unknown. OmniPath does not validate identifiers,
so an accession it has never seen returns `[]`, the same as a protein with no interactions.
`uniprot_status()` tells them apart: it raises `UnknownAccession` for an accession UniProt has
never assigned (HTTP 404) or has made inactive (deleted or demerged). The export below runs it
on every queried accession that comes back with nothing.

## The licence table

```python
from omnipath_api import resources, allowed, get

res, digest = resources()
ok = allowed(res)
print(f"{len(res)} resources, {len(ok)} allowlisted primaries (licence table sha256 {digest[:12]})")
for name in ["SIGNOR", "IntAct", "DIP", "PhosphoSite", "hprd_ProtMapper", "ProtMapper"]:
    v = res[name]
    print(f"  {name:16} {v['license']:16} allowed={v['allowed']}")

# The server's own licence switch: same rows whatever you pass.
q = {"partners": "P04637", "fields": "sources", "format": "json"}
a, _ = get("interactions", {**q, "license": "commercial"})
b, _ = get("interactions", {**q, "license": "academic"})
if not a or not b:
    raise SystemExit("probe returned nothing; cannot compare")
print(f"license=commercial and license=academic identical over {len(a)} rows:", a == b)
```

Output on 2026-12-15:

```text
228 resources, 65 allowlisted primaries (licence table sha256 b28279401bfe)
  SIGNOR           CC BY 4.0        allowed=True
  IntAct           CC BY 4.0        allowed=True
  DIP              CC BY-ND 3.0     allowed=False
  PhosphoSite      CC BY-NC-SA 3.0  allowed=False
  hprd_ProtMapper  CC BY 4.0        allowed=False
  ProtMapper       CC BY 4.0        allowed=False
license=commercial and license=academic identical over 344 rows: True
```

The last line is the reason the filter lives in the helper. If it ever prints `False`, the
server has started filtering; the helper's allowlist still applies.

## Directed, signed interactions

`partners` matches either end. Each row is one direction: MDM2 → TP53 and TP53 → MDM2 are
separate rows with separate evidence.

```python
from omnipath_api import resources, interactions

res, _ = resources()
rows, dropped, url = interactions(["P04637"], res)
print(f"{len(rows)} TP53 interactions with allowlisted primary evidence")
print("evidence dropped, by resource:", sorted(dropped.items(), key=lambda kv: -kv[1])[:6])
for r in rows:
    pair = (r["source_genesymbol"], r["target_genesymbol"])
    if pair in {("MDM2", "TP53"), ("TP53", "MDM2"), ("TP53", "BAX")}:
        if not r["directed"]:
            sign = "undirected"
        elif r["stimulation"] != r["inhibition"]:
            sign = "stimulates" if r["stimulation"] else "inhibits"
        else:
            sign = "directed, mixed or unsigned"
        print(f"  {pair[0]} -> {pair[1]}: {sign} "
              f"(+{r['n_stimulation']}/-{r['n_inhibition']} resources); "
              f"sources {', '.join(r['sources'])}; {len(r['references'])} references")
```

Output on 2026-12-15:

```text
322 TP53 interactions with allowlisted primary evidence
evidence dropped, by resource: [('HPRD', 100), ('HINT', 94), ('KEA', 36), ('PhosphoSite_KEA', 29), ('HPRD-phos', 28), ('HPRD_KEA', 21)]
  TP53 -> MDM2: stimulates (+1/-0 resources); sources BioGRID, IntAct, Lit-BM-17, SPIKE; 522 references
  MDM2 -> TP53: inhibits (+0/-2 resources); sources BioGRID, IntAct, Lit-BM-17, SIGNOR, SPIKE; 524 references
  TP53 -> BAX: stimulates (+2/-0 resources); sources SIGNOR, SPIKE; 3 references
```

OmniPath returns 344 records for TP53; 322 keep at least one allowlisted primary evidence item.
`sources` and `references` cover every kept item, including undirected binding evidence from
BioGRID and IntAct; the sign comes only from the signed items, which is why MDM2 → TP53 has
five sources but `-2`.

## Enzyme–substrate sites

With both `enzymes` and `substrates`, the helper sends `enzyme_substrate=AND`. The server's
default is OR, which returns every substrate of the enzyme plus every enzyme of the substrate.

```python
from omnipath_api import resources, enzsub

res, _ = resources()
rows, dropped, url = enzsub(res, enzymes=["P06493"], substrates=["P04637"])
for r in sorted(rows, key=lambda r: int(r["residue"][1:])):
    print(f"CDK1 {r['modification']} of TP53 {r['residue']}: {', '.join(r['sources'])}; {', '.join(r['references'])}")
print("dropped:", dict(sorted(dropped.items())))
```

Output on 2026-12-15:

```text
CDK1 phosphorylation of TP53 S315: SIGNOR; SIGNOR:24173284
dropped: {'HPRD_MIMP': 2, 'KEA': 1, 'MIMP': 2, 'PhosphoSite': 1, 'PhosphoSite_MIMP': 2, 'PhosphoSite_ProtMapper': 1, 'ProtMapper': 3, 'REACH_ProtMapper': 1, 'RLIMS-P_ProtMapper': 1, 'SIGNOR_ProtMapper': 1, 'Sparser_ProtMapper': 3, 'phosphoELM_MIMP': 2}
```

Residue numbers are positions in the UniProt canonical sequence. Most kinase–substrate data in
OmniPath comes through aggregators (ProtMapper, MIMP, KEA) or from non-commercial resources
(PhosphoSitePlus, HPRD, phospho.ELM), so the allowlist keeps little of it: of the three CDK1
sites on TP53 that OmniPath lists, only S315 has evidence from an allowlisted primary resource.
References are kept only when their prefix is a kept source.

## Ligand–receptor pairs

Pass `datasets=("ligrecextra",)`. Receptors that are complexes come back with ids such as
`COMPLEX:P00533_P04626`.

```python
from omnipath_api import resources, interactions

res, _ = resources()
rows, dropped, url = interactions(["P01133"], res, datasets=("ligrecextra",))
for r in rows:
    if r["source"] == "P01133":
        print(f"EGF -> {r['target_genesymbol']}: {len(r['sources'])} allowlisted resources")
print("dropped:", dict(sorted(dropped.items())))
```

Output on 2026-12-15:

```text
EGF -> EGFR: 4 allowlisted resources
EGF -> ERBB2: 2 allowlisted resources
EGF -> ERBB3: 2 allowlisted resources
EGF -> CAV1: 1 allowlisted resources
EGF -> ERBB4: 1 allowlisted resources
dropped: {'Baccin2019': 5, 'CellCall': 8, 'CellChatDB': 2, 'DLRP_talklr': 1, 'Fantom5_LRdb': 2, 'Guide2Pharma': 1, 'Guide2Pharma_talklr': 1, 'HPMR_talklr': 1, 'HPRD_talklr': 3, 'Kirouac2010': 1, 'LRdb': 5, 'Ramilowski2015_Baccin2019': 5, 'Reactome_LRdb': 3, 'STRING_talklr': 5, 'iTALK': 6, 'talklr': 5}
```

The ligand–receptor resources are hit hardest by the allowlist: CellChatDB is GPLv3,
Guide to Pharmacology's entry is CC BY-SA 3.0, CellCall is Artistic-2.0, and talklr, LRdb and
Baccin2019 are aggregators.
On 2026-12-15 EGF kept 5 receptors.

`pathwayextra` and `kinaseextra` go through the same function. The transcription-factor
datasets (`collectri`, `dorothea`, `tf_target`) were not tested here, and CollecTRI and
DoRothEA are aggregators, so the allowlist would drop their own evidence.

## Get the files

A filtered table plus a sidecar recording the query, the date, the hash of the licence table
it was filtered against, which queried accessions had no interactions (each checked active in
UniProt first), what was dropped, and the licence and URL of every resource in the file. Both
are written to a temporary file and moved into place only when complete.

```python
import csv, datetime, hashlib, json, os, tempfile
from omnipath_api import resources, interactions, uniprot_status

genes = ["P04637", "Q00987", "P38936"]          # TP53, MDM2, CDKN1A
res, digest = resources()
rows, dropped, url = interactions(genes, res)
touched = {r["source"] for r in rows} | {r["target"] for r in rows}
none = [g for g in genes if g not in touched]
for g in none:
    uniprot_status(g)                          # raises UnknownAccession for an unknown id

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
    "filter": "evidence kept only from primary resources (no composites or aggregators) whose licence "
              "is CC BY, CC0, MIT, BSD, Apache 2.0 or ODbL",
    "no_interactions": none,
    "dropped_evidence": dict(sorted(dropped.items())),
    "licences": {s: {"license": res[s]["license"], "url": res[s]["url"]} for s in used},
}
write_atomic("omnipath_interactions.json", lambda fh: json.dump(side, fh, indent=1))
print(f"wrote {len(rows)} rows from {len(used)} resources to omnipath_interactions.tsv")
print("licences in this file:", sorted({v['license'] for v in side['licences'].values()}))
print("queried accessions with no interactions (checked active in UniProt):", none)
```

Output on 2026-12-15:

```text
wrote 644 rows from 11 resources to omnipath_interactions.tsv
licences in this file: ['CC BY 2.5', 'CC BY 4.0', 'MIT']
queried accessions with no interactions (checked active in UniProt): []
```

OmniPath has no numbered releases. The web service is rebuilt in place, and its README at
`https://archive.omnipathdb.org/README.txt` dates each content update; the archive also keeps
a full dump of the current content (`omnipath_webservice_interactions__latest.tsv.gz`, 94.6
MB, last modified 2026-06-25) with the same `evidences` column. This skill does not download
it. For reproducibility, keep the sidecar: its `resources_table_sha256` changes whenever a
resource's licence entry does.

## Try it

**Data.** OmniPath's live web service, human (taxon 9606): the licence table, TP53's
interactions, CDK1 → TP53 phosphorylation sites, and two UniProt accession checks. Open, no
account, reachable 2026-12-15.

**Run.** Writes the helper and the test into a fresh directory; about fifteen seconds.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > omnipath_api.py <<'EOF'
"""OmniPath web service, restricted to evidence from permissively licensed primary resources.

The server accepts `license=commercial` but, measured 2026-12-15 on omnipath-server
0.1.5, returns identical results for every licence value. So the filtering is done
here: an allowlist of licences, primary resources only, no aggregators.
"""
import hashlib
import http.client
import json
import re
import urllib.error
import urllib.parse
import urllib.request

BASE = "https://omnipathdb.org"
UNIPROT = "https://rest.uniprot.org/uniprotkb"
UA = "heurekaskills-omnipath/2.0"
MAX_BYTES = 100_000_000
ACC = re.compile(r"[OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9](?:[A-Z][A-Z0-9]{2}[0-9]){1,2}")
ALLOWED = re.compile(r"CC BY \d(?:\.\d)?|CC0 1\.0|MIT|BSD|Apache 2\.0|ODbL(?: \d\.\d)?")
PMID = re.compile(r"[0-9]+")
KINDS = ("directed", "positive", "negative", "undirected")


class OmniPathError(Exception):
    """Any failed, rejected, partial or malformed reply."""


class UnknownAccession(OmniPathError):
    """UniProt has no active entry for the accession."""


def _fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            status, ctype = r.status, r.headers.get_content_type()
            length = r.headers.get("Content-Length")
            body = r.read(MAX_BYTES + 1)
    except urllib.error.HTTPError as e:
        raise OmniPathError(f"HTTP {e.code} for {url}") from e
    except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
        raise OmniPathError(f"request failed for {url}: {e}") from e
    if status != 200:
        raise OmniPathError(f"HTTP {status} for {url}; only a complete 200 reply is accepted")
    if len(body) > MAX_BYTES:
        raise OmniPathError(f"reply over {MAX_BYTES} bytes for {url}; narrow the query")
    if length is not None and (not length.isdigit() or int(length) != len(body)):
        raise OmniPathError(f"short reply for {url}: {len(body)} bytes, header says {length}")
    if ctype != "application/json":
        raise OmniPathError(f"expected application/json, got {ctype} for {url}")
    try:
        return json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, ValueError) as e:
        raise OmniPathError(f"invalid or truncated JSON from {url}") from e


def get(path, params):
    """GET a query. Bad queries come back as HTTP 200 with a nested error list."""
    url = f"{BASE}/{path}?" + urllib.parse.urlencode(params, safe=",")
    data = _fetch(url)
    if isinstance(data, dict) and "error" in data:
        raise OmniPathError(f"server error: {str(data['error'])[:300]}")
    if isinstance(data, list) and not all(isinstance(x, dict) for x in data):
        raise OmniPathError(f"server rejected the query or sent a malformed list: {str(data)[:300]}")
    return data, url


def resources():
    """Licence table {name: {license, url, allowed}} and the sha256 of the reply."""
    data, _ = get("resources", {"format": "json"})
    if not isinstance(data, dict) or len(data) < 100:
        raise OmniPathError("resources: expected a table of 100+ resources")
    out = {}
    for name, v in data.items():
        lic = v.get("license") if isinstance(v, dict) else None
        if not isinstance(lic, dict):
            raise OmniPathError(f"resources: {name!r} has no licence record")
        lname, url = lic.get("name"), lic.get("url")
        out[name] = {"license": lname, "url": url,
                     "allowed": isinstance(lname, str) and bool(ALLOWED.fullmatch(lname))}
    # An aggregator re-distributes other resources: it is the Y of some X_Y entry.
    for name in data:
        if "_" in name and name.rsplit("_", 1)[1] in out:
            out[name.rsplit("_", 1)[1]]["allowed"] = False
            out[name]["allowed"] = False
    digest = hashlib.sha256(json.dumps(data, sort_keys=True).encode()).hexdigest()
    return out, digest


def allowed(res):
    """Names of primary resources under an allowlisted licence."""
    return {name for name, v in res.items() if v["allowed"]}


def uniprot_status(acc):
    """'active', or raise UnknownAccession (never assigned, deleted, demerged)."""
    url = f"{UNIPROT}/{acc}?fields=accession&format=json"
    try:
        data = _fetch(url)
    except OmniPathError as e:
        if str(e).startswith("HTTP 404"):
            raise UnknownAccession(f"{acc}: UniProt has no such entry") from e
        raise
    if not isinstance(data, dict) or data.get("primaryAccession") != acc:
        raise OmniPathError(f"UniProt answered for something other than {acc}")
    if data.get("entryType") == "Inactive":
        raise UnknownAccession(f"{acc}: inactive in UniProt ({data.get('inactiveReason')})")
    return "active"


def _accessions(ids):
    ids = list(dict.fromkeys(ids))
    if not ids:
        raise ValueError("give at least one UniProt accession")
    for a in ids:
        if not isinstance(a, str) or not ACC.fullmatch(a):
            raise ValueError(f"not a UniProt accession: {a!r}")
    return ids


def _evidence(r):
    """Validated evidence items of one interaction record, as (kind, item) pairs."""
    ev = r["evidences"]
    if not isinstance(ev, dict) or (ev["id_a"], ev["id_b"]) != (r["source"], r["target"]):
        raise OmniPathError(f"interactions: evidence does not match {r['source']}->{r['target']}")
    items = []
    for k in KINDS:
        if not isinstance(ev[k], list):
            raise OmniPathError(f"interactions: evidence {k} is not a list")
        for e in ev[k]:
            refs = e["references"]
            if not isinstance(e["resource"], str) or not isinstance(e["dataset"], str) or \
                    not (e["via"] is None or isinstance(e["via"], str)) or not isinstance(refs, list) or \
                    not all(isinstance(p, str) and PMID.fullmatch(p) for p in refs):
                raise OmniPathError(f"interactions: malformed evidence {str(e)[:200]}")
            items.append((k, e))
    return items


def interactions(partners, res, datasets=("omnipath",)):
    """Human interactions touching any of `partners`, rebuilt from allowlisted primary evidence.

    Returns (rows, dropped, url). `dropped` counts evidence items removed, by resource name
    (composites appear as resource_via). A row with no kept directed or signed item is undirected.
    """
    ids = _accessions(partners)
    ds = set(datasets)
    params = {"partners": ",".join(ids), "datasets": ",".join(sorted(ds)), "organisms": "9606",
              "genesymbols": "1", "license": "commercial", "format": "json",
              "fields": "sources,references,evidences,ncbi_tax_id_source,ncbi_tax_id_target"}
    data, url = get("interactions", params)
    if not isinstance(data, list):
        raise OmniPathError("interactions: expected a list")
    ok = allowed(res)
    want = set(ids)
    rows, dropped, seen = [], {}, set()
    for r in data:
        try:
            src, tgt = r["source"], r["target"]
            taxa = (r["ncbi_tax_id_source"], r["ncbi_tax_id_target"])
            items = _evidence(r)
            items = [(k, e) for k, e in items if e["dataset"] in ds]
        except (KeyError, TypeError) as e:
            raise OmniPathError(f"interactions: malformed record {str(r)[:200]}") from e
        if src not in want and tgt not in want:
            raise OmniPathError(f"interactions: {src}->{tgt} involves none of {ids}")
        if taxa != (9606, 9606):
            raise OmniPathError(f"interactions: {src}->{tgt} is not human")
        if (src, tgt) in seen:
            raise OmniPathError(f"interactions: {src}->{tgt} returned twice")
        seen.add((src, tgt))
        kept = {k: [] for k in KINDS}
        for k, e in items:
            if e["via"] is None and e["resource"] in ok:
                kept[k].append(e)
            else:
                name = e["resource"] if e["via"] is None else f"{e['resource']}_{e['via']}"
                dropped[name] = dropped.get(name, 0) + 1
        if not any(kept.values()):
            continue
        signed = kept["positive"] + kept["negative"] + kept["directed"]
        rows.append({
            "source": src, "target": tgt,
            "source_genesymbol": r.get("source_genesymbol"), "target_genesymbol": r.get("target_genesymbol"),
            "directed": bool(signed),
            "stimulation": bool(kept["positive"]),
            "inhibition": bool(kept["negative"]),
            "n_stimulation": len({e["resource"] for e in kept["positive"]}),
            "n_inhibition": len({e["resource"] for e in kept["negative"]}),
            "sources": sorted({e["resource"] for k in KINDS for e in kept[k]}),
            "references": sorted({f"{e['resource']}:{p}" for k in KINDS for e in kept[k] for p in e["references"]}),
        })
    return rows, dropped, url


def enzsub(res, enzymes=(), substrates=()):
    """Human enzyme-substrate (PTM) records from allowlisted primary resources.
    With both lists, both must match (AND); the server's default is OR."""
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
    ok = allowed(res)
    rows, dropped, seen = [], {}, set()
    for r in data:
        try:
            key = (r["enzyme"], r["substrate"], r["residue_type"], r["residue_offset"], r["modification"])
            srcs, refs, tax = r["sources"], r["references"], r["ncbi_tax_id"]
        except (KeyError, TypeError) as e:
            raise OmniPathError(f"enzsub: malformed record {str(r)[:200]}") from e
        if not isinstance(srcs, list) or not all(isinstance(s, str) for s in srcs) or tax != 9606:
            raise OmniPathError(f"enzsub: inconsistent record {key}")
        if refs is None:
            refs = ""
        if not isinstance(refs, str):
            raise OmniPathError(f"enzsub: references are not a string for {key}")
        reflist = [x for x in refs.split(";") if x]
        if not all(":" in x and PMID.fullmatch(x.split(":", 1)[1]) for x in reflist):
            raise OmniPathError(f"enzsub: malformed references for {key}: {refs[:200]}")
        if (enz and key[0] not in enz) or (sub and key[1] not in sub):
            raise OmniPathError(f"enzsub: {key[0]}->{key[1]} is outside the query")
        if key in seen:
            raise OmniPathError(f"enzsub: {key} returned twice")
        seen.add(key)
        keep = {s for s in srcs if s in ok}
        for s in set(srcs) - keep:
            dropped[s] = dropped.get(s, 0) + 1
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
import json
import omnipath_api as op

# ---- live: the licence table and the allowlist
res, digest = op.resources()
ok = op.allowed(res)
assert len(res) >= 200, len(res)
assert {"SIGNOR", "IntAct"} <= ok
for name in ("PhosphoSite", "HPRD", "DIP", "hprd_ProtMapper", "ProtMapper", "MIMP", "REACH_ProtMapper"):
    assert name in res and name not in ok, name
aggregators = {n.rsplit("_", 1)[1] for n in res if "_" in n and n.rsplit("_", 1)[1] in res}
print(f"ok   licence table: {len(res)} resources, {len(ok)} allowlisted primaries; NC, ND, composites and aggregators excluded")

# ---- live: rows carry only allowlisted primaries, and MDM2 -> TP53 is rebuilt from kept evidence alone
params = {"partners": "P04637", "datasets": "omnipath", "organisms": "9606", "genesymbols": "1",
          "format": "json", "fields": "sources,references,evidences,ncbi_tax_id_source,ncbi_tax_id_target"}
rows, dropped, _ = op.interactions(["P04637"], res)
raw, _ = op.get("interactions", {**params, "license": "commercial"})
assert rows and all(s in ok and s not in aggregators and "_" not in s for r in rows for s in r["sources"])
assert all(ref.split(":", 1)[0] in r["sources"] for r in rows for ref in r["references"])
by = {(r["source"], r["target"]): r for r in rows}
rec = next(x for x in raw if (x["source"], x["target"]) == ("Q00987", "P04637"))
kept = {k: [e for e in rec["evidences"][k] if e["dataset"] == "omnipath" and e["via"] is None and e["resource"] in ok]
        for k in op.KINDS}
row = by[("Q00987", "P04637")]
assert row["directed"] == bool(kept["positive"] or kept["negative"] or kept["directed"])
assert row["inhibition"] == bool(kept["negative"]) and row["stimulation"] == bool(kept["positive"])
assert row["sources"] == sorted({e["resource"] for k in op.KINDS for e in kept[k]})
assert row["inhibition"] and not row["stimulation"] and "SIGNOR" in {e["resource"] for e in kept["negative"]}
bax = by[("P04637", "Q07812")]
assert bax["directed"] and bax["stimulation"] and not bax["inhibition"]
print(f"ok   TP53: {len(raw)} records, {len(rows)} kept; MDM2 -| TP53 rebuilt from kept evidence (SIGNOR); TP53 -> BAX")

# ---- live: enzyme-substrate, both ends, primaries only
ez, _, url = op.enzsub(res, enzymes=["P06493"], substrates=["P04637"])
assert "enzyme_substrate=AND" in url
assert [(r["residue"], r["sources"], r["references"]) for r in ez if r["residue"] == "S315"] == \
       [("S315", ["SIGNOR"], ["SIGNOR:24173284"])]
assert all(r["enzyme"] == "P06493" and r["substrate"] == "P04637" for r in ez)
assert all(s in ok for r in ez for s in r["sources"])
print("ok   CDK1 phosphorylates TP53 S315 per SIGNOR:24173284; no aggregator source")

# ---- live: unknown vs none
assert op.uniprot_status("P04637") == "active"
try:
    op.uniprot_status("P99990")
    raise AssertionError("P99990 should be unknown")
except op.UnknownAccession:
    pass
print("ok   UniProt: P04637 active, P99990 unknown")

# ---- observed, not asserted: the server's own licence switch (get() raises on error replies)
q = {"partners": "P04637", "fields": "sources", "format": "json"}
a = op.get("interactions", {**q, "license": "commercial"})[0]
b = op.get("interactions", {**q, "license": "academic"})[0]
assert a and b and all("source" in x for x in a + b)
print(f"note server license=commercial vs academic identical over {len(a)} rows: {a == b} (True on 2026-12-15)")

# ---- stubbed failures
def raises(exc, fn, *a, **k):
    try:
        fn(*a, **k)
    except exc:
        return True
    raise AssertionError(f"{fn.__name__} did not raise {exc.__name__}")

class Reply:
    def __init__(self, body, ctype="application/json", status=200, length="auto"):
        self.body, self.ctype, self.status = body, ctype, status
        self.length = str(len(body)) if length == "auto" else length
        self.headers = self
    def get_content_type(self):
        return self.ctype
    def get(self, key, default=None):
        return self.length if key == "Content-Length" else default
    def read(self, n=-1):
        return self.body[:n] if n >= 0 else self.body
    def __enter__(self):
        return self
    def __exit__(self, *a):
        return False

real_urlopen = op.urllib.request.urlopen
def serve(body, **kw):
    op.urllib.request.urlopen = lambda req, timeout=None: Reply(body, **kw)
try:
    for body, kw in [
        (b'[\n["Something is not entirely good:\\n ==> Unknown argument: `x`"]]', {}),
        (b"[[]]", {}),
        (b'{"error": "bad query"}', {}),
        (b'[{"source": "P04637", "targ', {"length": None}),
        (b"[]", {"length": "50"}),
        (b"[]", {"status": 206}),
        (b"[]", {"ctype": "text/plain"}),
    ]:
        serve(body, **kw)
        raises(op.OmniPathError, op.get, "interactions", {})
    serve(b"[]" + b" " * 64, length=None)
    old = op.MAX_BYTES; op.MAX_BYTES = 16
    raises(op.OmniPathError, op.get, "interactions", {})
    op.MAX_BYTES = old
    serve(b'{"messages": ["Resource not found"]}', status=200)
    raises(op.OmniPathError, op.uniprot_status, "P99990")
    serve(b'{"entryType": "Inactive", "primaryAccession": "V9ZZZ9"}')
    raises(op.UnknownAccession, op.uniprot_status, "V9ZZZ9")
    table = {f"R{i}": {"license": {"name": "CC BY 4.0", "purpose": "commercial"}} for i in range(150)}
    table.update({
        "SIGNOR": {"license": {"name": "CC BY 4.0"}}, "PhosphoSite": {"license": {"name": "CC BY-NC-SA 3.0"}},
        "NamedNC": {"license": {"name": "CC BY-NC-SA 3.0", "purpose": "commercial"}},
        "NoName": {"license": {"name": None}}, "Custom": {"license": {"name": "DSL"}},
        "ProtMapper": {"license": {"name": "CC BY 4.0"}}, "REACH_ProtMapper": {"license": {"name": "CC BY 4.0"}},
        "Private_DB_ProtMapper": {"license": {"name": "CC BY 4.0"}}})
    serve(json.dumps(table).encode())
    fres, _ = op.resources()
    fok = op.allowed(fres)
    assert "SIGNOR" in fok and not fok & {"PhosphoSite", "NamedNC", "NoName", "Custom", "ProtMapper",
                                             "REACH_ProtMapper", "Private_DB_ProtMapper"}, fok
    table["R7"] = {"name": "no licence record"}
    serve(json.dumps(table).encode())
    raises(op.OmniPathError, op.resources)
finally:
    op.urllib.request.urlopen = real_urlopen
print("ok   stub: error list, [[]], error object, truncated, short, 206, non-JSON, oversize, unknown UniProt reply, "
      "licence-less table all raise; NC, unnamed, custom, composite and aggregator resources excluded")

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
    answer([rec("Q00987", "P04637", negative=[ev("ProtMapper", refs=["9"]), ev("REACH", via="ProtMapper", refs=["9"]),
                                              ev("SIGNOR", via="ProtMapper", refs=["9"]), ev("PhosphoSite")],
                undirected=[ev("SIGNOR", refs=["24173284"])], positive=[ev("SIGNOR", dataset="pathwayextra")])])
    rows, dropped, _ = op.interactions(["P04637"], fres)
    assert rows == [{"source": "Q00987", "target": "P04637", "source_genesymbol": None, "target_genesymbol": None,
                     "directed": False, "stimulation": False, "inhibition": False, "n_stimulation": 0,
                     "n_inhibition": 0, "sources": ["SIGNOR"], "references": ["SIGNOR:24173284"]}], rows
    assert dropped == {"ProtMapper": 1, "REACH_ProtMapper": 1, "SIGNOR_ProtMapper": 1, "PhosphoSite": 1}, dropped
    answer([rec("Q00987", "P04637", negative=[ev("PhosphoSite")])])
    assert op.interactions(["P04637"], fres)[0] == []
    bad = rec("Q00987", "P04637", negative=[ev("SIGNOR")]); bad["evidences"]["negative"][0]["references"] = "24173284"
    bad2 = rec("Q00987", "P04637", negative=[ev("SIGNOR", refs=["PMID24173284"])])
    for data in ([rec("P0DP24", "P48995", negative=[ev("SIGNOR")])],
                 [rec("Q00987", "P04637", negative=[ev("SIGNOR")])] * 2,
                 [rec("Q00987", "P04637", negative=[ev("SIGNOR")], ends=("P04637", "Q00987"))],
                 [rec("Q00987", "P04637", negative=[ev("SIGNOR")], tax=(10090, 10090))],
                 [{"source": "Q00987", "target": "P04637"}],
                 [rec("Q00987", "P04637", negative=[{"resource": "SIGNOR", "references": []}])],
                 [bad], [bad2]):
        answer(data)
        raises(op.OmniPathError, op.interactions, ["P04637"], fres)
    site = {"enzyme": "P06493", "substrate": "P04637", "residue_type": "S", "residue_offset": 315,
            "modification": "phosphorylation", "ncbi_tax_id": 9606,
            "sources": ["ProtMapper", "REACH_ProtMapper", "PhosphoSite", "SIGNOR"],
            "references": "ProtMapper:9;PhosphoSite:8;SIGNOR:24173284"}
    answer([site])
    rows, dropped, _ = op.enzsub(fres, enzymes=["P06493"], substrates=["P04637"])
    assert rows[0]["sources"] == ["SIGNOR"] and rows[0]["references"] == ["SIGNOR:24173284"], rows[0]
    for patch in ({"substrate": "O15392"}, {"references": ["SIGNOR:1"]}, {"references": "SIGNOR:x"}):
        answer([{**site, **patch}])
        raises(op.OmniPathError, op.enzsub, fres, enzymes=["P06493"], substrates=["P04637"])
finally:
    op.get = real_get
raises(ValueError, op.interactions, ["TP53"], fres)
print("ok   stub: composite, aggregator and other-dataset evidence never shapes a row; foreign, duplicate, "
      "mismatched, mouse, malformed and scalar-reference rows raise")
print("all checks passed")
EOF
python3 tryit_test.py
```

**Expect.**

- Invariants: every row's sources are allowlisted primary resources, never a composite or an
  aggregator; every reference's prefix is one of the row's sources; MDM2 → TP53 is recomputed
  in the test from the raw record's kept evidence and must match the helper's row; every
  enzyme–substrate row is the requested pair. The stubbed part shows that an HTTP-200 error
  list, `[[]]`, an error object, a truncated, short, 206, non-JSON or oversized reply, an
  unexpected UniProt reply and a licence-less table all raise; that NC, unnamed, custom,
  composite and aggregator resources are excluded; that composite, aggregator and
  other-dataset evidence never sets direction, sign, sources or references; and that foreign,
  duplicate, mismatched, mouse, malformed and scalar-reference rows raise.
- Observed values (2026-12-15, omnipath-server 0.1.5): 228 resources, 65 allowlisted
  primaries; 344 TP53 records, 322 kept; MDM2 inhibits TP53 with SIGNOR among the signed
  sources; TP53 stimulates BAX; CDK1 phosphorylates TP53 S315 per SIGNOR:24173284; P99990 is
  unknown to UniProt; and the server returns identical rows for `license=commercial` and
  `license=academic`.

```text
ok   licence table: 228 resources, 65 allowlisted primaries; NC, ND, composites and aggregators excluded
ok   TP53: 344 records, 322 kept; MDM2 -| TP53 rebuilt from kept evidence (SIGNOR); TP53 -> BAX
ok   CDK1 phosphorylates TP53 S315 per SIGNOR:24173284; no aggregator source
ok   UniProt: P04637 active, P99990 unknown
note server license=commercial vs academic identical over 344 rows: True (True on 2026-12-15)
ok   stub: error list, [[]], error object, truncated, short, 206, non-JSON, oversize, unknown UniProt reply, licence-less table all raise; NC, unnamed, custom, composite and aggregator resources excluded
ok   stub: composite, aggregator and other-dataset evidence never shapes a row; foreign, duplicate, mismatched, mouse, malformed and scalar-reference rows raise
all checks passed
```

Each of the helper's checks was removed in turn (30 mutations, including the allowlist, the
composite and aggregator rules, the primary-only evidence rule, the dataset filter, the AND
switch, the reference checks and the UniProt checks), and this block failed every time.

## What this does not cover

- Share-alike, no-derivatives and custom-licence resources. If your use allows them, change
  `ALLOWED` in the helper deliberately and record that in your sidecar; the skill does not
  offer it as an option.
- Composite and aggregator evidence, including all of ProtMapper, MIMP and KEA.
- Complexes, intercell role annotations and the annotations query. The filter here was built
  and tested for interactions and enzyme–substrate records only.
- Mouse and rat. The helper asks for taxon 9606 and refuses rows from any other.
