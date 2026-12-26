---
name: pubchem
description: Resolve names, SMILES and InChIKeys to PubChem CIDs and parents; batch property tables, similarity and substructure searches, BioAssay results with depositors, annotations with licenses. PUG-REST rate limits, silent failures, bulk files.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.2.0
tags: [public-data, cheminformatics, drug-discovery, smiles]
covers: [pubchem, ncbi, pug-rest, pug-view, cid, sid, aid, compound, substance, bioassay, small molecule, chemical structure, smiles, inchikey, inchi, iupac name, synonyms, cas number, molecular weight, xlogp, tpsa, lipinski, similarity search, substructure search, tanimoto, salt, parent compound, high-throughput screening, tox21]
papers: [PMID:39558165, PMID:29718389]
access: [open]
datasets: ["https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/imatinib/cids/JSON", "https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/2244/property/SMILES,ConnectivitySMILES,MolecularWeight,XLogP/JSON", "https://pubchem.ncbi.nlm.nih.gov/rest/pug_view/data/compound/123596/JSON?heading=Parent+Compound", "https://pubchem.ncbi.nlm.nih.gov/rest/pug_view/data/compound/2244/JSON?heading=Related+Compounds", "https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/fastsimilarity_2d/cid/5291/cids/JSON?Threshold=90&MaxRecords=100", "https://ftp.ncbi.nlm.nih.gov/pubchem/Compound/Extras/CID-SMILES.gz.md5"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: PubChem PUG-REST and PUG-View live on 2026-12-15, the Compound/Extras CID-SMILES.gz of 2026-12-12 and CID-Parent.gz of 2026-12-14 / Python 3.14.6 standard library only / curl 8.7.1 / macOS arm64, no key
  executed: 7
  unverified: 0
---

# PubChem — compounds, identifiers, properties and screening results

PubChem is NCBI's open chemistry database. It has three linked collections:

- **Substances (SID).** What each depositor submitted, as they submitted it. One depositor
  record is one SID.
- **Compounds (CID).** PubChem's standardized structures, made from those substances.
  Many SIDs collapse into one CID: imatinib (CID 5291) is backed by 42 substance records
  that carry bioassay results.
- **BioAssays (AID).** Experiments deposited by screening centers, journals,
  pharmaceutical companies and other databases, with an outcome for each substance tested.

For a scientist, PubChem is first an identifier hub. It turns a drug name, a SMILES or an
InChIKey into one stable record, with computed properties, synonyms and cross-references.
Second, it is a store of screening results, including the inactives that curated
databases leave out. This skill covers both, and the places where each quietly gives a
wrong answer.

**What you need: nothing.** PUG-REST, PUG-View and the FTP site are anonymous. There is no
key. **The limit is 5 requests per second and 400 per minute**, plus a cap on server
running time. Going over returns HTTP 503 with `PUGREST.ServerBusy`. Every response carries
an `X-Throttling-Control` header (`Request Count status: Green (0%) ...`). Back off when it
turns yellow or red. On 2026-11-06, a burst of 15 parallel requests got 5 of them
refused.

Where PubChem's data overlaps a curated source, use that source. For measured affinities
with assay context, use `chembl` or `bindingdb`. Both deposit into PubChem, so pooling them
with PubChem counts the same measurement twice (see BioAssay below). For what a compound
has been *reported to do*, mined from the literature and keyed by CID, use `pubchef`.

## Terms of use: PubChem's own data is open, each depositor's is not necessarily

PubChem itself places no restrictions on use, and its computed data (structures, CIDs,
computed properties) is free for any purpose, commercial included. Much of PubChem,
though, is **deposited** content, and NCBI's policy says that anyone reusing or
redistributing it must follow the terms its copyright holder sets. In practice:

- **Annotations** (PUG-View: indications, pharmacology, toxicity, safety) carry a license
  per source. On imatinib's record on 2026-11-06, the 156 references included DrugBank
  under **CC BY-NC 4.0**, StatPearls under **CC BY-NC-ND 4.0**, the WHO Essential
  Medicines list under **CC BY-NC-SA 3.0 IGO**, and ECHA under its own legal notice. **That
  text is not usable commercially.** 37 of the 156 references stated no license at all. The
  annotation block below prints each item's license next to it. Keep that column, and
  filter on it before reusing any text.
- **BioAssay rows** carry their depositor's terms. ChEMBL's deposits are CC BY-SA 3.0, with
  attribution and share-alike if you redistribute a derived table. On imatinib, 4,470 of
  5,469 bioassay rows came from ChEMBL.
- Cite PubChem (the 2025 update paper, PMID 39558165) and record the retrieval date.
  PubChem changes daily.

This page is original text, CC-BY-4.0, by Heureka Labs.

## PUG-REST in one paragraph

`https://pubchem.ncbi.nlm.nih.gov/rest/pug/<domain>/<namespace>/<identifiers>/<operation>/<format>`.
For example, `compound/name/imatinib/cids/JSON` or
`compound/cid/2244/property/MolecularWeight,XLogP/CSV`. Use **POST** with a form field
(`name=`, `smiles=`, `inchikey=`, `cid=`) rather than putting identifiers in the path.
SMILES contain `/`, `#` and `\`, which break a URL, and a POSTed list has no length
problem: 10,000 CIDs in one property request returned in under a second on 2026-11-06.
An unknown identifier returns HTTP 404 with a `Fault` JSON (`PUGREST.NotFound`, `No CID
found`). A malformed request returns 400 `PUGREST.BadRequest`.

The helper below paces requests to 4 per second, retries a busy server with backoff,
turns `NotFound` into an exception you can catch, and drops the CID 0 that PubChem returns
for an unknown SMILES (see below). Later blocks import it:

```bash
cat > pubchem_api.py <<'PY'
"""PubChem PUG-REST: paced requests, retries on 'server busy', one identifier at a time where order matters."""
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request

PUG = "https://pubchem.ncbi.nlm.nih.gov/rest/pug"
PUG_VIEW = "https://pubchem.ncbi.nlm.nih.gov/rest/pug_view"
PAUSE = 0.25          # PubChem asks for at most 5 requests/s and 400/min
_last = [0.0]


class NotFound(Exception):
    """A 404 JSON fault ending in .NotFound; `code` says which service (PUGREST or PUGVIEW)."""
    def __init__(self, message, code=""):
        super().__init__(message)
        self.code = code


class Undetermined(Exception):
    """PubChem's pages cannot tell 'its own parent' from 'no parent' for this CID."""


def request(path, data=None, params=None, tries=6):
    base = path if path.startswith("https://") else f"{PUG}/{path}"
    url = base + ("?" + urllib.parse.urlencode(params) if params else "")
    body = urllib.parse.urlencode(data).encode() if data else None
    for i in range(tries):
        wait = PAUSE - (time.time() - _last[0])
        if wait > 0:
            time.sleep(wait)
        _last[0] = time.time()
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data=body), timeout=180) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            try:                                   # throttling can answer with an HTML page
                fault = json.loads(e.read() or b"{}").get("Fault", {})
            except ValueError:
                fault = {}
            code = fault.get("Code", "")
            # Busy first: a ServerBusy fault is retried whatever HTTP status carries it.
            if (code.endswith(".ServerBusy") or e.code in (500, 502, 503, 504)) and i < tries - 1:
                time.sleep(2 ** i)
                continue
            if (code.endswith(".NotFound") and e.code == 404
                    and e.headers.get_content_type() == "application/json"):
                raise NotFound(fault.get("Message", "not found"), code)   # as a 404 only
            raise RuntimeError(f"{e.code} {code}: {fault.get('Message')} {fault.get('Details', '')}")


