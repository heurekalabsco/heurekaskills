---
name: civic
description: Retrieve curated cancer-variant interpretations from CIViC (CC0) — evidence items with their level, type, direction, significance and accepted-vs-submitted status kept apart, molecular profiles with ClinVar and ClinGen allele ids, and pinned monthly release TSVs. Interpretations only, never clinical advice.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.1
tags: [public-data, cancer, variant-effect]
covers: [civic, clinical interpretation of variants in cancer, cancer variant, somatic variant, evidence item, evidence level, predictive, prognostic, diagnostic, predisposing, oncogenic, molecular profile, assertion, amp tier, therapy response, drug sensitivity, resistance, braf v600e, egfr, kras, precision oncology, graphql, doid, ncit, clingen allele registry, caid]
papers: [PMID:28138153, PMID:36373660]
access: [open]
datasets: ["https://civicdb.org/downloads/01-Dec-2026/01-Dec-2026-AcceptedClinicalEvidenceSummaries.tsv", "https://civicdb.org/downloads/01-Dec-2026/01-Dec-2026-AcceptedAssertionSummaries.tsv"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-14
  against: CIViC GraphQL API at civicdb.org (live 2026-12-14; 5,048 accepted and 6,803 submitted evidence items) and the 01-Dec-2026 monthly release (accepted evidence TSV sha256 f0939052…, 5,030 rows) / Python 3.14.6 standard library only / macOS arm64, no key
  executed: 4
  unverified: 0
---

# CIViC — curated clinical interpretations of cancer variants

CIViC (Clinical Interpretation of Variants in Cancer) is a community knowledgebase run by the
McDonnell Genome Institute at Washington University. Curators summarise published evidence
about how a variant, or a combination of variants, relates to diagnosis, prognosis, drug
response, predisposition, function or oncogenicity in a given cancer. Editors review each
summary before it is accepted.

This skill retrieves those interpretations with their qualifiers intact. It looks up genes and
molecular profiles, pages evidence items and assertions through the GraphQL API, and
downloads a pinned monthly release as tab-separated files. Every record keeps its evidence
**level, type, direction, significance, variant origin and status** as separate fields,
because each one changes what the record means.

**What you need: nothing.** The API and the downloads are anonymous. No key, no account.

**Not clinical advice.** CIViC states that it "is intended for purely research purposes. It
should not be used for emergencies or medical or professional advice." This skill retrieves
curated interpretations and reports them with their evidence level and review status. It
does not recommend treatment, and a CIViC record is not a test result.

## Terms of use

The content of CIViC is released under the Creative Commons Public Domain Dedication (CC0 1.0
Universal), and the CIViC application code is MIT-licensed (CIViC documentation, FAQ, "How is
CIViC licensed?", checked 2026-12-14). Under CC0 the dedicator waives its copyright and
related rights, so the content can be reused commercially without permission; CC0 does not
grant patent or trademark rights, and rights a third party may hold in cited material are
not affected. CIViC asks that work using it cite Griffith et al. 2017 (Nat Genet,
PMID:28138153) and the current database paper, Krysiak et al. 2023 (Nucleic Acids Res,
PMID:36373660).

## The data model

- A **feature** is usually a gene (`BRAF`), with its Entrez id. Fusions and factors are features too.
- A **variant** belongs to a feature: `V600E`. A gene variant carries coordinates, HGVS
  strings, ClinVar variation ids and a ClinGen Allele Registry id (`CA123643`).
- A **molecular profile** is what evidence is attached to. Most are one variant (`BRAF V600E`,
  profile 12), but a profile can combine variants with `AND`, `OR` and `NOT`:
  `BRAF V600E AND MSI Low` is a different profile with its own evidence.
- An **evidence item** (`EID1409`) is one curated statement from one source about one
  profile, one disease and, for predictive evidence, one or more therapies.
- An **assertion** (`AID…`) summarises several evidence items into a single classification,
  often with an AMP/ASCO/CAP tier or an ACMG classification, and can cite guidelines and
  regulatory approvals.

**Coordinates are GRCh37.** The `coordinates` block on a CIViC variant has
`referenceBuild: GRCH37`. BRAF V600E is at chr7:140453136 there and at chr7:140753336 on
GRCh38. The GRCh38 position appears only inside the variant's HGVS strings
(`NC_000007.14:g.140753336A>T`). Join on the ClinGen Allele Registry id or the ClinVar
variation id, not on a coordinate you assume is GRCh38.

## Reading an evidence item

| Field | Values | What it means |
|---|---|---|
| `evidenceType` | PREDICTIVE, PROGNOSTIC, DIAGNOSTIC, PREDISPOSING, FUNCTIONAL, ONCOGENIC | What question the statement answers. It sets which `significance` values are valid. |
| `evidenceLevel` | A, B, C, D, E | A validated association, B clinical evidence, C case study, D preclinical, E inferential. |
| `evidenceDirection` | SUPPORTS, DOES_NOT_SUPPORT, NA | Whether the source supports the stated significance. `DOES_NOT_SUPPORT` with `SENSITIVITYRESPONSE` means the evidence does not support sensitivity. It does not establish that there is no sensitivity, and it is not evidence of resistance; an inconclusive study can carry it. Never read it as the opposite significance. |
| `significance` | e.g. SENSITIVITYRESPONSE, RESISTANCE, POOR_OUTCOME, POSITIVE, PATHOGENIC, ONCOGENICITY | Read together with type and direction, never alone. |
| `variantOrigin` | SOMATIC, RARE_GERMLINE, COMMON_GERMLINE, MIXED, COMBINED, UNKNOWN, NA | Somatic and germline evidence are different claims. |
| `evidenceRating` | 1–5 | The curator's confidence in the source, not the strength of the effect. |
| `status` | ACCEPTED, SUBMITTED, REJECTED | Whether an editor has reviewed and accepted it. |
| `therapyInteractionType` | COMBINATION, SEQUENTIAL, SUBSTITUTES, or null | How multiple therapies on one item relate. A combination is not evidence for each drug alone. |
| `flagged` | true, false | A curator has flagged the item for an inaccuracy or inconsistency, and editors have not yet resolved it. CIViC asks curators to flag such entities "to assist editors in rectifying curation issues". A flagged item can be accepted; report the flag with it. The release TSVs carry the same thing as `is_flagged`. |

## The status trap

`evidenceItems` with no `status` argument returns **accepted and submitted** items together:
the server's default is `NON_REJECTED`. Submitted items have not been reviewed by an editor.
For BRAF V600E (profile 12) on 2026-12-14 the unfiltered query returned 227 items, of which
97 were accepted and 130 submitted. Across all of CIViC that day there were 5,048 accepted and
6,803 submitted items.

The helper below defaults to `status="ACCEPTED"` and checks that every record it returns has
the status that was asked for. Ask for `NON_REJECTED` explicitly when you want submitted
items too, and report the status of each one.

Two other server behaviours the helper handles: `first` is silently capped at 100 (asking for
500 returns 100), and `molecularProfiles(name:)` is a substring search, so `"BRAF V600E"`
matches 41 profiles, most of them combinations.

## Setup

Writes `civic.py` into the current directory: standard library only, Python 3.9 or later.
Running the block again leaves an existing `civic.py` alone.

```bash
if [ -e civic.py ]; then echo "civic.py already exists; not overwriting it"; else
cat > civic.py <<'PY'
"""civic.py: CIViC GraphQL and release-file helpers (Python standard library only)."""
import csv, hashlib, http.client, json, os, tempfile, time, urllib.error, urllib.request

API = "https://civicdb.org/api/graphql"
SITE = "https://civicdb.org"
UA = "heurekaskills-civic/1.0"
PAGE = 100                      # the server silently caps `first` at 100
OPEN = urllib.request.urlopen   # replaceable in tests

class CivicError(Exception):
    """A request failed or a reply was malformed. Never read this as 'no data'."""

class NotFound(CivicError):
    """CIViC answered normally and the requested id or name does not exist."""

STATUS_FILTER = {"ACCEPTED": {"ACCEPTED"}, "SUBMITTED": {"SUBMITTED"}, "REJECTED": {"REJECTED"},
                 "NON_REJECTED": {"ACCEPTED", "SUBMITTED"}, "ALL": {"ACCEPTED", "SUBMITTED", "REJECTED"}}
ENUMS = {"evidenceLevel": {"A", "B", "C", "D", "E"},
         "evidenceType": {"DIAGNOSTIC", "PROGNOSTIC", "PREDICTIVE", "PREDISPOSING", "FUNCTIONAL", "ONCOGENIC"},
         "evidenceDirection": {"SUPPORTS", "DOES_NOT_SUPPORT", "NA"},
         "variantOrigin": {"SOMATIC", "RARE_GERMLINE", "COMMON_GERMLINE", "UNKNOWN", "COMBINED", "MIXED", "NA"}}
FILTERS = {"molecularProfileId": "Int", "variantId": "Int", "diseaseId": "Int", "therapyId": "Int",
           "sourceId": "Int", "diseaseName": "String", "therapyName": "String",
           "evidenceType": "EvidenceType", "evidenceLevel": "EvidenceLevel",
           "evidenceDirection": "EvidenceDirection", "significance": "EvidenceSignificance",
           "variantOrigin": "VariantOrigin"}
EVIDENCE = ("id name status evidenceLevel evidenceType evidenceDirection significance variantOrigin "
            "evidenceRating therapyInteractionType flagged disease { id name doid } "
            "therapies { id name ncitId } molecularProfile { id name variants { id } } "
            "source { id citationId sourceType }")
CHECKED = {"evidenceType": "evidenceType", "evidenceLevel": "evidenceLevel",
           "evidenceDirection": "evidenceDirection", "significance": "significance",
           "variantOrigin": "variantOrigin"}   # filter -> field it must equal on every record


def _post(body, tries=4):
    data = json.dumps(body).encode()
    for i in range(tries):
        req = urllib.request.Request(API, data=data, headers={
            "Content-Type": "application/json", "Accept": "application/json", "User-Agent": UA})
        try:
            with OPEN(req, timeout=120) as r:
                status, ctype, raw = r.status, r.headers.get("Content-Type", ""), r.read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and i < tries - 1:
                time.sleep(2 ** i)
                continue
            raise CivicError(f"HTTP {e.code} from CIViC") from None
        except (http.client.HTTPException, OSError) as e:
            if i < tries - 1:
                time.sleep(2 ** i)
                continue
            raise CivicError(f"request to CIViC failed: {e!r}") from None
        if status != 200 or "json" not in ctype.lower():
            raise CivicError(f"unexpected reply: HTTP {status}, {ctype or 'no content type'}")
        return raw
    raise CivicError("request to CIViC failed")


def gql(query, **variables):
    """POST a GraphQL query. Any `errors` entry raises, even when data came back with it."""
    try:
        doc = json.loads(_post({"query": query, "variables": variables}).decode("utf-8-sig"))
    except ValueError:
        raise CivicError("reply is not JSON") from None
    if not isinstance(doc, dict):
        raise CivicError("reply is not a JSON object")
    errs = doc.get("errors")
    if errs:
        msgs = [e.get("message", e) if isinstance(e, dict) else e for e in (errs if isinstance(errs, list) else [errs])]
        raise CivicError("GraphQL errors: " + "; ".join(map(str, msgs)))
    if not isinstance(doc.get("data"), dict):
        raise CivicError("reply has no data object")
    return doc["data"]


def _field(data, key):
    """data[key]; a reply that omits the field is malformed, not an absence."""
    if key not in data:
        raise CivicError(f"reply has no {key!r} field")
    return data[key]


def _id(x):
    return type(x) is int and x > 0


def _pages(field, decl, args, fields, **variables):
    """Collect every node of a connection; the count must equal totalCount, with no repeats."""
    query = (f"query($first: Int!, $after: String{decl}) {{ {field}(first: $first, after: $after{args}) "
             f"{{ totalCount pageInfo {{ hasNextPage endCursor }} nodes {{ {fields} }} }} }}")
    out, seen, total, after = [], set(), None, None
    while True:
        conn = _field(gql(query, first=PAGE, after=after, **variables), field)
        if not isinstance(conn, dict):
            raise CivicError(f"{field}: reply has no connection object")
        t, nodes, info = conn.get("totalCount"), conn.get("nodes"), conn.get("pageInfo")
        if type(t) is not int or t < 0 or not isinstance(nodes, list) or not isinstance(info, dict):
            raise CivicError(f"{field}: malformed page")
        if total is None:
            total = t
        elif t != total:
            raise CivicError(f"{field}: total changed from {total} to {t} while paging; re-run")
        if len(nodes) > PAGE:
            raise CivicError(f"{field}: page longer than {PAGE}")
        more = info.get("hasNextPage")
        if type(more) is not bool:
            raise CivicError(f"{field}: pageInfo.hasNextPage is not a boolean")
        for n in nodes:
            if not isinstance(n, dict) or not _id(n.get("id")):
                raise CivicError(f"{field}: node without an integer id")
            if n["id"] in seen:
                raise CivicError(f"{field}: id {n['id']} returned twice")
            seen.add(n["id"])
            out.append(n)
        if len(out) > total:
            raise CivicError(f"{field}: {len(out)} records for a total of {total}")
        if not more:
            break
        cursor = info.get("endCursor")
        if len(out) == total or not nodes or not isinstance(cursor, str) or not cursor or cursor == after:
            raise CivicError(f"{field}: page claims more results but cannot continue")
        after = cursor
    if len(out) != total:
        raise CivicError(f"{field}: collected {len(out)} of {total}")
    return out


def gene(symbol):
    """Gene record by symbol. NotFound only when CIViC returns null for it."""
    g = _field(gql("query($s: String!) { gene(entrezSymbol: $s) { id name entrezId } }", s=symbol), "gene")
    if g is None:
        raise NotFound(f"CIViC has no gene {symbol!r}")
    if not isinstance(g, dict) or g.get("name") != symbol or not _id(g.get("id")) or not _id(g.get("entrezId")):
        raise CivicError(f"gene lookup for {symbol!r} returned {g!r}")
    return g


def profile_id(name):
    """The id of the molecular profile whose name is exactly `name` (the search is a substring match)."""
    hits = _pages("molecularProfiles", ", $n: String", ", name: $n", "id name", n=name)
    if any(not isinstance(h.get("name"), str) or not h["name"] for h in hits):
        raise CivicError("molecularProfiles: a record has no name")
    exact = [h["id"] for h in hits if h["name"] == name]
    if not exact:
        raise NotFound(f"no molecular profile named exactly {name!r} ({len(hits)} contain it)")
    if len(exact) > 1:
        raise CivicError(f"{len(exact)} profiles are named {name!r}: {exact}")
    return exact[0]


def profile(mp_id):
    """Molecular profile with its variants and their join keys. Coordinates are GRCh37."""
    q = ("query($id: Int!) { molecularProfile(id: $id) { id name variants { id name __typename "
         "... on GeneVariant { alleleRegistryId clinvarIds hgvsDescriptions feature { name } "
         "coordinates { referenceBuild chromosome start stop referenceBases variantBases } } } } }")
    p = _field(gql(q, id=mp_id), "molecularProfile")
    if p is None:
        raise NotFound(f"CIViC has no molecular profile {mp_id}")
    if not isinstance(p, dict) or p.get("id") != mp_id or not isinstance(p.get("name"), str) or not p["name"] \
            or not isinstance(p.get("variants"), list) or not p["variants"]:
        raise CivicError(f"molecular profile lookup for {mp_id} returned {p!r}")
    for v in p["variants"]:
        if not isinstance(v, dict) or not _id(v.get("id")) or not isinstance(v.get("name"), str) or not v["name"]:
            raise CivicError(f"molecular profile {mp_id}: malformed variant {v!r}")
    return p


def _evidence_record(n, wanted, filters):
    for key, allowed in ENUMS.items():
        if n.get(key) not in allowed:
            raise CivicError(f"EID{n['id']}: unexpected {key} {n.get(key)!r}")
    if n.get("status") not in wanted:
        raise CivicError(f"EID{n['id']}: status {n.get('status')!r} is outside the filter {sorted(wanted)}")
    if not isinstance(n.get("significance"), str) or not n["significance"]:
        raise CivicError(f"EID{n['id']}: no significance")
    if type(n.get("flagged")) is not bool:
        raise CivicError(f"EID{n['id']}: flagged is not a boolean")
    prof, src, ther = n.get("molecularProfile"), n.get("source"), n.get("therapies")
    if not isinstance(prof, dict) or type(prof.get("id")) is not int:
        raise CivicError(f"EID{n['id']}: no molecular profile")
    if not isinstance(src, dict) or not isinstance(ther, list) or not all(isinstance(t, dict) for t in ther):
        raise CivicError(f"EID{n['id']}: malformed source or therapies")
    disease = n.get("disease") or {}
    if not isinstance(disease, dict):
        raise CivicError(f"EID{n['id']}: malformed disease")
    got = {"molecularProfileId": prof["id"], "diseaseId": disease.get("id"), "sourceId": src.get("id")}
    for key, value in filters.items():           # every requested predicate holds on every record
        if key in CHECKED and n.get(CHECKED[key]) != value:
            raise CivicError(f"EID{n['id']}: {CHECKED[key]} {n.get(CHECKED[key])!r} does not match the filter {value!r}")
        if key in got and got[key] != value:
            raise CivicError(f"EID{n['id']}: {key} {got[key]!r} does not match the filter {value!r}")
        if key == "therapyId" and value not in [t.get("id") for t in ther]:
            raise CivicError(f"EID{n['id']}: therapy {value} is not on this item")
        if key == "variantId" and value not in [v.get("id") for v in prof.get("variants") or [] if isinstance(v, dict)]:
            raise CivicError(f"EID{n['id']}: variant {value} is not in its molecular profile")
    return {"eid": n["id"], "status": n["status"], "level": n["evidenceLevel"], "type": n["evidenceType"],
            "direction": n["evidenceDirection"], "significance": n["significance"],
            "origin": n["variantOrigin"], "rating": n.get("evidenceRating"),
            "profile_id": prof["id"], "profile": prof.get("name"),
            "disease": disease.get("name"), "doid": disease.get("doid"),
            "therapies": [t.get("name") for t in ther],
            "therapy_interaction": n.get("therapyInteractionType"),
            "source": f"{src.get('sourceType')}:{src.get('citationId')}", "flagged": n.get("flagged")}


def evidence(status="ACCEPTED", **filters):
    """Every evidence item matching the filters. Defaults to ACCEPTED, not the server's NON_REJECTED."""
    if status not in STATUS_FILTER:
        raise ValueError(f"status must be one of {sorted(STATUS_FILTER)}")
    unknown = set(filters) - set(FILTERS)
    if unknown:
        raise ValueError(f"unsupported filters: {sorted(unknown)}")
    decl = ", $status: EvidenceStatusFilter" + "".join(f", ${k}: {FILTERS[k]}" for k in filters)
    args = ", status: $status" + "".join(f", {k}: ${k}" for k in filters)
    nodes = _pages("evidenceItems", decl, args, EVIDENCE, status=status, **filters)
    return [_evidence_record(n, STATUS_FILTER[status], filters) for n in nodes]


# ---- release files ---------------------------------------------------------------
KINDS = {  # kind -> expected header (all three use the same layout family, checked exactly)
    "acceptedEvidenceTsv": "molecular_profile molecular_profile_id disease doid phenotypes therapies "
        "therapy_interaction_type evidence_type evidence_direction evidence_level significance "
        "evidence_statement citation_id source_type asco_abstract_id citation nct_ids rating "
        "evidence_status evidence_id variant_origin last_review_date evidence_civic_url "
        "molecular_profile_civic_url is_flagged",
    "acceptedAssertionTsv": "molecular_profile molecular_profile_id disease doid phenotypes therapies "
        "assertion_type assertion_direction significance acmg_codes amp_category clingen_codes "
        "nccn_guideline nccn_guideline_version regulatory_approval fda_companion_test "
        "assertion_summary assertion_description assertion_id evidence_item_ids last_review_date "
        "assertion_civic_url evidence_items_civic_url molecular_profile_civic_url is_flagged"}
KINDS["acceptedAndSubmittedEvidenceTsv"] = KINDS["acceptedEvidenceTsv"]
ID_COLUMN = {"acceptedEvidenceTsv": "evidence_id", "acceptedAndSubmittedEvidenceTsv": "evidence_id",
             "acceptedAssertionTsv": "assertion_id"}
STATUSES = {"acceptedEvidenceTsv": {"accepted"}, "acceptedAndSubmittedEvidenceTsv": {"accepted", "submitted"}}
PINS = {  # (release, kind) -> (bytes, sha256); monthly releases do not change once published
    ("01-Dec-2026", "acceptedEvidenceTsv"):
        (4257293, "f0939052f19ee64154061ed6183a9cdc1e406a96db90fccce14fcddcda427d08"),
    ("01-Dec-2026", "acceptedAssertionTsv"):
        (248831, "06aec5f093f876651be12498e3f15117a65bd783f8e0af16a2661f8e6cf9a51a")}


def read_tsv(path, kind):
    """Parse a release TSV strictly: exact header, same width on every row, unique ids."""
    with open(path, newline="", encoding="utf-8", errors="strict") as f:
        rows = list(csv.reader(f, delimiter="\t", quoting=csv.QUOTE_NONE))
    if not rows or rows[0] != KINDS[kind].split():
        raise CivicError(f"{path}: header is not the expected {kind} layout")
    head, ids, out = rows[0], set(), []
    for i, r in enumerate(rows[1:], 2):
        if len(r) != len(head):
            raise CivicError(f"{path}: line {i} has {len(r)} fields, expected {len(head)}")
        rec = dict(zip(head, r))
        rid, mp = rec[ID_COLUMN[kind]], rec["molecular_profile_id"]
        if not (rid.isdigit() and rid[0] != "0") or rid in ids:
            raise CivicError(f"{path}: line {i} has a missing, malformed or repeated id {rid!r}")
        if not (mp.isdigit() and mp[0] != "0"):
            raise CivicError(f"{path}: line {i} has a missing or malformed molecular_profile_id {mp!r}")
        if kind in STATUSES and rec["evidence_status"] not in STATUSES[kind]:
            raise CivicError(f"{path}: line {i} has status {rec['evidence_status']!r} in a {kind} file")
        ids.add(rid)
        out.append(rec)
    if not out:
        raise CivicError(f"{path}: no rows")
    return out


def release_file(release, kind):
    """(filename, url) for one file of a named release ('nightly' or e.g. '01-Dec-2026')."""
    if kind not in KINDS:
        raise ValueError(f"kind must be one of {sorted(KINDS)}")
    rels = _field(gql("{ dataReleases { name %s { filename path } } }" % kind), "dataReleases")
    if not isinstance(rels, list):
        raise CivicError("dataReleases reply is not a list")
    match = [r for r in rels if isinstance(r, dict) and r.get("name") == release]
    if len(match) != 1:
        raise NotFound(f"CIViC lists no release named {release!r}") if not match else CivicError("release listed twice")
    f = match[0].get(kind)
    if not isinstance(f, dict) or not str(f.get("path", "")).startswith(f"/downloads/{release}/") \
            or os.path.basename(f["path"]) != f.get("filename"):
        raise CivicError(f"release {release}: malformed {kind} entry {f!r}")
    return f["filename"], SITE + f["path"]


def _sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def _remote(url):
    """(ETag, Last-Modified, Content-Length) of the file now served at `url`, by HEAD."""
    req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": UA})
    try:
        with OPEN(req, timeout=60) as r:
            if r.status != 200:
                raise CivicError(f"{url}: HEAD returned HTTP {r.status}")
            return [r.headers.get(k) for k in ("ETag", "Last-Modified", "Content-Length")]
    except urllib.error.HTTPError as e:
        raise CivicError(f"{url}: HEAD returned HTTP {e.code}") from None
    except (http.client.HTTPException, OSError) as e:
        raise CivicError(f"{url}: HEAD failed: {e!r}") from None


def _cached_ok(path, url, kind, pin):
    try:
        with open(path + ".sha256.json", encoding="utf-8") as f:
            side = json.load(f)
        if not isinstance(side, dict) or side.get("url") != url:
            return False
        size, sha = os.path.getsize(path), _sha256(path)
        if size != side.get("bytes") or sha != side.get("sha256") or (pin and (size, sha) != pin):
            return False
        read_tsv(path, kind)
    except (OSError, ValueError, CivicError):
        return False
    # A pinned monthly file never changes. An unpinned one (nightly) must still be what the
    # server serves now: compare the validators recorded at download with a fresh HEAD.
    # Content-Length alone proves nothing (a same-size edit keeps it), so without an ETag or a
    # Last-Modified the cached copy is never reused.
    if pin:
        return True
    remote = _remote(url)
    return bool(remote[0] or remote[1]) and remote == side.get("remote")


def download(release, kind, dest="."):
    """Download one release file to `dest`, verified, then moved into place. Returns its path."""
    name, url = release_file(release, kind)
    final, pin = os.path.join(dest, name), PINS.get((release, kind))
    if os.path.exists(final) and _cached_ok(final, url, kind, pin):
        return final
    fd, tmp = tempfile.mkstemp(dir=dest, prefix=".civic-", suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            try:
                with OPEN(req, timeout=300) as r:
                    length = r.headers.get("Content-Length")
                    remote = [r.headers.get(k) for k in ("ETag", "Last-Modified", "Content-Length")]
                    if r.status != 200 or not (length or "").isdigit():
                        raise CivicError(f"{url}: HTTP {r.status}, Content-Length {length!r}")
                    got = 0
                    while got < int(length):
                        chunk = r.read(min(1 << 20, int(length) - got))
                        if not chunk:
                            break
                        out.write(chunk)
                        got += len(chunk)
            except urllib.error.HTTPError as e:
                raise CivicError(f"{url}: HTTP {e.code}") from None
            except (http.client.HTTPException, OSError) as e:
                raise CivicError(f"{url}: download failed: {e!r}") from None
            if got != int(length):
                raise CivicError(f"{url}: got {got} of {length} bytes")
        size, sha = os.path.getsize(tmp), _sha256(tmp)
        if pin and (size, sha) != pin:
            raise CivicError(f"{name}: size/sha256 {size}/{sha[:12]}… does not match the pinned release")
        read_tsv(tmp, kind)
        side_fd, side_tmp = tempfile.mkstemp(dir=dest, prefix=".civic-", suffix=".json")
        with os.fdopen(side_fd, "w", encoding="utf-8") as s:
            json.dump({"url": url, "bytes": size, "sha256": sha, "remote": remote}, s)
        os.replace(tmp, final)
        os.replace(side_tmp, final + ".sha256.json")
        return final
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise
PY
python3 -c "import civic; print('civic.py ready')"
fi
```

## Querying the API

The examples below run after the Setup block, in the same directory.

```python
import civic
from collections import Counter

g = civic.gene("BRAF")
mp_id = civic.profile_id("BRAF V600E")             # exact name among the 41 substring matches
p = civic.profile(mp_id)
v = p["variants"][0]
print(f"{g['name']} (Entrez {g['entrezId']}): profile {mp_id} {p['name']}")
print(f"  variant {v['name']}: {v['coordinates']['referenceBuild']} chr{v['coordinates']['chromosome']}:"
      f"{v['coordinates']['start']}  ClinGen {v['alleleRegistryId']}  ClinVar {v['clinvarIds']}")

acc = civic.evidence(molecularProfileId=mp_id)                      # ACCEPTED only
both = civic.evidence(status="NON_REJECTED", molecularProfileId=mp_id)
print(f"  evidence: {len(acc)} accepted, {len(both)} accepted or submitted")
print("  accepted by level:", dict(sorted(Counter(r['level'] for r in acc).items())))

# Predictive level-A evidence that supports sensitivity, with its qualifiers kept.
# How several therapies relate is part of the claim: a combination is not evidence for each drug alone.
JOIN = {"COMBINATION": " + ", "SEQUENTIAL": " then ", "SUBSTITUTES": " or "}
def therapies(r):
    if len(r["therapies"]) < 2:
        return "".join(r["therapies"])
    return JOIN.get(r["therapy_interaction"], " ? ").join(r["therapies"]) + f" [{r['therapy_interaction']}]"

for r in sorted(acc, key=lambda r: r["eid"]):
    if (r["type"], r["level"], r["direction"], r["significance"]) == ("PREDICTIVE", "A", "SUPPORTS", "SENSITIVITYRESPONSE"):
        flag = " [FLAGGED]" if r["flagged"] else ""
        print(f"  EID{r['eid']}{flag} {r['significance']} ({r['direction']}) to {therapies(r)} in {r['disease']} "
              f"(DOID:{r['doid']}, {r['origin']}, {r['source']})")
```

On 2026-12-14 this printed (counts drift as curation continues):

```text
BRAF (Entrez 673): profile 12 BRAF V600E
  variant V600E: GRCH37 chr7:140453136  ClinGen CA123643  ClinVar ['13961', '376069']
  evidence: 97 accepted, 227 accepted or submitted
  accepted by level: {'A': 6, 'B': 62, 'C': 17, 'D': 12}
  EID1409 SENSITIVITYRESPONSE (SUPPORTS) to Vemurafenib in Skin Melanoma (DOID:8923, SOMATIC, PUBMED:21639808)
  EID3017 SENSITIVITYRESPONSE (SUPPORTS) to Dabrafenib + Trametinib [COMBINATION] in Lung Non-small Cell Carcinoma (DOID:3908, SOMATIC, PUBMED:27283860)
  EID9851 SENSITIVITYRESPONSE (SUPPORTS) to Encorafenib + Cetuximab [COMBINATION] in Colorectal Cancer (DOID:9256, SOMATIC, PUBMED:31566309)
  EID12161 SENSITIVITYRESPONSE (SUPPORTS) to Dabrafenib + Trametinib [COMBINATION] in Solid Tumor (DOID:None, SOMATIC, PUBMED:37059834)
  EID12162 SENSITIVITYRESPONSE (SUPPORTS) to Trametinib + Dabrafenib [COMBINATION] in Low Grade Glioma (DOID:0080829, SOMATIC, PUBMED:36375115)
  EID13309 SENSITIVITYRESPONSE (SUPPORTS) to Encorafenib + Cetuximab + Oxaliplatin + Leucovorin + Fluorouracil [COMBINATION] in Colorectal Adenocarcinoma (DOID:0050861, SOMATIC, PUBMED:40444708)
```

A disease can lack a DOID: EID12161 is filed under "Solid Tumor" with none, so check `doid`
before joining on it.

Other filters `evidence()` accepts: `variantId`, `diseaseId`, `therapyId`, `sourceId`,
`diseaseName`, `therapyName`, `evidenceType`, `evidenceLevel`, `evidenceDirection`,
`significance` and `variantOrigin`. Enum filters take the API's names (`PREDICTIVE`, `A`,
`SUPPORTS`). `diseaseName` and `therapyName` are server-side text matches, so check the
`disease` and `therapies` fields of what comes back before relying on them.

A `NotFound` means CIViC answered and the gene, profile name or profile id is not there. A
`CivicError` means the request failed or the reply was malformed, and says nothing about
whether the record exists.

## Joining to other resources

- **ClinVar:** the variant's `clinvarIds` are ClinVar variation ids. Look them up with the
  `clinvar` skill. CIViC's somatic interpretations and ClinVar's germline classifications
  answer different questions; keep them apart.
- **ClinGen Allele Registry:** `alleleRegistryId` (`CA…`) is build-independent and is the
  safest key between resources.
- **Mutation frequencies:** `cbioportal` and `gdc` give how often a variant occurs in tumour
  cohorts. CIViC gives what is known about its consequences.
- **Target-level evidence:** `open-targets` aggregates CIViC alongside other sources at the
  target-disease level; use CIViC directly for the individual statements and their status.
- **Diseases and drugs:** `doid` is a Disease Ontology id and `ncitId` a NCI Thesaurus code.

## Get the files

CIViC publishes a **nightly** release, which changes every day, and a **monthly** release on
the first of each month, which does not change once published. For anything you need to
reproduce, use a monthly release. The helper pins the two files below by size and SHA-256.
CIViC publishes no checksums of its own, so the pins were recorded from the files on
2026-12-14.

| Kind (`download()` name) | 01-Dec-2026 file | Bytes | Rows |
|---|---|---|---|
| `acceptedEvidenceTsv` | `01-Dec-2026-AcceptedClinicalEvidenceSummaries.tsv` | 4,257,293 | 5,030 |
| `acceptedAssertionTsv` | `01-Dec-2026-AcceptedAssertionSummaries.tsv` | 248,831 | 190 |
| `acceptedAndSubmittedEvidenceTsv` | `01-Dec-2026-AcceptedAndSubmittedClinicalEvidenceSummaries.tsv` | 10,270,123 | not pinned |

Each release also has molecular-profile, variant, feature and variant-group TSVs and VCFs;
the `dataReleases` query lists their paths.

```python
import civic
from collections import Counter

path = civic.download("01-Dec-2026", "acceptedEvidenceTsv")
rows = civic.read_tsv(path, "acceptedEvidenceTsv")
print(path, len(rows), "rows")
print("status:", dict(Counter(r["evidence_status"] for r in rows)))
print("type:", dict(Counter(r["evidence_type"] for r in rows).most_common()))
braf = [r for r in rows if r["molecular_profile_id"] == "12"]
print("BRAF V600E (profile 12):", len(braf), "accepted evidence items")
```

The download is written to a temporary file, checked (byte count against `Content-Length`,
the pin when there is one, and a strict parse), and only then moved into place, with a
`.sha256.json` sidecar recording its URL, size, hash and the server's ETag, Last-Modified and
Content-Length. A cached copy is reused only when the sidecar, the file and the pin all agree.
A pinned monthly file is never re-checked against the server, because a monthly release does
not change. An unpinned file, such as a nightly one, is re-checked with a HEAD request on every
call and downloaded again when any of those three validators has changed; if the HEAD request
fails, the call raises rather than serving a copy whose freshness is unknown. A HEAD reply carrying only Content-Length is not enough, because a
same-size edit keeps the length: without an ETag or a Last-Modified, the file is downloaded
again every time. The TSVs use
CIViC's labels (`Predictive`, `Supports`, `accepted`) rather than the API's enum names.

On 2026-12-14 this printed:

```text
./01-Dec-2026-AcceptedClinicalEvidenceSummaries.tsv 5030 rows
status: {'accepted': 5030}
type: {'Predictive': 2933, 'Predisposing': 681, 'Prognostic': 563, 'Diagnostic': 506, 'Functional': 180, 'Oncogenic': 167}
BRAF V600E (profile 12): 97 accepted evidence items
```

## Try it

**Data.** The live CIViC GraphQL API and the 01-Dec-2026 monthly release, both CC0, open and
keyless. Confirmed reachable on 2026-12-14. The block writes the helper, checks the status
trap and the paging on BRAF V600E, reads EID1409, downloads and verifies the pinned release
file, and then feeds the helper malformed replies to check that each one raises.

**Invariants** (a failure means the skill is wrong): every returned record has the status
asked for; accepted is a subset of accepted-or-submitted; paging returns exactly
`totalCount` distinct ids; the pinned file matches its SHA-256; GraphQL errors, non-JSON
replies, repeats, early ends, wrong-profile records and short downloads all raise.

**Observed values** (dated; a mismatch is drift to investigate): 97 accepted and 227
non-rejected items for profile 12, and EID1409's fields, on 2026-12-14.

**Run.** In an empty directory:

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > civic.py <<'PY'
"""civic.py: CIViC GraphQL and release-file helpers (Python standard library only)."""
import csv, hashlib, http.client, json, os, tempfile, time, urllib.error, urllib.request

API = "https://civicdb.org/api/graphql"
SITE = "https://civicdb.org"
UA = "heurekaskills-civic/1.0"
PAGE = 100                      # the server silently caps `first` at 100
OPEN = urllib.request.urlopen   # replaceable in tests

class CivicError(Exception):
    """A request failed or a reply was malformed. Never read this as 'no data'."""

class NotFound(CivicError):
    """CIViC answered normally and the requested id or name does not exist."""

STATUS_FILTER = {"ACCEPTED": {"ACCEPTED"}, "SUBMITTED": {"SUBMITTED"}, "REJECTED": {"REJECTED"},
                 "NON_REJECTED": {"ACCEPTED", "SUBMITTED"}, "ALL": {"ACCEPTED", "SUBMITTED", "REJECTED"}}
ENUMS = {"evidenceLevel": {"A", "B", "C", "D", "E"},
         "evidenceType": {"DIAGNOSTIC", "PROGNOSTIC", "PREDICTIVE", "PREDISPOSING", "FUNCTIONAL", "ONCOGENIC"},
         "evidenceDirection": {"SUPPORTS", "DOES_NOT_SUPPORT", "NA"},
         "variantOrigin": {"SOMATIC", "RARE_GERMLINE", "COMMON_GERMLINE", "UNKNOWN", "COMBINED", "MIXED", "NA"}}
FILTERS = {"molecularProfileId": "Int", "variantId": "Int", "diseaseId": "Int", "therapyId": "Int",
           "sourceId": "Int", "diseaseName": "String", "therapyName": "String",
           "evidenceType": "EvidenceType", "evidenceLevel": "EvidenceLevel",
           "evidenceDirection": "EvidenceDirection", "significance": "EvidenceSignificance",
           "variantOrigin": "VariantOrigin"}
EVIDENCE = ("id name status evidenceLevel evidenceType evidenceDirection significance variantOrigin "
            "evidenceRating therapyInteractionType flagged disease { id name doid } "
            "therapies { id name ncitId } molecularProfile { id name variants { id } } "
            "source { id citationId sourceType }")
CHECKED = {"evidenceType": "evidenceType", "evidenceLevel": "evidenceLevel",
           "evidenceDirection": "evidenceDirection", "significance": "significance",
           "variantOrigin": "variantOrigin"}   # filter -> field it must equal on every record


def _post(body, tries=4):
    data = json.dumps(body).encode()
    for i in range(tries):
        req = urllib.request.Request(API, data=data, headers={
            "Content-Type": "application/json", "Accept": "application/json", "User-Agent": UA})
        try:
            with OPEN(req, timeout=120) as r:
                status, ctype, raw = r.status, r.headers.get("Content-Type", ""), r.read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and i < tries - 1:
                time.sleep(2 ** i)
                continue
            raise CivicError(f"HTTP {e.code} from CIViC") from None
        except (http.client.HTTPException, OSError) as e:
            if i < tries - 1:
                time.sleep(2 ** i)
                continue
            raise CivicError(f"request to CIViC failed: {e!r}") from None
        if status != 200 or "json" not in ctype.lower():
            raise CivicError(f"unexpected reply: HTTP {status}, {ctype or 'no content type'}")
        return raw
    raise CivicError("request to CIViC failed")


def gql(query, **variables):
    """POST a GraphQL query. Any `errors` entry raises, even when data came back with it."""
    try:
        doc = json.loads(_post({"query": query, "variables": variables}).decode("utf-8-sig"))
    except ValueError:
        raise CivicError("reply is not JSON") from None
    if not isinstance(doc, dict):
        raise CivicError("reply is not a JSON object")
    errs = doc.get("errors")
    if errs:
        msgs = [e.get("message", e) if isinstance(e, dict) else e for e in (errs if isinstance(errs, list) else [errs])]
        raise CivicError("GraphQL errors: " + "; ".join(map(str, msgs)))
    if not isinstance(doc.get("data"), dict):
        raise CivicError("reply has no data object")
    return doc["data"]


def _field(data, key):
    """data[key]; a reply that omits the field is malformed, not an absence."""
    if key not in data:
        raise CivicError(f"reply has no {key!r} field")
    return data[key]


def _id(x):
    return type(x) is int and x > 0


def _pages(field, decl, args, fields, **variables):
    """Collect every node of a connection; the count must equal totalCount, with no repeats."""
    query = (f"query($first: Int!, $after: String{decl}) {{ {field}(first: $first, after: $after{args}) "
             f"{{ totalCount pageInfo {{ hasNextPage endCursor }} nodes {{ {fields} }} }} }}")
    out, seen, total, after = [], set(), None, None
    while True:
        conn = _field(gql(query, first=PAGE, after=after, **variables), field)
        if not isinstance(conn, dict):
            raise CivicError(f"{field}: reply has no connection object")
        t, nodes, info = conn.get("totalCount"), conn.get("nodes"), conn.get("pageInfo")
        if type(t) is not int or t < 0 or not isinstance(nodes, list) or not isinstance(info, dict):
            raise CivicError(f"{field}: malformed page")
        if total is None:
            total = t
        elif t != total:
            raise CivicError(f"{field}: total changed from {total} to {t} while paging; re-run")
        if len(nodes) > PAGE:
            raise CivicError(f"{field}: page longer than {PAGE}")
        more = info.get("hasNextPage")
        if type(more) is not bool:
            raise CivicError(f"{field}: pageInfo.hasNextPage is not a boolean")
        for n in nodes:
            if not isinstance(n, dict) or not _id(n.get("id")):
                raise CivicError(f"{field}: node without an integer id")
            if n["id"] in seen:
                raise CivicError(f"{field}: id {n['id']} returned twice")
            seen.add(n["id"])
            out.append(n)
        if len(out) > total:
            raise CivicError(f"{field}: {len(out)} records for a total of {total}")
        if not more:
            break
        cursor = info.get("endCursor")
        if len(out) == total or not nodes or not isinstance(cursor, str) or not cursor or cursor == after:
            raise CivicError(f"{field}: page claims more results but cannot continue")
        after = cursor
    if len(out) != total:
        raise CivicError(f"{field}: collected {len(out)} of {total}")
    return out


def gene(symbol):
    """Gene record by symbol. NotFound only when CIViC returns null for it."""
    g = _field(gql("query($s: String!) { gene(entrezSymbol: $s) { id name entrezId } }", s=symbol), "gene")
    if g is None:
        raise NotFound(f"CIViC has no gene {symbol!r}")
    if not isinstance(g, dict) or g.get("name") != symbol or not _id(g.get("id")) or not _id(g.get("entrezId")):
        raise CivicError(f"gene lookup for {symbol!r} returned {g!r}")
    return g


def profile_id(name):
    """The id of the molecular profile whose name is exactly `name` (the search is a substring match)."""
    hits = _pages("molecularProfiles", ", $n: String", ", name: $n", "id name", n=name)
    if any(not isinstance(h.get("name"), str) or not h["name"] for h in hits):
        raise CivicError("molecularProfiles: a record has no name")
    exact = [h["id"] for h in hits if h["name"] == name]
    if not exact:
        raise NotFound(f"no molecular profile named exactly {name!r} ({len(hits)} contain it)")
    if len(exact) > 1:
        raise CivicError(f"{len(exact)} profiles are named {name!r}: {exact}")
    return exact[0]


def profile(mp_id):
    """Molecular profile with its variants and their join keys. Coordinates are GRCh37."""
    q = ("query($id: Int!) { molecularProfile(id: $id) { id name variants { id name __typename "
         "... on GeneVariant { alleleRegistryId clinvarIds hgvsDescriptions feature { name } "
         "coordinates { referenceBuild chromosome start stop referenceBases variantBases } } } } }")
    p = _field(gql(q, id=mp_id), "molecularProfile")
    if p is None:
        raise NotFound(f"CIViC has no molecular profile {mp_id}")
    if not isinstance(p, dict) or p.get("id") != mp_id or not isinstance(p.get("name"), str) or not p["name"] \
            or not isinstance(p.get("variants"), list) or not p["variants"]:
        raise CivicError(f"molecular profile lookup for {mp_id} returned {p!r}")
    for v in p["variants"]:
        if not isinstance(v, dict) or not _id(v.get("id")) or not isinstance(v.get("name"), str) or not v["name"]:
            raise CivicError(f"molecular profile {mp_id}: malformed variant {v!r}")
    return p


def _evidence_record(n, wanted, filters):
    for key, allowed in ENUMS.items():
        if n.get(key) not in allowed:
            raise CivicError(f"EID{n['id']}: unexpected {key} {n.get(key)!r}")
    if n.get("status") not in wanted:
        raise CivicError(f"EID{n['id']}: status {n.get('status')!r} is outside the filter {sorted(wanted)}")
    if not isinstance(n.get("significance"), str) or not n["significance"]:
        raise CivicError(f"EID{n['id']}: no significance")
    if type(n.get("flagged")) is not bool:
        raise CivicError(f"EID{n['id']}: flagged is not a boolean")
    prof, src, ther = n.get("molecularProfile"), n.get("source"), n.get("therapies")
    if not isinstance(prof, dict) or type(prof.get("id")) is not int:
        raise CivicError(f"EID{n['id']}: no molecular profile")
    if not isinstance(src, dict) or not isinstance(ther, list) or not all(isinstance(t, dict) for t in ther):
        raise CivicError(f"EID{n['id']}: malformed source or therapies")
    disease = n.get("disease") or {}
    if not isinstance(disease, dict):
        raise CivicError(f"EID{n['id']}: malformed disease")
    got = {"molecularProfileId": prof["id"], "diseaseId": disease.get("id"), "sourceId": src.get("id")}
    for key, value in filters.items():           # every requested predicate holds on every record
        if key in CHECKED and n.get(CHECKED[key]) != value:
            raise CivicError(f"EID{n['id']}: {CHECKED[key]} {n.get(CHECKED[key])!r} does not match the filter {value!r}")
        if key in got and got[key] != value:
            raise CivicError(f"EID{n['id']}: {key} {got[key]!r} does not match the filter {value!r}")
        if key == "therapyId" and value not in [t.get("id") for t in ther]:
            raise CivicError(f"EID{n['id']}: therapy {value} is not on this item")
        if key == "variantId" and value not in [v.get("id") for v in prof.get("variants") or [] if isinstance(v, dict)]:
            raise CivicError(f"EID{n['id']}: variant {value} is not in its molecular profile")
    return {"eid": n["id"], "status": n["status"], "level": n["evidenceLevel"], "type": n["evidenceType"],
            "direction": n["evidenceDirection"], "significance": n["significance"],
            "origin": n["variantOrigin"], "rating": n.get("evidenceRating"),
            "profile_id": prof["id"], "profile": prof.get("name"),
            "disease": disease.get("name"), "doid": disease.get("doid"),
            "therapies": [t.get("name") for t in ther],
            "therapy_interaction": n.get("therapyInteractionType"),
            "source": f"{src.get('sourceType')}:{src.get('citationId')}", "flagged": n.get("flagged")}


def evidence(status="ACCEPTED", **filters):
    """Every evidence item matching the filters. Defaults to ACCEPTED, not the server's NON_REJECTED."""
    if status not in STATUS_FILTER:
        raise ValueError(f"status must be one of {sorted(STATUS_FILTER)}")
    unknown = set(filters) - set(FILTERS)
    if unknown:
        raise ValueError(f"unsupported filters: {sorted(unknown)}")
    decl = ", $status: EvidenceStatusFilter" + "".join(f", ${k}: {FILTERS[k]}" for k in filters)
    args = ", status: $status" + "".join(f", {k}: ${k}" for k in filters)
    nodes = _pages("evidenceItems", decl, args, EVIDENCE, status=status, **filters)
    return [_evidence_record(n, STATUS_FILTER[status], filters) for n in nodes]


# ---- release files ---------------------------------------------------------------
KINDS = {  # kind -> expected header (all three use the same layout family, checked exactly)
    "acceptedEvidenceTsv": "molecular_profile molecular_profile_id disease doid phenotypes therapies "
        "therapy_interaction_type evidence_type evidence_direction evidence_level significance "
        "evidence_statement citation_id source_type asco_abstract_id citation nct_ids rating "
        "evidence_status evidence_id variant_origin last_review_date evidence_civic_url "
        "molecular_profile_civic_url is_flagged",
    "acceptedAssertionTsv": "molecular_profile molecular_profile_id disease doid phenotypes therapies "
        "assertion_type assertion_direction significance acmg_codes amp_category clingen_codes "
        "nccn_guideline nccn_guideline_version regulatory_approval fda_companion_test "
        "assertion_summary assertion_description assertion_id evidence_item_ids last_review_date "
        "assertion_civic_url evidence_items_civic_url molecular_profile_civic_url is_flagged"}
KINDS["acceptedAndSubmittedEvidenceTsv"] = KINDS["acceptedEvidenceTsv"]
ID_COLUMN = {"acceptedEvidenceTsv": "evidence_id", "acceptedAndSubmittedEvidenceTsv": "evidence_id",
             "acceptedAssertionTsv": "assertion_id"}
STATUSES = {"acceptedEvidenceTsv": {"accepted"}, "acceptedAndSubmittedEvidenceTsv": {"accepted", "submitted"}}
PINS = {  # (release, kind) -> (bytes, sha256); monthly releases do not change once published
    ("01-Dec-2026", "acceptedEvidenceTsv"):
        (4257293, "f0939052f19ee64154061ed6183a9cdc1e406a96db90fccce14fcddcda427d08"),
    ("01-Dec-2026", "acceptedAssertionTsv"):
        (248831, "06aec5f093f876651be12498e3f15117a65bd783f8e0af16a2661f8e6cf9a51a")}


def read_tsv(path, kind):
    """Parse a release TSV strictly: exact header, same width on every row, unique ids."""
    with open(path, newline="", encoding="utf-8", errors="strict") as f:
        rows = list(csv.reader(f, delimiter="\t", quoting=csv.QUOTE_NONE))
    if not rows or rows[0] != KINDS[kind].split():
        raise CivicError(f"{path}: header is not the expected {kind} layout")
    head, ids, out = rows[0], set(), []
    for i, r in enumerate(rows[1:], 2):
        if len(r) != len(head):
            raise CivicError(f"{path}: line {i} has {len(r)} fields, expected {len(head)}")
        rec = dict(zip(head, r))
        rid, mp = rec[ID_COLUMN[kind]], rec["molecular_profile_id"]
        if not (rid.isdigit() and rid[0] != "0") or rid in ids:
            raise CivicError(f"{path}: line {i} has a missing, malformed or repeated id {rid!r}")
        if not (mp.isdigit() and mp[0] != "0"):
            raise CivicError(f"{path}: line {i} has a missing or malformed molecular_profile_id {mp!r}")
        if kind in STATUSES and rec["evidence_status"] not in STATUSES[kind]:
            raise CivicError(f"{path}: line {i} has status {rec['evidence_status']!r} in a {kind} file")
        ids.add(rid)
        out.append(rec)
    if not out:
        raise CivicError(f"{path}: no rows")
    return out


def release_file(release, kind):
    """(filename, url) for one file of a named release ('nightly' or e.g. '01-Dec-2026')."""
    if kind not in KINDS:
        raise ValueError(f"kind must be one of {sorted(KINDS)}")
    rels = _field(gql("{ dataReleases { name %s { filename path } } }" % kind), "dataReleases")
    if not isinstance(rels, list):
        raise CivicError("dataReleases reply is not a list")
    match = [r for r in rels if isinstance(r, dict) and r.get("name") == release]
    if len(match) != 1:
        raise NotFound(f"CIViC lists no release named {release!r}") if not match else CivicError("release listed twice")
    f = match[0].get(kind)
    if not isinstance(f, dict) or not str(f.get("path", "")).startswith(f"/downloads/{release}/") \
            or os.path.basename(f["path"]) != f.get("filename"):
        raise CivicError(f"release {release}: malformed {kind} entry {f!r}")
    return f["filename"], SITE + f["path"]


def _sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def _remote(url):
    """(ETag, Last-Modified, Content-Length) of the file now served at `url`, by HEAD."""
    req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": UA})
    try:
        with OPEN(req, timeout=60) as r:
            if r.status != 200:
                raise CivicError(f"{url}: HEAD returned HTTP {r.status}")
            return [r.headers.get(k) for k in ("ETag", "Last-Modified", "Content-Length")]
    except urllib.error.HTTPError as e:
        raise CivicError(f"{url}: HEAD returned HTTP {e.code}") from None
    except (http.client.HTTPException, OSError) as e:
        raise CivicError(f"{url}: HEAD failed: {e!r}") from None


def _cached_ok(path, url, kind, pin):
    try:
        with open(path + ".sha256.json", encoding="utf-8") as f:
            side = json.load(f)
        if not isinstance(side, dict) or side.get("url") != url:
            return False
        size, sha = os.path.getsize(path), _sha256(path)
        if size != side.get("bytes") or sha != side.get("sha256") or (pin and (size, sha) != pin):
            return False
        read_tsv(path, kind)
    except (OSError, ValueError, CivicError):
        return False
    # A pinned monthly file never changes. An unpinned one (nightly) must still be what the
    # server serves now: compare the validators recorded at download with a fresh HEAD.
    # Content-Length alone proves nothing (a same-size edit keeps it), so without an ETag or a
    # Last-Modified the cached copy is never reused.
    if pin:
        return True
    remote = _remote(url)
    return bool(remote[0] or remote[1]) and remote == side.get("remote")


def download(release, kind, dest="."):
    """Download one release file to `dest`, verified, then moved into place. Returns its path."""
    name, url = release_file(release, kind)
    final, pin = os.path.join(dest, name), PINS.get((release, kind))
    if os.path.exists(final) and _cached_ok(final, url, kind, pin):
        return final
    fd, tmp = tempfile.mkstemp(dir=dest, prefix=".civic-", suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            try:
                with OPEN(req, timeout=300) as r:
                    length = r.headers.get("Content-Length")
                    remote = [r.headers.get(k) for k in ("ETag", "Last-Modified", "Content-Length")]
                    if r.status != 200 or not (length or "").isdigit():
                        raise CivicError(f"{url}: HTTP {r.status}, Content-Length {length!r}")
                    got = 0
                    while got < int(length):
                        chunk = r.read(min(1 << 20, int(length) - got))
                        if not chunk:
                            break
                        out.write(chunk)
                        got += len(chunk)
            except urllib.error.HTTPError as e:
                raise CivicError(f"{url}: HTTP {e.code}") from None
            except (http.client.HTTPException, OSError) as e:
                raise CivicError(f"{url}: download failed: {e!r}") from None
            if got != int(length):
                raise CivicError(f"{url}: got {got} of {length} bytes")
        size, sha = os.path.getsize(tmp), _sha256(tmp)
        if pin and (size, sha) != pin:
            raise CivicError(f"{name}: size/sha256 {size}/{sha[:12]}… does not match the pinned release")
        read_tsv(tmp, kind)
        side_fd, side_tmp = tempfile.mkstemp(dir=dest, prefix=".civic-", suffix=".json")
        with os.fdopen(side_fd, "w", encoding="utf-8") as s:
            json.dump({"url": url, "bytes": size, "sha256": sha, "remote": remote}, s)
        os.replace(tmp, final)
        os.replace(side_tmp, final + ".sha256.json")
        return final
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise
PY
python3 - <<'PY'
import io, json, os, civic

fails = 0
def check(ok, what):
    global fails
    print(("ok   " if ok else "FAIL ") + what)
    fails += 0 if ok else 1

def raises(exc, fn, what):
    try:
        fn()
    except exc:
        return check(True, what)
    except Exception as e:
        return check(False, f"{what} (raised {type(e).__name__}: {e})")
    check(False, f"{what} (no error)")

# ---- live API ----
g = civic.gene("BRAF")
check(g["id"] == 5 and g["entrezId"] == 673, "gene BRAF is CIViC gene 5, Entrez 673")
mp = civic.profile_id("BRAF V600E")
check(mp == 12, "exact-name lookup picks profile 12 out of the substring matches")
p = civic.profile(12)
v = p["variants"][0]
c = v["coordinates"]
check(p["name"] == "BRAF V600E" and [(x["id"], x["name"]) for x in p["variants"]] == [(12, "V600E")]
      and v["feature"]["name"] == "BRAF" and v["alleleRegistryId"] == "CA123643"
      and sorted(v["clinvarIds"]) == ["13961", "376069"]
      and (c["referenceBuild"], c["chromosome"], c["start"], c["stop"], c["referenceBases"], c["variantBases"])
          == ("GRCH37", "7", 140453136, 140453136, "A", "T"),
      "profile 12 is exactly BRAF V600E: one variant, CA123643, ClinVar 13961/376069, GRCh37 chr7:140453136 A>T")
raises(civic.NotFound, lambda: civic.profile(999999999), "an unknown profile id is NotFound")
raises(civic.NotFound, lambda: civic.gene("NOTAGENE1"), "an unknown gene symbol is NotFound")

acc = civic.evidence(molecularProfileId=12)
both = civic.evidence(status="NON_REJECTED", molecularProfileId=12)
ids_acc, ids_both = {r["eid"] for r in acc}, {r["eid"] for r in both}
check({r["status"] for r in acc} == {"ACCEPTED"}, f"default status is ACCEPTED only ({len(acc)} items)")
check(ids_acc < ids_both and {r["status"] for r in both} == {"ACCEPTED", "SUBMITTED"},
      f"NON_REJECTED adds submitted items ({len(both)} in all)")
check({r["eid"] for r in both if r["status"] == "ACCEPTED"} == ids_acc,
      "the accepted items in the wider query are exactly the ACCEPTED query's items")
pred_a = civic.evidence(molecularProfileId=12, evidenceType="PREDICTIVE", evidenceLevel="A",
                        evidenceDirection="SUPPORTS", significance="SENSITIVITYRESPONSE")
check(pred_a and {r["eid"] for r in pred_a} == {r["eid"] for r in acc if (r["type"], r["level"], r["direction"],
      r["significance"]) == ("PREDICTIVE", "A", "SUPPORTS", "SENSITIVITYRESPONSE")},
      f"server-side filters return the same {len(pred_a)} items as filtering locally")
check(len(both) > civic.PAGE and len(ids_both) == len(both), "paging past 100 returns distinct ids")
e = next((r for r in acc if r["eid"] == 1409), None)
check(e is not None and (e["level"], e["type"], e["direction"], e["significance"], e["origin"], e["doid"],
      e["therapies"], e["source"]) == ("A", "PREDICTIVE", "SUPPORTS", "SENSITIVITYRESPONSE", "SOMATIC",
      "8923", ["Vemurafenib"], "PUBMED:21639808"), "EID1409: level A predictive sensitivity to vemurafenib in DOID:8923")

# ---- pinned release file ----
path = civic.download("01-Dec-2026", "acceptedEvidenceTsv")
rows = civic.read_tsv(path, "acceptedEvidenceTsv")
check(len(rows) == 5030 and {r["evidence_status"] for r in rows} == {"accepted"},
      "01-Dec-2026 accepted evidence: 5,030 rows, all accepted")
check(sum(r["molecular_profile_id"] == "12" for r in rows) == 97, "profile 12 has 97 rows in that release")
apath = civic.download("01-Dec-2026", "acceptedAssertionTsv")
arows = civic.read_tsv(apath, "acceptedAssertionTsv")
check(len(arows) == 190 and civic._sha256(apath) == civic.PINS[("01-Dec-2026", "acceptedAssertionTsv")][1],
      "01-Dec-2026 accepted assertions: 190 rows, pinned SHA-256")
r1409 = [r for r in rows if r["evidence_id"] == "1409"]
check(len(r1409) == 1 and r1409[0]["evidence_level"] == "A" and r1409[0]["significance"] == "Sensitivity/Response",
      "EID1409 is in the release file with the same level and significance")
with open(path, "r+b") as f:                      # same-size corruption of the cached copy
    f.seek(5000); b = f.read(1); f.seek(5000); f.write(bytes([b[0] ^ 1]))
path2 = civic.download("01-Dec-2026", "acceptedEvidenceTsv")
check(path2 == path and civic._sha256(path) == civic.PINS[("01-Dec-2026", "acceptedEvidenceTsv")][1],
      "a corrupted cached copy is detected and downloaded again")

# same-size substitution served for the pinned file: parses, right length, wrong hash
real_bytes = open(path, "rb").read()
i = real_bytes.index(b"Phase 3 randomized")
swapped = real_bytes[:i] + b"Phase 4" + real_bytes[i + 7:]
check(len(swapped) == len(real_bytes) and swapped != real_bytes, "(a same-size substitute was built)")

# ---- strict TSV parsing ----
hdr = civic.KINDS["acceptedEvidenceTsv"].split()
def row(eid, status="accepted", mp="12"):
    r = ["x"] * len(hdr)
    r[hdr.index("evidence_id")], r[hdr.index("evidence_status")], r[hdr.index("molecular_profile_id")] = str(eid), status, mp
    return "\t".join(r)
bad_hdr = ["evidence_ident" if h == "evidence_statement" else h for h in hdr]   # same width, one name wrong
short_row = row(1).rsplit("\t", 1)[0]                                            # drops is_flagged only
for name, text, what in (("h.tsv", "\t".join(bad_hdr) + "\n" + row(1) + "\n", "a TSV with another header raises"),
                         ("w.tsv", "\t".join(hdr) + "\n" + short_row + "\n", "a row of the wrong width raises"),
                         ("d.tsv", "\t".join(hdr) + "\n" + row(1) + "\n" + row(1) + "\n", "a repeated evidence id raises"),
                         ("z.tsv", "\t".join(hdr) + "\n" + row(1) + "\n" + row("01") + "\n", "a zero-padded evidence id raises"),
                         ("s.tsv", "\t".join(hdr) + "\n" + row(1, status="submitted") + "\n",
                          "a submitted row in an accepted-evidence file raises"),
                         ("m.tsv", "\t".join(hdr) + "\n" + row(1, mp="") + "\n",
                          "a blank molecular_profile_id raises")):
    with open(name, "w", encoding="utf-8") as f:
        f.write(text)
    raises(civic.CivicError, lambda: civic.read_tsv(name, "acceptedEvidenceTsv"), what)

# ---- stubbed replies: each must raise ----
class Reply:
    def __init__(self, body, status=200, ctype="application/json", length=None, etag=None):
        self.body, self.status = body, status
        self.headers = {"Content-Type": ctype, "Content-Length": str(len(body) if length is None else length),
                        "ETag": etag, "Last-Modified": None}
        self._io = io.BytesIO(body)
    def read(self, n=-1): return self._io.read(n)
    def __enter__(self): return self
    def __exit__(self, *a): return False

real = civic.OPEN
def stub(*replies):
    it = iter(replies)
    civic.OPEN = lambda req, timeout=None: next(it)

def page(ids, total, more, cursor="c1", status="ACCEPTED", mp=12, flagged=False):
    nodes = [{"id": i, "status": status, "evidenceLevel": "B", "evidenceType": "PREDICTIVE",
              "evidenceDirection": "SUPPORTS", "significance": "RESISTANCE", "variantOrigin": "SOMATIC",
              "molecularProfile": {"id": mp, "name": "x"}, "source": {}, "therapies": [], "flagged": flagged} for i in ids]
    return Reply(json.dumps({"data": {"evidenceItems": {"totalCount": total, "nodes": nodes,
                 "pageInfo": {"hasNextPage": more, "endCursor": cursor}}}}).encode())

try:
    stub(Reply(json.dumps({"data": {"gene": {"id": 5, "name": "BRAF", "entrezId": 673}},
                           "errors": [{"message": "partial failure"}]}).encode()))
    raises(civic.CivicError, lambda: civic.gene("BRAF"), "an errors array alongside data raises")
    stub(Reply(b"<html>maintenance</html>", ctype="text/html"))
    raises(civic.CivicError, lambda: civic.gene("BRAF"), "an HTML reply raises")
    stub(Reply(b'{"data": {"gene": {"id": 5, "name": "BRAF", "entrezId": 673}}}', ctype="text/html"))
    raises(civic.CivicError, lambda: civic.gene("BRAF"), "a JSON body served as text/html raises")
    stub(Reply(b'{"data": null}'))
    raises(civic.CivicError, lambda: civic.gene("BRAF"), "a null data object raises")
    stub(Reply(b'{"data": {"gene": {"id": 6, "name": "KRAS", "entrezId": 3845}}}'))
    raises(civic.CivicError, lambda: civic.gene("BRAF"), "a record for another gene raises")
    stub(page([1, 2], 4, True), page([2, 3], 4, False))
    raises(civic.CivicError, lambda: civic.evidence(molecularProfileId=12), "a repeated id across pages raises")
    stub(page([1, 2], 3, False))
    raises(civic.CivicError, lambda: civic.evidence(molecularProfileId=12), "an early end before totalCount raises")
    stub(page([1], 2, True), page([2], 3, False, cursor="c2"))
    raises(civic.CivicError, lambda: civic.evidence(molecularProfileId=12), "a total that changes mid-paging raises")
    stub(page([1], 1, False, status="SUBMITTED"))
    raises(civic.CivicError, lambda: civic.evidence(molecularProfileId=12), "a submitted item in an ACCEPTED query raises")
    stub(page([1], 1, False, mp=13))
    raises(civic.CivicError, lambda: civic.evidence(molecularProfileId=12), "an item from another profile raises")
    good = ("\t".join(hdr) + "\n" + row(7) + "\n").encode()                    # a well-formed TSV
    nightly = {"name": "nightly", "acceptedEvidenceTsv": {"filename": "n.tsv", "path": "/downloads/nightly/n.tsv"}}
    rel = {"name": "01-Dec-2026", "acceptedEvidenceTsv": {"filename": "f.tsv", "path": "/downloads/01-Dec-2026/f.tsv"}}
    stub(Reply(json.dumps({"data": {"dataReleases": [nightly]}}).encode()),
         Reply(good, ctype="text/plain", length=len(good) + 10))
    os.mkdir("short")
    raises(civic.CivicError, lambda: civic.download("nightly", "acceptedEvidenceTsv", dest="short"),
           "a download shorter than Content-Length raises")
    check(os.listdir("short") == [], "and leaves nothing behind")
    stub(Reply(json.dumps({"data": {"dataReleases": [rel]}}).encode()), Reply(swapped, ctype="text/plain"))
    os.mkdir("swap")
    raises(civic.CivicError, lambda: civic.download("01-Dec-2026", "acceptedEvidenceTsv", dest="swap"),
           "a same-size substitute for the pinned file fails its SHA-256")
    stub(Reply(json.dumps({"data": {"dataReleases": [rel]}}).encode()), Reply(good, ctype="text/plain"))
    os.mkdir("badpin")
    raises(civic.CivicError, lambda: civic.download("01-Dec-2026", "acceptedEvidenceTsv", dest="badpin"),
           "bytes that do not match the pinned SHA-256 raise")
    check(os.listdir("badpin") == [], "and leave nothing behind")

    # malformed paging and lookups must raise CivicError, never return [] or NotFound
    def conn(total, nodes, info):
        return Reply(json.dumps({"data": {"evidenceItems": {"totalCount": total, "nodes": nodes, "pageInfo": info}}}).encode())
    stub(conn(0, [], {}))
    raises(civic.CivicError, lambda: civic.evidence(molecularProfileId=12), "a page with no hasNextPage raises")
    stub(conn(0, [], {"hasNextPage": "true", "endCursor": "c"}))
    raises(civic.CivicError, lambda: civic.evidence(molecularProfileId=12), "a string hasNextPage raises")
    stub(page([1], 1, True))
    raises(civic.CivicError, lambda: civic.evidence(molecularProfileId=12), "more pages claimed after totalCount is reached raises")
    for lookup, what in ((lambda: civic.gene("BRAF"), "gene"), (lambda: civic.profile(12), "profile")):
        stub(Reply(b'{"data": {}}'))
        try:
            lookup()
            check(False, f"a {what} reply with no field raises CivicError (no error)")
        except civic.NotFound:
            check(False, f"a {what} reply with no field raises CivicError (got NotFound)")
        except civic.CivicError:
            check(True, f"a {what} reply with no field raises CivicError, not NotFound")
    stub(Reply(json.dumps({"data": {"molecularProfiles": {"totalCount": 1, "nodes": [{"id": 12}],
               "pageInfo": {"hasNextPage": False, "endCursor": None}}}}).encode()))
    try:
        civic.profile_id("BRAF V600E")
        check(False, "a search hit without a name raises CivicError (no error)")
    except civic.NotFound:
        check(False, "a search hit without a name raises CivicError (got NotFound)")
    except civic.CivicError:
        check(True, "a search hit without a name raises CivicError, not NotFound")
    stub(Reply(json.dumps({"data": {"molecularProfile": {"id": 12, "name": "BRAF V600E", "variants": [{"id": 12}]}}}).encode()))
    raises(civic.CivicError, lambda: civic.profile(12), "a profile variant without a name raises")
    stub(page([1], 1, False, flagged="yes"))
    raises(civic.CivicError, lambda: civic.evidence(molecularProfileId=12), "a non-boolean flagged value raises")
    stub(page([1], 1, False, flagged=True))
    check(civic.evidence(molecularProfileId=12)[0]["flagged"] is True, "a flagged item is returned with flagged=True")
    stub(page([1], 1, False))
    raises(civic.CivicError, lambda: civic.evidence(molecularProfileId=12, evidenceType="DIAGNOSTIC"),
           "an item that does not match a requested filter raises")

    # nightly freshness: the cache is reused only while the server's validators are unchanged
    newer = ("\t".join(hdr) + "\n" + row(8) + "\n").encode()
    ls = lambda: Reply(json.dumps({"data": {"dataReleases": [nightly]}}).encode())
    os.mkdir("fresh")
    stub(ls(), Reply(good, ctype="text/plain", etag='"a"'))
    f1 = civic.download("nightly", "acceptedEvidenceTsv", dest="fresh")
    stub(ls(), Reply(b"", ctype="text/plain", length=len(good), etag='"a"'))
    civic.download("nightly", "acceptedEvidenceTsv", dest="fresh")
    stub(ls(), Reply(b"", ctype="text/plain", length=len(newer), etag='"b"'), Reply(newer, ctype="text/plain", etag='"b"'))
    f3 = civic.download("nightly", "acceptedEvidenceTsv", dest="fresh")
    check([r["evidence_id"] for r in civic.read_tsv(f3, "acceptedEvidenceTsv")] == ["8"],
          "a changed nightly ETag triggers a fresh download")
    same = ("\t".join(hdr) + "\n" + row(9) + "\n").encode()                    # same size as `newer`
    if not (len(same) == len(newer) and same != newer): raise AssertionError
    stub(ls(), Reply(b"", ctype="text/plain", length=len(newer)), Reply(newer, ctype="text/plain"))
    civic.download("nightly", "acceptedEvidenceTsv", dest="fresh")             # cached with no ETag or Last-Modified
    stub(ls(), Reply(b"", ctype="text/plain", length=len(newer)), Reply(same, ctype="text/plain"))
    f4 = civic.download("nightly", "acceptedEvidenceTsv", dest="fresh")
    check([r["evidence_id"] for r in civic.read_tsv(f4, "acceptedEvidenceTsv")] == ["9"],
          "a HEAD with only Content-Length is not trusted: a same-size change is downloaded")
    def head_fails(req, timeout=None):
        if req.get_method() == "HEAD":
            raise OSError("no route")
        return ls()
    civic.OPEN = head_fails
    raises(civic.CivicError, lambda: civic.download("nightly", "acceptedEvidenceTsv", dest="fresh"),
           "a failed HEAD on a cached nightly file raises instead of serving it")
finally:
    civic.OPEN = real

print("all checks passed" if not fails else f"{fails} check(s) FAILED")
raise SystemExit(1 if fails else 0)
PY
```

**Expect.** Fifty-one `ok` lines, then `all checks passed`, and exit status 0. On
2026-12-14 the live counts printed were `97 items` accepted and `227 in all`. Those two
numbers will grow as curation continues; every other line is an invariant.

## Sources

- CIViC: https://civicdb.org, and the GraphQL API at https://civicdb.org/api/graphql
- CIViC documentation, FAQ ("How is CIViC licensed?"): https://civic.readthedocs.io/en/latest/about/faq.html
- Griffith M et al. CIViC is a community knowledgebase for expert crowdsourcing the clinical
  interpretation of variants in cancer. Nat Genet 2017. PMID:28138153
- Krysiak K et al. CIViCdb 2022: evolution of an open-access cancer variant interpretation
  knowledgebase. Nucleic Acids Res 2023. PMID:36373660