def cids_for(query, kind):
    """CIDs for one name, SMILES, InChIKey or CID. Unknown SMILES come back as CID 0, so drop it."""
    if kind == "cid":
        return [int(query)]
    if kind == "name":
        out = request("compound/name/cids/JSON", data={"name": query})
    elif kind == "smiles":
        out = request("compound/smiles/cids/JSON", data={"smiles": query})
    elif kind == "inchikey":
        out = request("compound/inchikey/cids/JSON", data={"inchikey": query})
    else:
        raise ValueError(kind)
    return [c for c in out["IdentifierList"]["CID"] if c]


def _view(cid, heading):
    """One PUG-View heading for one CID, checked to be that CID's record.

    None only for the documented reply to a missing heading: HTTP 404, application/json,
    Fault PUGVIEW.NotFound "No data found". "No record found" (no such CID) raises NotFound;
    anything else, a 500 or a 200 that isn't a record included, raises.
    """
    try:
        view = request(f"{PUG_VIEW}/data/compound/{cid}/JSON", params={"heading": heading})
    except NotFound as e:
        if (e.code, str(e)) != ("PUGVIEW.NotFound", "No data found"):
            raise
        return None
    record = view.get("Record") if isinstance(view, dict) else None
    if not isinstance(record, dict) or record.get("RecordType") != "CID" or record.get("RecordNumber") != cid:
        raise RuntimeError(f"asked PUG-View for CID {cid}, got {str(view)[:120]}")
    return record


def _subsections(sections, heading):
    if not isinstance(sections, list):
        raise RuntimeError("PUG-View Section is not a list")
    return [sec for sec in sections if isinstance(sec, dict) and sec.get("TOCHeading") == heading]


def parent_of(cid):
    """The parent compound PubChem assigns (salt and solvent removed) to `cid`, where PUG-View shows it.

    A salt or mixture with a parent carries a 'Parent Compound' section naming it. Otherwise a
    'Same Parent, Exact Count' or 'Same Parent, Connectivity Count' row in 'Related Compounds'
    means the compound heads a parent family, so it is its own parent. PubChem prints a count
    row only when the count is above one, so a compound with no parent and an own parent with
    no relatives look the same; both raise Undetermined. Settle those with the bulk
    CID-Parent.gz (see Get the files), where a CID with no parent is absent. Malformed or
    failed replies raise RuntimeError or NotFound; nothing is read as "no parent".
    """
    record = _view(cid, "Parent Compound")
    if record is not None:
        found = set()
        for top in _subsections(record.get("Section"), "Related Records"):
            for sec in _subsections(top.get("Section"), "Parent Compound"):
                for info in sec.get("Information") or []:
                    for swm in info.get("Value", {}).get("StringWithMarkup") or []:
                        m = re.match(r"CID (\d+)\b", swm.get("String", ""))
                        if m:
                            found.add(int(m.group(1)))
        if len(found) != 1:
            raise RuntimeError(f"CID {cid}: Parent Compound section names {sorted(found) or 'no CID'}")
        return found.pop()
    record = _view(cid, "Related Compounds")
    if record is None:                              # no related compounds listed at all
        raise Undetermined(f"CID {cid}: no Parent Compound and no Related Compounds section; check CID-Parent.gz")
    sections = [sec for top in _subsections(record.get("Section"), "Related Records")
                for sec in _subsections(top.get("Section"), "Related Compounds")]
    if len(sections) != 1:
        raise RuntimeError(f"CID {cid}: {len(sections)} Related Compounds sections at Related Records")
    counts = {}
    for info in sections[0].get("Information") or []:
        name, value = info.get("Name"), info.get("Value")
        if not isinstance(name, str) or not isinstance(value, dict):
            raise RuntimeError(f"CID {cid}: malformed Related Compounds row {str(info)[:80]}")
        if name.endswith(" Count"):
            n = value.get("Number")
            if not (isinstance(n, list) and len(n) == 1 and type(n[0]) is int and n[0] >= 1):
                raise RuntimeError(f"CID {cid}: {name} is {n!r}")
            counts[name] = n[0]
    if "Same Parent, Exact Count" in counts or "Same Parent, Connectivity Count" in counts:
        return cid                                  # heads a parent family: its own parent
    raise Undetermined(f"CID {cid}: no parent, or a parent family of one; check CID-Parent.gz")


def properties(cids, props, chunk=1000):
    rows = []
    cids = sorted(set(cids))
    for i in range(0, len(cids), chunk):
        part = cids[i:i + chunk]
        got = request(f"compound/cid/property/{','.join(props)}/JSON",
                      data={"cid": ",".join(map(str, part))})
        rows += got["PropertyTable"]["Properties"]
    return {r["CID"]: r for r in rows}
PY
python3 -c "import pubchem_api as p; print(p.cids_for('imatinib mesylate','name'), p.parent_of(123596))"
```

Prints `[123596] 5291`: the salt, then its parent.

PUG-REST no longer answers the parent question directly. On 2026-12-15 every family lookup,
`compound/cid/<cid>/cids/JSON` with `cids_type` set to `parent`, `same_parent`,
`same_connectivity`, `same_parent_connectivity` or `same_parent_stereo`, returned HTTP 404
`PUGREST.NotFound` "No CIDs found for the given type" for every compound tried, salts and
parents alike, with or without `list_return`. (`parent` had already stopped by 2026-12-12;
version 1.1.0 of this skill used `same_parent`, which stopped by 2026-12-15.) Only
`cids_type=component` still answers, and it isn't the parent: it returns every component,
counter-ions included (`[5291, 6395]` for the mesylate). Hence the PUG-View reads above. The
count rows they rely on are the ones PubChem prints on the compound page.

**What PUG-View can and cannot settle.** PubChem prints a count row only when the count is
above one, so a compound with no parent and an own parent with no relatives show the same
page. `parent_of` raises `Undetermined` for both. Measured against the bulk `CID-Parent.gz`
(the copy of 2026-12-14, 546,978,810 bytes) on 2026-12-15:

| sample | right | `Undetermined` | wrong |
|---|---|---|---|
| 18 reference CIDs below, plus aspirin-d4 | 13 of 13 with a parent | all 6 with no parent | 0 |
| random CIDs 100,000–199,000: own parent | 23 of 40 | 17 of 40 | 0 |
| same range: salts | 15 of 15 | 0 | 0 |
| same range: no parent (in PubChem, absent from the file) | — | 25 of 25 | 0 |

Salts always carry the Parent Compound section. Of the 17 undetermined own parents, 15 had a
Related Compounds section with no count rows and 2 had connectivity rows only; 18 of the 25
compounds with no parent had no Related Compounds section at all. An isotopologue reads
correctly: aspirin-d4 (46780045) has no `Same Parent, Exact Count` row, because its exact
family is itself, but its `Same Parent, Connectivity Count` (213) shows it heads a family,
and `CID-Parent.gz` agrees that it is its own parent. **When you need an answer for every
compound, use `CID-Parent.gz`**: stream it once and look your CIDs up (a CID that is absent
has no parent). It is sorted by CID, so a lookup can stop at the largest CID you need.

The reference CIDs: salts 123596 to 5291, 14219 to 4091, 23665706 to 7533. Their own parent:
2244, 3672, 4091, 5291, 5426, 5793, 6395, 9576037, 2733526. No parent, so absent from the
file: 313, 962, 5234, 5360545, 5462222, and co-trimoxazole 358641, a mixture whose two
components (`cids_type=component` gives 5329 and 5578) are neither one dominant.

The replies it tells apart, as PubChem returned them that day: a record without the heading
is HTTP 404, `application/json; charset=utf-8`, body `{"Fault": {"Code": "PUGVIEW.NotFound",
"Message": "No data found"}}`, and only that reply, with that exact Code, means "no such
section" (a `PUGREST.NotFound` fault or a fault with no Code raises). A CID PubChem does
not have is the same with "No record found", which raises `NotFound`. A 500 or 503, a
non-JSON 404, a 200 that is not a CID record for the requested number (`RecordType` must be
`"CID"`), a count row without an integer `Number` of at least 1, or more than one Related
Compounds section under Related Records all raise `RuntimeError`.

## Resolving identifiers: where it goes wrong

Each of these was observed on 2026-11-06:

| trap | what happens | do this |
|---|---|---|
| **A name resolves to one CID, and it may not be the form you meant** | `glucose` gives CID 5793 (D-glucopyranose, anomer unspecified). α-D-glucopyranose is 79025 and open-chain D-glucose is 107526. `name_type=word` returns every CID whose synonyms contain the word, 3,373 for `glucose` | resolve by structure when stereo matters, and compare on the InChIKey's first block (`WQZGKKKJIJFFOK`), which is the same for all stereo forms |
| **Salt and parent are different compounds** | `imatinib mesylate` is CID 123596 and `imatinib` is 5291. Bioassay results, synonyms and properties sit on different records | map every CID to its parent with `parent_of()` above, or with `CID-Parent.gz` when it says `Undetermined`, and describe the parent. PUG-REST's `cids_type=parent` and `same_parent` stopped answering by 2026-12-15 |
| **An unknown SMILES is not an error** | `compound/smiles/cids` returns `{"CID": [0]}` with HTTP 200 | treat 0 as no match. The helper drops it |
| **Stereo in, stereo out** | racemic thalidomide SMILES gives CID 5426. The same SMILES with `[C@@H]` gives 75792 | decide whether your list carries stereo before matching |
| **Batch lookups lose your order** | POSTing two InChIKeys returned `[5291, 2244]` whatever order they were sent in | ask for `property/InChIKey` and join back on the key, or resolve one at a time |
| **A comma list of names is one name** | `name=aspirin,imatinib` returns NotFound | names and SMILES go one per request |
| **Old SMILES property names are renamed in the reply** | `CanonicalSMILES` comes back as `ConnectivitySMILES` (no stereo). `IsomericSMILES` comes back as `SMILES` (with stereo). Code reading the old key gets `KeyError`, or `None` from `.get()` | request `SMILES` and `ConnectivitySMILES` by their current names |
| **Missing properties are absent, not null** | `XLogP` is simply not in the row for imatinib mesylate or sodium chloride | use `.get()`, and count what was absent |
| **Types are mixed** | `MolecularWeight` is a JSON string (`"180.16"`). `XLogP` and `TPSA` are numbers | convert before arithmetic |

### A property table for your compound list

Input is a TSV with a `query` column and a `kind` column (`name`, `smiles`, `inchikey` or
`cid`). Output is `<input>.pubchem.csv`, one row per input and CID, with properties
describing the **parent** compound. Alongside it goes `<input>.pubchem.provenance.json`,
which records how each query resolved and which properties were missing. Unmatched
queries stay in the table with an empty CID:

```bash
printf 'query\tkind\nimatinib mesylate\tname\naspirin\tname\nglucose\tname\nO=C1CCC(N2C(=O)c3ccccc3C2=O)C(=O)N1\tsmiles\nKTUFNOKKBVMGRW-UHFFFAOYSA-N\tinchikey\nsodium chloride\tname\n2244\tcid\n101695\tcid\nnot-a-compound-xyz\tname\nCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCN(C)C(=O)c1ccccc1F\tsmiles\n' > compounds.tsv
cat > pubchem_table.py <<'PY'
"""Resolve a list of compounds to PubChem CIDs and their parents, and write a property table."""
import csv
import json
import sys
from datetime import date

from pubchem_api import NotFound, Undetermined, cids_for, parent_of, properties

PROPS = ["MolecularFormula", "MolecularWeight", "SMILES", "ConnectivitySMILES", "InChIKey",
         "IUPACName", "XLogP", "TPSA", "HBondDonorCount", "HBondAcceptorCount",
         "RotatableBondCount", "HeavyAtomCount", "Charge"]
src = sys.argv[1]
stem = src.rsplit(".", 1)[0]

rows, status = [], {}
with open(src) as fh:
    for q in csv.DictReader(fh, delimiter="\t"):
        try:
            cids = cids_for(q["query"], q["kind"])
        except NotFound:
            cids = []
        status[q["query"]] = "no match" if not cids else ("one CID" if len(cids) == 1 else f"{len(cids)} CIDs")
        for cid in cids or [None]:
            try:
                parent, how = (parent_of(cid), "PUG-View") if cid else (None, "")
            except Undetermined:
                parent, how = None, "undetermined: no parent, or a family of one (check CID-Parent.gz)"
            rows.append({"query": q["query"], "kind": q["kind"], "cid": cid,
                         "parent_cid": parent, "parent_source": how})

wanted = {r["cid"] for r in rows if r["cid"]} | {r["parent_cid"] for r in rows if r["parent_cid"]}
props = properties(wanted, PROPS)
missing = {p: sorted(c for c, v in props.items() if p not in v) for p in PROPS}
with open(f"{stem}.pubchem.csv", "w", newline="") as fh:
    w = csv.DictWriter(fh, fieldnames=["query", "kind", "cid", "parent_cid", "parent_source", "is_parent"] + PROPS)
    w.writeheader()
    for r in rows:
        p = props.get(r["parent_cid"] or r["cid"], {})       # describe the parent, not the salt
        is_parent = ("" if r["cid"] is None else "undetermined" if r["parent_cid"] is None
                     else str(r["cid"] == r["parent_cid"]).lower())
        w.writerow({**r, "is_parent": is_parent,
                    **{k: p.get(k, "") for k in PROPS}})
prov = {"source": "PubChem PUG-REST", "retrieved": date.today().isoformat(),
        "properties_describe": "the parent compound when one was read, else the CID itself",
        "parents_from": "PUG-View Parent Compound section; else a Same Parent count row in PUG-View Related Compounds (own parent); neither: undetermined",
        "resolution": status,
        "properties_absent_for_cids": {k: v for k, v in missing.items() if v}}
with open(f"{stem}.pubchem.provenance.json", "w") as fh:
    json.dump(prov, fh, indent=2)
print(json.dumps(prov["resolution"], indent=1))
for r in rows:
    p = props.get(r["parent_cid"] or r["cid"], {})
    parent = r["parent_cid"] if r["parent_cid"] or not r["cid"] else "undetermined"
    print(f"{r['query'][:34]:34} cid={r['cid']} parent={parent} {p.get('MolecularFormula', '')} {p.get('InChIKey', '')}")
PY
python3 pubchem_table.py compounds.tsv
```

On 2026-12-15 (the same rows as on 2026-11-06 and 2026-12-12, except that sodium chloride's parent now reads `undetermined`, and CID 101695 is new):

```
imatinib mesylate                  cid=123596 parent=5291 C29H31N7O KTUFNOKKBVMGRW-UHFFFAOYSA-N
aspirin                            cid=2244 parent=2244 C9H8O4 BSYNRYMUTXBXSQ-UHFFFAOYSA-N
glucose                            cid=5793 parent=5793 C6H12O6 WQZGKKKJIJFFOK-GASJEMHNSA-N
O=C1CCC(N2C(=O)c3ccccc3C2=O)C(=O)N cid=5426 parent=5426 C13H10N2O4 UEJJHQNACJXSKW-UHFFFAOYSA-N
KTUFNOKKBVMGRW-UHFFFAOYSA-N        cid=5291 parent=5291 C29H31N7O KTUFNOKKBVMGRW-UHFFFAOYSA-N
sodium chloride                    cid=5234 parent=undetermined ClNa FAPWRFPIFSIZLT-UHFFFAOYSA-M
2244                               cid=2244 parent=2244 C9H8O4 BSYNRYMUTXBXSQ-UHFFFAOYSA-N
101695                             cid=101695 parent=undetermined C11H18O YJKGMUJSGUUUJU-UHFFFAOYSA-N
not-a-compound-xyz                 cid=None parent=None
CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC cid=None parent=None
```

The resolution summary printed before these lines reads `one CID` for eight queries and
`no match` for the last two. Sodium chloride has no parent in `CID-Parent.gz` (PubChem
assigns none for a simple inorganic salt), but its PubChem page can't show that, so its
`parent_source` column says `undetermined` and its row describes the CID itself. CID
101695 reads the same way for the opposite reason: it is its own parent with no relatives.
In the CSV, `is_parent` is `true`, `false`, `undetermined`, or empty for an unmatched query;
an undetermined parent is never written as `false`. Settle such rows from `CID-Parent.gz`. The provenance file lists
it, with the mesylate, under `properties_absent_for_cids` for `XLogP`. Resolution makes
two or three requests per query at 4 per second, so 1,000 names take about twelve minutes.
The property step is one request per 1,000 CIDs.

## Similar and containing structures

`fastsimilarity_2d` returns CIDs whose PubChem 2D fingerprint has a Tanimoto score of at
least `Threshold` (default 90) with the query. `fastsubstructure` returns CIDs containing
the query as a substructure. Both are synchronous. **Both stop at `MaxRecords` and do not
say so.** A result list exactly `MaxRecords` long is truncated. Raise the limit or narrow
the query. The order of the returned CIDs is not a ranking, and no score is returned. If
you need the scores, compute them yourself on the SMILES, with whatever fingerprint you
trust. They will not match PubChem's fingerprint.

```python
import csv
from pubchem_api import properties, request

QUERY = "CC1=C(C=C(C=C1)NC(=O)C2=CC=C(C=C2)CN3CCN(CC3)C)NC4=NC=CC(=N4)C5=CN=CC=C5"   # imatinib
THRESHOLD, MAX = 90, 2000
for kind, path in [("similar", "fastsimilarity_2d"), ("contains", "fastsubstructure")]:
    got = request(f"compound/{path}/smiles/cids/JSON", data={"smiles": QUERY},
                  params={"Threshold": THRESHOLD, "MaxRecords": MAX} if kind == "similar" else {"MaxRecords": MAX})
    cids = got["IdentifierList"]["CID"]
    print(f"{kind}: {len(cids)} CIDs" + ("  <- hit MaxRecords, the list is truncated" if len(cids) >= MAX else ""))
    props = properties(cids, ["MolecularWeight", "XLogP", "InChIKey", "SMILES"])
    with open(f"imatinib_{kind}.csv", "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=["CID", "MolecularWeight", "XLogP", "InChIKey", "SMILES"])
        w.writeheader()
        w.writerows(props[c] for c in cids)
```

On 2026-11-06: `similar: 2000 CIDs  <- hit MaxRecords, the list is truncated` and
`contains: 1165 CIDs`, written to `imatinib_similar.csv` and `imatinib_contains.csv`. By
CID rather than SMILES, the same threshold returned 2,944 CIDs. Without `MaxRecords`, a
quinoline substructure search returned exactly 1,000,000, which is the server's own
ceiling, not the true count.

## BioAssay results for a compound

`compound/cid/<cid>/assaysummary/CSV` returns one row per tested substance per assay. The
columns are `AID`, `SID`, `Activity Outcome` (Active, Inactive, Inconclusive or
Unspecified), `Target Accession`, `Activity Value [uM]`, `Activity Name` (IC50, Kd, GI50,
Potency …), `Assay Type` (Confirmatory, Screening, Summary, Other) and `PubMed ID`. It does
**not** say who deposited the assay, and that decides what a row is worth. The block below
attaches each assay's depositor from `assay/aid/summary`:

```bash
cat > pubchem_bioactivity.py <<'PY'
"""All PubChem BioAssay results for one CID, with each assay's depositor attached."""
import csv
import io
import sys
import urllib.request
from collections import Counter

from pubchem_api import PUG, request

CID = sys.argv[1]
with urllib.request.urlopen(f"{PUG}/compound/cid/{CID}/assaysummary/CSV", timeout=300) as r:
    rows = list(csv.DictReader(io.StringIO(r.read().decode())))
aids = sorted({r["AID"] for r in rows}, key=int)
source = {}
for i in range(0, len(aids), 200):
    got = request("assay/aid/summary/JSON", data={"aid": ",".join(aids[i:i + 200])})
    source.update({str(s["AID"]): s.get("SourceName", "") for s in got["AssaySummaries"]["AssaySummary"]})
for r in rows:
    r["Source"] = source.get(r["AID"], "")

with open(f"pubchem_cid{CID}_bioactivity.csv", "w", newline="") as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0]))
    w.writeheader()
    w.writerows(rows)
print(f"CID {CID}: {len(rows)} results in {len(aids)} assays, {len({r['SID'] for r in rows})} substance records")
print("outcome:", dict(Counter(r["Activity Outcome"] for r in rows)))
print("assay type:", dict(Counter(r["Assay Type"] for r in rows)))
print("depositor:", dict(Counter(r["Source"] for r in rows).most_common(5)))
act = [r for r in rows if r["Activity Outcome"] == "Active" and r["Target Accession"]]
print("active, by target:", dict(Counter(r["Target Accession"] for r in act).most_common(5)))
PY
python3 pubchem_bioactivity.py 5291
python3 pubchem_bioactivity.py 2244
```

On 2026-11-06, in about a minute for imatinib:

```
CID 5291: 5469 results in 4663 assays, 42 substance records
outcome: {'Inactive': 1014, 'Active': 1028, 'Inconclusive': 166, 'Unspecified': 3261}
assay type: {'Confirmatory': 3599, 'Other': 1673, 'Screening': 197}
depositor: {'ChEMBL': 4470, 'NCGC': 408, 'DTP/NCI': 230, 'Abbott Labs': 164, 'BindingDB': 54}
active, by target: {'P00519': 195, 'P10721': 137, 'P11274': 74, 'P16234': 23, 'P09619': 15}
CID 2244: 6194 results in 4071 assays, 107 substance records
outcome: {'Inactive': 3606, 'Inconclusive': 419, 'Active': 160, 'Unspecified': 2009}
assay type: {'Confirmatory': 2585, 'Other': 2730, 'Screening': 601, 'Summary': 278}
depositor: {'ChEMBL': 2110, '30476': 1263, 'NCGC': 1135, '824': 898, 'DTP/NCI': 180}
active, by target: {'P05979': 26, 'P79208': 16, 'P35354': 9, 'ACA62796': 4, 'P23219': 3}
```

How to read it:

- **Most of a drug's rows are other databases' rows.** 82% of imatinib's come from ChEMBL
  and a few from BindingDB. Those ChEMBL rows are mostly `Unspecified` outcome: a value with
  no active/inactive call. Drop `ChEMBL` and `BindingDB` rows when combining with those
  sources, and get the curated values from them directly.
- **PubChem's own strength is screening:** NCGC qHTS, the NCI-60 panel (`DTP/NCI`), Tox21
  and ToxCast. These carry real inactives, which a structure–activity table usually lacks.
  `SourceName` is sometimes a number rather than a name. On 2026-11-06, `824` held the
  Tox21 qHTS assays and `30476` the EPA ToxCast ones. The assay descriptions say so.
- **One CID is tested as many substances.** A row is per SID, so the same compound can be
  Active in one sample and Inactive in another sample in the same assay. Count per AID, not
  per row.
- `Activity Value [uM]` is whatever the depositor reported, in µM, under the type in
  `Activity Name`. A GI50 is not an IC50. Keep the type as a column.
- An `Active` call means active by *that depositor's* criterion, which differs between
  centers. For a single-concentration screen it is a hit, not a potency.

## Annotations, with the license of each line

PUG-View (`/rest/pug_view/data/compound/<cid>/JSON?heading=<section>`) returns the text
sections shown on a compound page, such as Drug Indication, Pharmacology, Toxicity or GHS
Classification. Each item points to a reference that carries `LicenseNote` and/or
`LicenseURL`:

```bash
cat > pubchem_annotations.py <<'PY'
import json
import sys
import urllib.error
import urllib.parse
import urllib.request

CID, HEADING = sys.argv[1], sys.argv[2]
url = (f"https://pubchem.ncbi.nlm.nih.gov/rest/pug_view/data/compound/{CID}/JSON?"
       + urllib.parse.urlencode({"heading": HEADING}))
try:
    with urllib.request.urlopen(url, timeout=120) as r:
        rec = json.load(r)["Record"]
except urllib.error.HTTPError as e:
    raise SystemExit(f"{e.code}: no section {HEADING!r} for CID {CID} (use a heading from the record's table of contents)")
refs = {r["ReferenceNumber"]: r for r in rec.get("Reference", [])}


def items(sections):
    for s in sections:
        for info in s.get("Information", []):
            yield s["TOCHeading"], info
        yield from items(s.get("Section", []))


out = []
for heading, info in items(rec["Section"]):
    ref = refs.get(info.get("ReferenceNumber"), {})
    value = info.get("Value", {})
    text = " ".join(m.get("String", "") for m in value.get("StringWithMarkup", []))
    if "ExternalTableName" in value:
        text = f"(table {value['ExternalTableName']}, not inlined)"
    out.append({"heading": heading, "source": ref.get("SourceName"), "text": text,
                "license_url": ref.get("LicenseURL"), "license_note": ref.get("LicenseNote")})
with open(f"pubchem_cid{CID}_{HEADING.replace(' ', '_')}.json", "w") as fh:
    json.dump(out, fh, indent=1)
for o in out:
    lic = o["license_note"] or o["license_url"] or "NO LICENSE STATED"
    print(f"{o['source'][:34]:34} {lic[:70]:70} {o['text'][:50]!r}")
PY
python3 pubchem_annotations.py 5291 "Drug Indication"
```

On 2026-11-06:

```
ChEMBL                             Access to the web interface of ChEMBL is made under the EBI's Terms of '(table chembl_drug_indications, not inlined)'
DrugBank                           Creative Common's Attribution-NonCommercial 4.0 International License  'Imatinib is indicated for the treatment of adult a'
DrugBank                           Creative Common's Attribution-NonCommercial 4.0 International License  'FDA Label'
StatPearls                         This book is distributed under the terms of the Creative Commons Attri 'Imatinib mesylate (Imatinib) is an oral tyrosine k'
```

The JSON file keeps the full text and both license fields. Some items are a pointer to a
table (`ExternalTableName`) rather than text. A heading the record lacks returns HTTP 404
`PUGVIEW.NotFound` ("No data found"), and a heading name PubChem does not recognise returns
400 `PUGVIEW.BadRequest`. Either way the script exits with a message. Without `heading=`, the whole
record comes back: 750 kB for imatinib.

## Get the files

The property table, similarity lists, bioassay CSVs and annotation JSON above are all
written to disk. For every compound at once, use the FTP extras. They are regenerated
continually, each with an `.md5`. Sizes on 2026-11-06: `CID-SMILES.gz` 1.4 GB,
`CID-InChI-Key.gz` 6.9 GB, `CID-Parent.gz` 521 MB, `CID-Synonym-filtered.gz` 1.0 GB, `CID-MeSH` 2.9 MB.
**Ask the user before a multi-gigabyte download.** This block fetched and verified
`CID-SMILES.gz` in about 20 seconds on a fast link:

```bash
BASE=https://ftp.ncbi.nlm.nih.gov/pubchem/Compound/Extras
FILE=CID-SMILES.gz                              # about 1.4 GB; CID <tab> SMILES, every live compound
curl -fsS -O "$BASE/$FILE.md5"
want=$(awk '{print $1}' "$FILE.md5")
have=$( (md5sum "$FILE" 2>/dev/null || md5 -r "$FILE" 2>/dev/null) | awk '{print $1}')
if [ "$have" != "$want" ]; then
  curl -fS -C - -O "$BASE/$FILE" || { rm -f "$FILE"; curl -fS -O "$BASE/$FILE"; }
  have=$( (md5sum "$FILE" 2>/dev/null || md5 -r "$FILE") | awk '{print $1}')
fi
[ "$have" = "$want" ] && echo "$FILE OK" || { echo "checksum mismatch: delete $FILE and rerun" >&2; exit 1; }
gzip -dc "$FILE" | head -2
gzip -dc "$FILE" | awk -F'\t' '$1 == 2244 || $1 == 5291 {print; n++} n == 2 {exit}'
```

```
CID-SMILES.gz OK
1	CC(=O)OC(CC(=O)[O-])C[N+](C)(C)C
2	CC(=O)OC(CC(=O)O)C[N+](C)(C)C
2244	CC(=O)OC1=CC=CC=C1C(=O)O
5291	CC1=C(C=C(C=C1)NC(=O)C2=CC=C(C=C2)CN3CCN(CC3)C)NC4=NC=CC(=N4)C5=CN=CC=C5
```

The file is sorted by CID, and its SMILES include stereo, like the `SMILES` property.
`CID-Parent.gz` maps every CID to its parent, so you can do the salt-to-parent step from
the section above for a whole library without one request per compound. Full SDF
structure sets are under `pubchem/Compound/CURRENT-Full/`, in files of 500,000 CIDs each.

## Try it

**Data.** The live PUG-REST service, which is anonymous and needs no key. The block
resolves imatinib, its mesylate salt and the salt's parent, checks the parent rule on two
family heads (aspirin and its isotopologue aspirin-d4), on three compounds the pages can't
settle (sodium chloride and co-trimoxazole, which have no parent, and 101695, an own parent
with no relatives), and on an unknown CID (an error). It feeds the rule stubbed PUG-View
replies: the documented no-section 404 and two good records are accepted, and a 500, a 503,
an HTML 404, a JSON null, records for another CID or namespace, bad or missing counts and a
doubled section all raise. It also hits five of the traps
above on purpose: CID 0 for an unknown SMILES, renamed SMILES keys, string-typed numbers,
order-losing batch lookups, and silent truncation at `MaxRecords`. It prints results and
writes nothing. PubChem's own computed data has no use restriction. Confirmed reachable on
2026-12-15. Python 3 standard library only.

**Run.** In an empty directory:

```bash
cat > pubchem_check.py <<'PY'
import json, re, time, urllib.error, urllib.parse, urllib.request

PUG = "https://pubchem.ncbi.nlm.nih.gov/rest/pug"

def get(path, data=None, **params):
    time.sleep(0.25)                                   # at most 5 requests per second
    base = path if path.startswith("https://") else f"{PUG}/{path}"
    url = base + ("?" + urllib.parse.urlencode(params) if params else "")
    body = urllib.parse.urlencode(data).encode() if data else None
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data=body), timeout=120) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code != 503 or i == 4:                # 503 is PUGREST.ServerBusy: back off and retry
                raise
            time.sleep(2 ** i)

cids = lambda d: d["IdentifierList"]["CID"]

def fault(e):
    f = json.loads(e.read() or b"{}").get("Fault", {})
    return f.get("Code"), f.get("Message")

class Undetermined(Exception):
    pass

def view(cid, heading, getter=get):
    """One PUG-View record; None only for 404, application/json, PUGVIEW.NotFound 'No data found'."""
    try:
        v = getter(f"https://pubchem.ncbi.nlm.nih.gov/rest/pug_view/data/compound/{cid}/JSON", heading=heading)
    except urllib.error.HTTPError as e:
        ctype, (code, message) = e.headers.get_content_type(), fault(e)
        if (e.code, ctype, code, message) != (404, "application/json", "PUGVIEW.NotFound", "No data found"):
            raise LookupError(f"{e.code} {ctype} {code} {message}") from e
        return None
    return checked(v, cid)

def checked(v, cid):
    r = v.get("Record") if isinstance(v, dict) else None
    if not isinstance(r, dict) or r.get("RecordType") != "CID" or r.get("RecordNumber") != cid:
        raise ValueError(f"asked for CID {cid}, got {str(v)[:80]}")
    return r

def under(record, *path):
    secs = [record]
    for heading in path:
        secs = [s for sec in secs for s in sec["Section"] if s["TOCHeading"] == heading]
    return secs

def parent(cid, fetch=view):
    """The same rule as parent_of() above."""
    pc = fetch(cid, "Parent Compound")
    if pc is not None:
        found = {int(m) for sec in under(pc, "Related Records", "Parent Compound") for info in sec["Information"]
                 for v in info["Value"]["StringWithMarkup"] for m in re.findall(r"^CID (\d+)\b", v["String"])}
        if len(found) != 1:
            raise ValueError(f"Parent Compound names {found}")
        return found.pop()
    rc = fetch(cid, "Related Compounds")
    if rc is None:
        raise Undetermined(cid)
    secs = under(rc, "Related Records", "Related Compounds")
    if len(secs) != 1:
        raise ValueError(f"{len(secs)} Related Compounds sections")
    counts = {}
    for info in secs[0]["Information"]:
        if info["Name"].endswith(" Count"):
            n = info["Value"]["Number"]
            if not (isinstance(n, list) and len(n) == 1 and type(n[0]) is int and n[0] >= 1):
                raise ValueError(f"{info['Name']} is {n!r}")
            counts[info["Name"]] = n[0]
    if "Same Parent, Exact Count" in counts or "Same Parent, Connectivity Count" in counts:
        return cid                                     # heads a parent family: its own parent
    raise Undetermined(cid)                            # no parent, or a family of one

def refuses(f, kinds=(ValueError, KeyError, TypeError, LookupError)):
    try:
        f()
    except kinds:
        return True
    return False

# 1. Names resolve to one CID each; the salt and the parent are different compounds.
imatinib = cids(get("compound/name/cids/JSON", data={"name": "imatinib"}))
salt = [c for c in cids(get("compound/name/cids/JSON", data={"name": "imatinib mesylate"})) if c not in imatinib]
if not (imatinib == [5291] and salt == [123596] and parent(salt[0]) == 5291): raise AssertionError
#    Family heads are their own parent: aspirin, and its deuterated form (an isotopologue).
if not (parent(2244) == 2244 and parent(46780045) == 46780045): raise AssertionError
#    No parent (sodium chloride, co-trimoxazole) and an own parent with no relatives (101695)
#    look the same on PubChem's pages, so all three are Undetermined, never "no parent".
for c in (5234, 358641, 101695):
    try:
        parent(c)
        raise SystemExit(f"CID {c} read as an answer")
    except Undetermined:
        pass
#    A CID PubChem doesn't have is an error.
try:
    parent(999999999)
    raise SystemExit("an unknown CID read as an answer")
except LookupError as e:
    if not (str(e) == "404 application/json PUGVIEW.NotFound No record found"): raise AssertionError(e)

#    Stubbed replies. Fetch level: only the exact documented 404 means "no such section".
import email.message, io
def http_error(code, ctype, body):
    h = email.message.Message(); h["Content-Type"] = ctype
    return urllib.error.HTTPError("stub", code, "stub", h, io.BytesIO(body))
def raising(err):
    def getter(*a, **k):
        raise err
    return getter
no_data = b'{"Fault": {"Code": "PUGVIEW.NotFound", "Message": "No data found"}}'
if not (view(7, "Parent Compound", raising(http_error(404, "application/json", no_data))) is None):
    raise AssertionError
for code, ctype in ((500, "application/json"), (503, "application/json"), (404, "text/html")):
    if not (refuses(lambda: view(7, "Parent Compound", raising(http_error(code, ctype, no_data))))):
        raise AssertionError(code)
if not (refuses(lambda: view(7, "Parent Compound", lambda *a, **k: None))): raise AssertionError           # a 200 with JSON null
for body in (b'{"Fault": {"Code": "PUGREST.NotFound", "Message": "No data found"}}',  # the other service
             b'{"Fault": {"Message": "No data found"}}'):                             # no Code
    if not (refuses(lambda: view(7, "Parent Compound", raising(http_error(404, "application/json", body))))):
        raise AssertionError(body)
#    Record level: each malformed answer raises; none is read as "no parent".
rec = lambda n, infos, kind="CID": {"Record": {"RecordType": kind, "RecordNumber": n, "Section": [
      {"TOCHeading": "Related Records", "Section": [{"TOCHeading": "Related Compounds", "Information": infos}]}]}}
num = lambda name, v: {"Name": name, "Value": {"Number": v}}
conn, exact = num("Same Connectivity Count", [3]), num("Same Parent, Exact Count", [4])
stub = lambda reply: (lambda cid, heading: None if heading == "Parent Compound" else checked(reply, cid))
if not (parent(7, stub(rec(7, [conn, exact]))) == 7): raise AssertionError
if not (parent(7, stub(rec(7, [conn, num("Same Parent, Connectivity Count", [9])]))) == 7):
    raise AssertionError
undetermined = lambda reply: refuses(lambda: parent(7, stub(reply)), Undetermined)
if not (undetermined(rec(7, [conn])) and undetermined(rec(7, []))): raise AssertionError
for bad in (rec(8, [conn, exact]),                                         # another CID
            rec(7, [conn, exact], kind="SID"),                             # another namespace
            rec(7, [conn, num("Same Parent, Exact Count", [0])]),          # zero
            rec(7, [conn, num("Same Parent, Exact Count", ["4"])]),        # a string
            rec(7, [conn, num("Same Parent, Exact Count", None)]),         # null Number
            rec(7, [conn, {"Name": "Same Parent, Exact Count", "Value": {}}]),  # no Number
            rec(7, [conn, {"Name": "Same Parent, Exact Count"}])):         # no Value
    if not (refuses(lambda: parent(7, stub(bad)))): raise AssertionError(bad)
moved = {"Record": {"RecordType": "CID", "RecordNumber": 7, "Section": [{"TOCHeading": "Related Records",
         "Section": [{"TOCHeading": "Related Compounds", "Information": [conn],
                      "Section": [{"TOCHeading": "Other", "Information": [exact]}]}]}]}}
if not (undetermined(moved)): raise AssertionError                     # a row outside the known path is not read
if not (refuses(lambda: parent(7, lambda cid, heading: None), Undetermined)): raise AssertionError     # no Related Compounds at all
two = rec(7, [conn, exact]); two["Record"]["Section"][0]["Section"] *= 2
if not (refuses(lambda: parent(7, stub(two)))): raise AssertionError                                    # two sections
pcrec = lambda n, texts: {"Record": {"RecordType": "CID", "RecordNumber": n, "Section": [
        {"TOCHeading": "Related Records", "Section": [{"TOCHeading": "Parent Compound",
         "Information": [{"Value": {"StringWithMarkup": [{"String": t} for t in texts]}}]}]}]}}
pcstub = lambda reply: (lambda cid, heading: checked(reply, cid))
if not (parent(7, pcstub(pcrec(7, ["CID 5 (X)"]))) == 5): raise AssertionError
if not (refuses(lambda: parent(7, pcstub(pcrec(7, ["CID 5 (X)", "CID 6 (Y)"]))))): raise AssertionError           # two parents
if not (refuses(lambda: parent(7, pcstub(pcrec(7, ["no identifier"]))))): raise AssertionError                    # none named

# 2. A SMILES PubChem has never seen is not an error: it returns CID 0.
unseen = cids(get("compound/smiles/cids/JSON", data={"smiles": "C" * 40 + "N(C)C(=O)c1ccccc1F"}))
if not (unseen == [0]): raise AssertionError(unseen)

# 3. The old SMILES property names are accepted but answered under the new keys,
#    and some numbers come back as strings.
p = get("compound/cid/2244/property/CanonicalSMILES,IsomericSMILES,MolecularWeight,XLogP/JSON")["PropertyTable"]["Properties"][0]
if not (set(p) == {"CID", "ConnectivitySMILES", "SMILES", "MolecularWeight", "XLogP"}):
    raise AssertionError(sorted(p))
if not (isinstance(p["MolecularWeight"], str) and isinstance(p["XLogP"], float)): raise AssertionError

# 4. A batch lookup does not keep your order, so join back on a returned key.
keys = ["KTUFNOKKBVMGRW-UHFFFAOYSA-N", "BSYNRYMUTXBXSQ-UHFFFAOYSA-N"]      # imatinib, aspirin
batch = cids(get("compound/inchikey/cids/JSON", data={"inchikey": ",".join(keys)}))
table = get("compound/inchikey/property/InChIKey/JSON", data={"inchikey": ",".join(keys)})["PropertyTable"]["Properties"]
by_key = {r["InChIKey"]: r["CID"] for r in table}
if not (set(batch) == set(by_key.values()) and [by_key[k] for k in keys] == [imatinib[0], 2244]):
    raise AssertionError

# 5. Fast searches stop at MaxRecords and do not say so.
capped = cids(get(f"compound/fastsimilarity_2d/cid/{imatinib[0]}/cids/JSON", Threshold=90, MaxRecords=100))
if not (len(capped) == 100): raise AssertionError

active = get("compound/cid/2244/aids/JSON", aids_type="active")["InformationList"]["Information"][0]["AID"]
print(f"imatinib CID {imatinib[0]}; 'imatinib mesylate' CID {salt[0]}, parent {parent(salt[0])}; aspirin parent {parent(2244)}; aspirin-d4 parent {parent(46780045)}; 5234, 358641, 101695 undetermined")
print(f"unseen SMILES -> {unseen}; aspirin MW {p['MolecularWeight']!r}, XLogP {p['XLogP']}, keys {sorted(p)}")
print(f"InChIKey batch returned {batch}; rejoined in input order -> {[by_key[k] for k in keys]}")
print(f"similarity at 90 with MaxRecords=100 -> {len(capped)} CIDs (truncated); aspirin active in {len(active)} assays")
PY
python3 pubchem_check.py
```

**Expect.** Run cold on 2026-12-15, about 20 seconds (the first line's parent checks changed in 1.2.0; the other lines read the same on 2026-11-06 and 2026-12-12):

```
imatinib CID 5291; 'imatinib mesylate' CID 123596, parent 5291; aspirin parent 2244; aspirin-d4 parent 46780045; 5234, 358641, 101695 undetermined
unseen SMILES -> [0]; aspirin MW '180.16', XLogP 1.2, keys ['CID', 'ConnectivitySMILES', 'MolecularWeight', 'SMILES', 'XLogP']
InChIKey batch returned [5291, 2244]; rejoined in input order -> [5291, 2244]
similarity at 90 with MaxRecords=100 -> 100 CIDs (truncated); aspirin active in 149 assays
```

*Invariants*, asserted, so a failure means the skill is wrong:

- A name gives one CID; the mesylate's own CID (123596, not the free base) names the free
  base 5291 as its parent. Aspirin and aspirin-d4 are their own parents. Sodium chloride,
  co-trimoxazole and 101695 raise `Undetermined`. An unknown CID raises
  `404 application/json PUGVIEW.NotFound No record found`.
- Only the exact documented 404 reads as "no such section". Every other failed or malformed
  reply raises, and none is ever read as "no parent".
- An unseen SMILES gives `[0]`.
- `CanonicalSMILES` and `IsomericSMILES` come back as `ConnectivitySMILES` and `SMILES`.
- `MolecularWeight` is a string and `XLogP` a number.
- Joining on the returned InChIKey restores input order.
- A similarity search capped at 100 returns exactly 100.

*Observed values, 2026-11-06, unchanged on 2026-12-12 and 2026-12-15*. These move as PubChem grows, so a mismatch is drift:

- The CIDs above are stable identifiers and should not change.
- Aspirin is active in 149 assays.
- The order of the batch response.

The resolver was also run on aspirin, glucose, racemic and (S)-thalidomide, sodium
chloride, an InChIKey, a CID and two unmatchable queries. The bioassay block was run on
imatinib and aspirin, and the annotation block on imatinib, aspirin and ibuprofen.

## Sources

- PubChem — <https://pubchem.ncbi.nlm.nih.gov/>
- PUG-REST documentation — <https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest>
- PUG-View documentation — <https://pubchem.ncbi.nlm.nih.gov/docs/pug-view>
- Usage policies and limits — <https://pubchem.ncbi.nlm.nih.gov/docs/programmatic-access>
- PubChem data sources and their terms — <https://pubchem.ncbi.nlm.nih.gov/sources/>
- NCBI website and data usage policies — <https://www.ncbi.nlm.nih.gov/home/about/policies/>
- FTP — <https://ftp.ncbi.nlm.nih.gov/pubchem/>
- Kim S, et al. PubChem 2025 update. *Nucleic Acids Res.* 2025;53(D1):D1516–D1525. PMID 39558165
- Kim S, et al. An update on PUG-REST: RESTful interface for programmatic access to PubChem.
  *Nucleic Acids Res.* 2018;46(W1):W563–W570. PMID 29718389
