---
name: veriobench
description: Access VerioBench, 290 decision cases testing whether bioinformatics agents pick the right Snakemake workflow (180) and the right recovery after a failed step (110). Fetch the CC BY 4.0 release pinned by commit and SHA-256, keep reviewer labels on the scoring side, strip the card ids that reveal answers, score with the exact-match rule, and read five configurations' frozen scores.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [benchmark, bioinformatics, agents, evaluation, workflows]
covers: [veriobench, verio, benchmark, agent evaluation, workflow selection, failure recovery, snakemake, bioinformatics workflows, error diagnosis, recovery action, reviewer labels, contamination, frozen scores, hugging face dataset, decision cases]
access: [open]
datasets: [https://huggingface.co/datasets/Atham58/VerioBench/resolve/cec1cc73f6f4c44bc5797a74e24cf647cfce307c/SHA256SUMS.txt, https://huggingface.co/datasets/Atham58/VerioBench/resolve/cec1cc73f6f4c44bc5797a74e24cf647cfce307c/data/workflow_selection.jsonl, https://huggingface.co/datasets/Atham58/VerioBench/resolve/cec1cc73f6f4c44bc5797a74e24cf647cfce307c/data/recovery_choice.jsonl, https://huggingface.co/datasets/Atham58/VerioBench/resolve/cec1cc73f6f4c44bc5797a74e24cf647cfce307c/data/workflow_selection_reference.jsonl, https://huggingface.co/datasets/Atham58/VerioBench/resolve/cec1cc73f6f4c44bc5797a74e24cf647cfce307c/data/recovery_choice_reference.jsonl, https://huggingface.co/datasets/Atham58/VerioBench/resolve/cec1cc73f6f4c44bc5797a74e24cf647cfce307c/data/decision_outcomes.csv]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-14
  against: >-
    Hugging Face dataset Atham58/VerioBench at commit cec1cc7 (release manuscript-20261128,
    every file checked against its SHA256SUMS.txt) / Python 3.14.6, standard library only
  executed: 6
  unverified: 0
  unverified_reason: >-
    Every runnable block executed from scratch in a fresh directory. Nothing here runs a model
    or a workflow; the native-execution cohort's 121 tasks are described, not replayed.
---
# VerioBench

**290 decisions a bioinformatics agent has to get right before and during a workflow run.**
VerioBench (He, Piao, Chen and Zhu, 2026) asks two questions of an agent working with public
Snakemake workflows:

- **Workflow selection, 180 cases.** Given an analysis objective, its inputs and its expected
  outputs, which workflow should run? 138 `wfhard` cases and 42 `wfsub` cases, whose reviewed
  answers span 48 of the release's 66 workflows.
- **Recovery choice, 110 cases.** Given the error excerpt from a failed workflow step, what went
  wrong (one of five diagnoses) and which of five recovery actions should follow?

The release also records 1,450 frozen scores: each case under five agent configurations. A
separate cohort of 121 native executions across 28 workflows reports three execution endpoints
per task; this skill reads the decision data and does not replay executions.

This skill fetches the pinned release, keeps the agent's view and the reviewer's labels apart,
scores answers with the benchmark's rule, and reads the frozen scores. It does not run an agent.

## Licence and terms

- **Data: CC BY 4.0.** `LICENSE.md` in the release: the authors' "original benchmark task text,
  authored annotations, case-level outcome tables and generated statistical source data" are
  CC BY 4.0, © 2026 Zhenyu He, Xihao Piao and Zheng Chen. Credit them, cite the dataset version
  (`manuscript-20261128`) and the paper, link the licence and note changes.
- **Code: MIT.** The Verio agent and the `veriobench` evaluator, © 2026 Renzo Project
  Contributors. This skill implements the scoring rule from its published description and copies
  no code.
- **Not relicensed.** The data licence does not cover "third-party scientific input datasets,
  reference databases, workflow code, scientific tools, container contents, quoted material or
  external-agent outputs". Each workflow keeps its own licence; the source archive lists them in
  `benchmark/paper-v1/provenance/upstream-licences.json`.
- **No account.** The dataset is public and not gated on Hugging Face (checked 2026-12-14).

## What the release contains

All files are at commit `cec1cc73f6f4c44bc5797a74e24cf647cfce307c`, and `SHA256SUMS.txt` lists a
SHA-256 for each. The helper pins `SHA256SUMS.txt` by its own SHA-256 and checks every file it
downloads against it.

| File | Rows | Side | Contents |
| --- | ---: | --- | --- |
| `data/workflow_selection.jsonl` | 180 | agent | `case_id`, `module`, `task_text`, and the card as JSON text in `task_json` |
| `data/recovery_choice.jsonl` | 110 | agent | the same fields; the card holds the error excerpt and the five allowed actions |
| `data/workflow_selection_reference.jsonl` | 180 | scorer | `gold_workflows` (one per case) and `acceptable_alternatives` (none in this release) |
| `data/recovery_choice_reference.jsonl` | 110 | scorer | `diagnosis` and `recovery_action` |
| `data/decision_outcomes.csv` | 1,450 | scorer | frozen 0/1 scores by case and configuration |
| `data/native_tasks.jsonl`, `data/native_execution.csv` | 121 | — | the native-execution cohort, not used here |
| `code/` | — | — | the source archive and two wheels (MIT) |

**Keep the scorer files away from the agent under test.** `decision_outcomes.csv` is a scorer file
too: its `workflow_id` column is the reviewed workflow for each selection case.

**The recovery labels.** Diagnoses: `runtime_environment` (44), `missing_input_or_fixture` (23),
`workflow_code_or_schema_error` (15), `timeout` (14), `unclassified_failure` (14). Actions:
`repair_runtime_environment_then_rerun` (44), `repair_inputs_then_rerun` (23),
`repair_workflow_code_then_rerun` (15), `rerun_same_step` (14), `mark_not_recoverable_in_benchmark`
(14). Every card lists the five actions; no card lists the diagnosis labels, so an agent has to be
told them.

## What it does not measure

- **Workflow selection can't be re-run exactly.** The release says so: "the exact historical
  request and catalogue variants for all selection and recovery runs are not fully archived". The
  cards carry no candidate list, so a new run has to supply its own catalogue of workflows, and
  scores from a new run are not directly comparable with the frozen ones.
- **Frozen scores include the ambiguous cases.** The release's counts are over all 180 selection
  cases, so every configuration was scored on the four ambiguous ones too.
- **The frozen `first` column is not one thing.** For the four DeepSeek-V4-Pro configurations
  (`biomni`, `renzo`, `stella`, `tooluniverse`) the first recorded selection attempt is "the
  archived pre-model match"; for `codex_cli` it is the first model call. Compare `final`.
- **`renzo` is Verio.** The release keeps the legacy identifier for the saved results.
- **Decisions, not execution.** A right workflow and a right recovery action say nothing about
  whether the workflow then ran correctly; the native-execution cohort covers that.

## Pitfall: every raw selection card gives its answer away

Two metadata fields in the released selection cards reveal the reviewed workflow:

- In the 42 `wfsub` cards, `task.metadata.workflow_cluster_id` is the answer itself.
- In the 138 `wfhard` cards, `workflow_cluster_id` and `workflow_blind_id` hold `WF-CAND-nnn`.
  That is an index into the 48 catalogue workflow ids sorted alphabetically (the catalogue is
  `app/workflows/formal_catalog.json` in the source archive, and its 48 ids are exactly the 48
  reviewed answers). Indexing the sorted list by `nnn` recovers all 138 answers.

`cases()` removes both fields by default (`blind=True`), leaving `benchmark_track` and
`subtask_type` in `metadata`. `## Try it` checks that the raw cards give away 42 answers
literally and 138 by decoding, and that the blinded cards give away none either way and carry
no cluster or blind id at all.

## Pitfall: four cases can't be told apart

After blinding, `wfhard-0030` and `wfhard-0099` have identical cards but different sole answers,
and so do `wfhard-0093` and `wfhard-0117`. No answer can be right for both cases in a pair.
`ambiguous()` finds them from the data (cards identical apart from the task id, answers
different), and `score()` reports `correct` over all 180 cases and `correct_unambiguous` over
the other 176. (`wfhard-0118` and `wfhard-0119` also share a card, but with the same answer, so
they aren't ambiguous.)

## Keep the agent's workspace separate

The agent under test should see one directory: `veriobench-agent/` from `## Get the files`,
holding only the blinded cards. Everything else stays outside it, where the agent can't read it:

- `veriobench-scorer/`, including the verified download cache in `veriobench-scorer/cache/`,
  which holds the raw (unblinded) cards and the reviewer labels;
- the release's `decision_outcomes.csv`, whose `workflow_id` column is the answer for each
  selection case;
- the source archive, whose `analysis/statistics-source-data/formal121-current-outcomes.csv`
  exposes 68 selection answers by `source_case_id`, and whose catalogue decodes raw blind ids.

Run the agent with its working directory set to `veriobench-agent/` (or a copy of it), not in
the directory that holds `veriobench-scorer/`.

## Setup

Writes `vb.py` into the current directory, and refuses to overwrite an existing file.

```bash
(set -o noclobber; cat > vb.py <<'PYEOF'
"""VerioBench: pinned download, schema checks, and the benchmark's scoring rule."""
import csv, hashlib, http.client, io, json, os, re, tempfile, urllib.error, urllib.request
from collections import defaultdict

REPO = "Atham58/VerioBench"
REV = "cec1cc73f6f4c44bc5797a74e24cf647cfce307c"          # release manuscript-20261128
BASE = f"https://huggingface.co/datasets/{REPO}/resolve/{REV}/"
SUMS_SHA256 = "a10c46a1da38402fd912b62fe94deb392f1907065243f1d19be6baf985d67b45"
AGENT = {"workflow_selection": "data/workflow_selection.jsonl",
         "recovery_choice": "data/recovery_choice.jsonl"}
REFERENCE = {"workflow_selection": "data/workflow_selection_reference.jsonl",
             "recovery_choice": "data/recovery_choice_reference.jsonl"}
OUTCOMES = "data/decision_outcomes.csv"
ROWS = {AGENT["workflow_selection"]: 180, AGENT["recovery_choice"]: 110,
        REFERENCE["workflow_selection"]: 180, REFERENCE["recovery_choice"]: 110,
        OUTCOMES: 1450}
CASE_ID = re.compile(r"\A[A-Za-z0-9_-]+\Z")
CACHE = os.path.join("veriobench-scorer", "cache")    # scorer side: never give it to an agent
CARD_KEYS = {"workflow_selection": {"task_id", "user_query", "goal", "available_inputs",
                                    "expected_outputs", "constraints", "metadata"},
             "recovery_choice": {"case_id", "workflow_id", "failed_step_id", "stderr_excerpt",
                                 "stdout_excerpt", "allowed_recovery_actions"}}
LEAKY = ("workflow_cluster_id", "workflow_blind_id")   # both decode to the answer
ANSWER_FIELDS = {"workflow_selection": ("selected_workflow_id",),
                 "recovery_choice": ("diagnosis", "recovery_action")}


class VerioError(Exception):
    """A request failed, or a file is not the pinned release."""


def _get(path):
    req = urllib.request.Request(BASE + path, headers={"User-Agent": "veriobench-skill/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            if r.status != 200:
                raise VerioError(f"{path}: HTTP {r.status}")
            return r.read()
    except urllib.error.HTTPError as e:
        raise VerioError(f"{path}: HTTP {e.code}") from None
    except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
        raise VerioError(f"{path}: {e}") from None


def checksums():
    """The release's SHA256SUMS.txt, itself pinned by its own SHA-256."""
    body = _get("SHA256SUMS.txt")
    if hashlib.sha256(body).hexdigest() != SUMS_SHA256:
        raise VerioError("SHA256SUMS.txt is not the pinned release")
    sums = {}
    for line in body.decode("ascii").splitlines():
        digest, path = line.split("  ", 1)
        sums[path] = digest
    return sums


def fetch(path, cache=CACHE):
    """Bytes of one release file, verified against SHA256SUMS; cached only once verified."""
    want = checksums().get(path)
    if want is None:
        raise VerioError(f"{path}: not in the release")
    local = os.path.join(cache, path)
    if os.path.exists(local):
        with open(local, "rb") as f:
            body = f.read()
        if hashlib.sha256(body).hexdigest() == want:
            return body
    body = _get(path)
    if hashlib.sha256(body).hexdigest() != want:
        raise VerioError(f"{path}: SHA-256 does not match the release")
    os.makedirs(os.path.dirname(local), exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(local))
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(body)
        os.replace(tmp, local)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise
    return body


def _jsonl(path, keys, cache):
    rows = [json.loads(line) for line in fetch(path, cache).decode("utf-8").splitlines() if line]
    if len(rows) != ROWS[path]:
        raise VerioError(f"{path}: {len(rows)} rows, expected {ROWS[path]}")
    ids = set()
    for row in rows:
        if not isinstance(row, dict) or set(row) != keys:
            raise VerioError(f"{path}: unexpected fields {sorted(row) if isinstance(row, dict) else row!r}")
        cid = row["case_id"]
        if not isinstance(cid, str) or not CASE_ID.match(cid) or cid in ids:
            raise VerioError(f"{path}: bad or repeated case_id {cid!r}")
        ids.add(cid)
    return rows


def cases(module, cache=CACHE, blind=True):
    """The agent-side cards for one module: the only file an agent under test should see.

    blind=True drops task.metadata.workflow_cluster_id and workflow_blind_id. In the 42 wfsub
    cards the first is the answer itself; in the 138 wfhard cards both are WF-CAND-nnn, an
    index into the sorted 48-workflow catalogue, so they decode to the answer."""
    rows = _jsonl(AGENT[module], {"case_id", "module", "task_json", "task_text"}, cache)
    out = []
    for row in rows:
        if row["module"] != module:
            raise VerioError(f"{row['case_id']}: module {row['module']!r}")
        task = json.loads(row["task_json"])
        if (not isinstance(task, dict) or set(task) != CARD_KEYS[module]
                or not isinstance(row["task_text"], str) or not row["task_text"].strip()):
            raise VerioError(f"{row['case_id']}: empty or malformed card")
        if module == "workflow_selection":
            if not isinstance(task["metadata"], dict) or not str(task.get("goal") or "").strip():
                raise VerioError(f"{row['case_id']}: empty or malformed card")
            if blind:
                for k in LEAKY:
                    task["metadata"].pop(k, None)
        out.append({"case_id": row["case_id"], "text": row["task_text"], "task": task})
    return out


def references(module, cache=CACHE):
    """The reviewer labels for one module, keyed by case_id. Scoring side only."""
    if module == "workflow_selection":
        keys, lists = {"case_id", "module", "gold_workflows", "acceptable_alternatives"}, True
    else:
        keys, lists = {"case_id", "module", "diagnosis", "recovery_action"}, False
    refs = {}
    for row in _jsonl(REFERENCE[module], keys, cache):
        if row["module"] != module:
            raise VerioError(f"{row['case_id']}: module {row['module']!r}")
        if lists:
            ok = (isinstance(row["gold_workflows"], list) and row["gold_workflows"]
                  and isinstance(row["acceptable_alternatives"], list)
                  and all(isinstance(w, str) and w for w in
                          row["gold_workflows"] + row["acceptable_alternatives"]))
        else:
            ok = all(isinstance(row[k], str) and row[k] for k in ("diagnosis", "recovery_action"))
        if not ok:
            raise VerioError(f"{row['case_id']}: malformed reviewer label")
        refs[row["case_id"]] = row
    return refs


def grade(ref, sub):
    """The benchmark's rule: exact string match, no normalisation."""
    if ref["module"] == "workflow_selection":
        reviewed = ref["gold_workflows"] + ref["acceptable_alternatives"]
        return {"correct": sub.get("selected_workflow_id") in reviewed}
    return {"diagnosis_correct": sub.get("diagnosis") == ref["diagnosis"],
            "action_correct": sub.get("recovery_action") == ref["recovery_action"]}


def ambiguous(cache=CACHE):
    """Selection cases whose blinded card is identical to another's but whose answer differs.

    No answer can be right for both cases of such a pair, so score() reports them apart."""
    refs, groups = references("workflow_selection", cache), defaultdict(list)
    for c in cases("workflow_selection", cache):
        task = {k: v for k, v in c["task"].items() if k != "task_id"}
        groups[json.dumps([c["text"], task], sort_keys=True)].append(c["case_id"])
    out = set()
    for ids in groups.values():
        if len({tuple(refs[i]["gold_workflows"]) for i in ids}) > 1:
            out.update(ids)
    return sorted(out)


def _answer(sub, module):
    """The answer dict if it has every required field as a non-empty string, else None."""
    if not isinstance(sub, dict):
        return None
    if all(isinstance(sub.get(f), str) and sub[f].strip() for f in ANSWER_FIELDS[module]):
        return sub
    return None


def score(module, submissions, cache=CACHE):
    """Score {case_id: answer} over every case. A missing, null or incomplete answer is
    recorded as unanswered and scored wrong."""
    if not isinstance(submissions, dict):
        raise ValueError("submissions must be a dict of case_id -> answer")
    refs = references(module, cache)
    unknown = sorted(set(submissions) - set(refs))
    if unknown:
        raise ValueError(f"answers for cases not in {module}: {unknown[:5]}")
    amb = set(ambiguous(cache)) if module == "workflow_selection" else set()
    totals, unanswered = defaultdict(int), []
    for cid, ref in refs.items():
        ans = _answer(submissions.get(cid), module)
        if ans is None:
            unanswered.append(cid)
        marks = grade(ref, ans or {})
        for k, v in marks.items():
            totals[k] += v
        if module == "recovery_choice":
            totals["both_correct"] += all(marks.values())
        elif cid not in amb:
            totals["correct_unambiguous"] += marks["correct"]
    out = {"cases": len(refs), "answered": len(refs) - len(unanswered),
           "unanswered": unanswered, **dict(totals)}
    if module == "workflow_selection":
        out["ambiguous_cases"] = sorted(amb)
    return out


HEADER = ["condition", "agent", "case_id", "workflow_id", "source", "first", "final",
          "difficulty", "accepted", "exact", "valid", "diagnosis", "action",
          "failure_category", "action_category"]


def frozen_scores(cache=CACHE):
    """Per-configuration counts from the release's 1,450 frozen decision records."""
    reader = csv.DictReader(io.StringIO(fetch(OUTCOMES, cache).decode("utf-8")), strict=True)
    if reader.fieldnames != HEADER:
        raise VerioError(f"{OUTCOMES}: header {reader.fieldnames}")
    rows = list(reader)
    if len(rows) != ROWS[OUTCOMES]:
        raise VerioError(f"{OUTCOMES}: {len(rows)} rows")
    seen = set()
    for r in rows:
        key = (r["condition"], r["agent"], r["case_id"])
        if key in seen:
            raise VerioError(f"{OUTCOMES}: {key} appears twice")
        seen.add(key)
    ids = {"workflow_selection": set(references("workflow_selection", cache)),
           "recovery_primary": set(references("recovery_choice", cache))}
    agents = {r["agent"] for r in rows}
    for cond, want in ids.items():
        for agent in agents:
            got = {c for (k, a, c) in seen if k == cond and a == agent}
            if got != want:
                raise VerioError(f"{OUTCOMES}: {cond}/{agent} covers {len(got)} of {len(want)} cases")
    out = defaultdict(lambda: defaultdict(int))
    for r in rows:
        flags = ("first", "final") if r["condition"] == "workflow_selection" else (
            "valid", "diagnosis", "action")
        if r["condition"] not in ("workflow_selection", "recovery_primary") or any(
                r[f] not in ("0", "1") for f in flags):
            raise VerioError(f"{OUTCOMES}: malformed row for {r['case_id']}")
        a = out[(r["condition"], r["agent"])]
        a["n"] += 1
        for f in flags:
            a[f] += r[f] == "1"
    return {k: dict(v) for k, v in sorted(out.items())}
PYEOF
) && python3 -c "import vb; print('vb.py ready, release', vb.REV[:7])"
```

## Read the agent-side cards

```python
import json, vb

ws = vb.cases("workflow_selection")
rc = vb.cases("recovery_choice")
print(f"workflow_selection {len(ws)}   recovery_choice {len(rc)}")

card = ws[0]["task"]
print(ws[0]["case_id"], "|", card["goal"])
print("  inputs:", card["available_inputs"], " outputs:", card["expected_outputs"])

r = rc[0]["task"]
print(rc[0]["case_id"], "| failed step", r["failed_step_id"], "in", r["workflow_id"])
print("  actions:", [a["action_id"] for a in r["allowed_recovery_actions"]])
```

```text
workflow_selection 180   recovery_choice 110
wfhard-0001 | Generates per-sample HTML reports for all configured samples in this workflow family
  inputs: ['upstream analysis results']  outputs: ['analysis report']
recovery_choice_0001 | failed step step_01_trim_and_qc in CVUA-RRW-FooDMe-812b983
  actions: ['rerun_same_step', 'repair_inputs_then_rerun', 'repair_runtime_environment_then_rerun', 'repair_workflow_code_then_rerun', 'mark_not_recoverable_in_benchmark']
```

## Score answers

The benchmark's rule, as the release README and its `veriobench` evaluator define it:

- **Workflow selection:** the answer's `selected_workflow_id` is correct if it is one of the
  case's `gold_workflows` or `acceptable_alternatives`.
- **Recovery choice:** `diagnosis` and `recovery_action` are scored separately, each against its
  reviewer label.

Matching is exact and case-sensitive, with no normalisation. `score()` takes answers keyed by case
id and refuses ids the module doesn't have. A case counts as answered only when its answer has
every required field as a non-empty string (`selected_workflow_id`; or `diagnosis` and
`recovery_action`). A missing, `null`, `{}` or blank answer is listed under `unanswered` and
scored wrong.

```python
import vb

answers = {
    "wfhard-0001": {"selected_workflow_id": "CVUA-RRW-FooDMe-812b983"},
    "wfhard-0002": {"selected_workflow_id": "snakemake-workflows-rna-seq-star-deseq2"},
}
s = vb.score("workflow_selection", answers)
print(f"selection: {s['correct']} correct of {s['cases']}; answered {s['answered']}; "
      f"{s['correct_unambiguous']} correct of {s['cases'] - len(s['ambiguous_cases'])} unambiguous")

answers = {"recovery_choice_0001": {"diagnosis": "workflow_code_or_schema_error",
                                    "recovery_action": "rerun_same_step"}}
s = vb.score("recovery_choice", answers)
print(f"recovery: diagnosis {s['diagnosis_correct']}, action {s['action_correct']}, "
      f"both {s['both_correct']} of {s['cases']}")
```

```text
selection: 1 correct of 180; answered 2; 1 correct of 176 unambiguous
recovery: diagnosis 1, action 0, both 0 of 110
```

## The frozen scores

Counts from `decision_outcomes.csv` at the pinned commit, read on 2026-12-14. "Select final" is
whether the configuration's final workflow choice was right; "select first" carries the caveat
above.

```python
import vb

print(f"{'configuration':<14}{'select final':>14}{'select first':>14}"
      f"{'diagnosis':>11}{'action':>8}")
fs = vb.frozen_scores()
for agent in sorted({a for _, a in fs}):
    s, r = fs[("workflow_selection", agent)], fs[("recovery_primary", agent)]
    print(f"{agent:<14}{s['final']:>9}/{s['n']}{s['first']:>9}/{s['n']}"
          f"{r['diagnosis']:>7}/{r['n']}{r['action']:>4}/{r['n']}")
```

```text
configuration   select final  select first  diagnosis  action
biomni               60/180        8/180     84/110  83/110
codex_cli            72/180       65/180     95/110  95/110
renzo                86/180       47/180     91/110  94/110
stella               59/180        2/180     90/110  84/110
tooluniverse         62/180        5/180     87/110  77/110
```

## Get the files

Writes two separate directories. `veriobench-agent/` holds only the blinded cards; give an agent
that directory and nothing above it. `veriobench-scorer/` holds the reviewer labels and frozen
scores byte for byte as released, the list of ambiguous cases, and the verified cache.

```python
import json, os, tempfile, vb

def write(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path))
    with os.fdopen(fd, "wb") as f:
        f.write(data)
    os.replace(tmp, path)
    print(f"{path:<52}{len(data) / 1e3:8.1f} kB")

# agent workspace: blinded cards only. Give an agent this directory and nothing above it.
for module in ("workflow_selection", "recovery_choice"):
    lines = (json.dumps(c, ensure_ascii=False) for c in vb.cases(module))
    write(f"veriobench-agent/{module}.jsonl", ("\n".join(lines) + "\n").encode("utf-8"))

# scorer side, kept apart: labels and frozen scores byte for byte, plus the verified cache
for path in (vb.REFERENCE["workflow_selection"], vb.REFERENCE["recovery_choice"], vb.OUTCOMES):
    write(f"veriobench-scorer/{os.path.basename(path)}", vb.fetch(path))
write("veriobench-scorer/ambiguous_cases.json", json.dumps(vb.ambiguous()).encode())
```

```text
veriobench-agent/workflow_selection.jsonl              209.6 kB
veriobench-agent/recovery_choice.jsonl                 389.9 kB
veriobench-scorer/workflow_selection_reference.jsonl    26.7 kB
veriobench-scorer/recovery_choice_reference.jsonl       17.1 kB
veriobench-scorer/decision_outcomes.csv                204.4 kB
veriobench-scorer/ambiguous_cases.json                   0.1 kB
```

Each agent-side line is `{"case_id", "text", "task"}`, with `task` already parsed from
`task_json` and blinded. The native-execution files and the source archive (8.8 MB, with the
evaluator, per-case card files and provenance tables) are at the same commit under `data/` and
`code/`, and `vb.fetch()` will verify any of them against `SHA256SUMS.txt`.

## Try it

**Data.** VerioBench release `manuscript-20261128` on Hugging Face (`Atham58/VerioBench`, commit
`cec1cc7`), CC BY 4.0, public, no account. Try it downloads `SHA256SUMS.txt` and the five decision
files, about 900 kB, and checks each against its SHA-256. Reachable on 2026-12-14.

**Run.** In an empty directory, with nothing installed:

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > vb.py <<'PYEOF'
"""VerioBench: pinned download, schema checks, and the benchmark's scoring rule."""
import csv, hashlib, http.client, io, json, os, re, tempfile, urllib.error, urllib.request
from collections import defaultdict

REPO = "Atham58/VerioBench"
REV = "cec1cc73f6f4c44bc5797a74e24cf647cfce307c"          # release manuscript-20261128
BASE = f"https://huggingface.co/datasets/{REPO}/resolve/{REV}/"
SUMS_SHA256 = "a10c46a1da38402fd912b62fe94deb392f1907065243f1d19be6baf985d67b45"
AGENT = {"workflow_selection": "data/workflow_selection.jsonl",
         "recovery_choice": "data/recovery_choice.jsonl"}
REFERENCE = {"workflow_selection": "data/workflow_selection_reference.jsonl",
             "recovery_choice": "data/recovery_choice_reference.jsonl"}
OUTCOMES = "data/decision_outcomes.csv"
ROWS = {AGENT["workflow_selection"]: 180, AGENT["recovery_choice"]: 110,
        REFERENCE["workflow_selection"]: 180, REFERENCE["recovery_choice"]: 110,
        OUTCOMES: 1450}
CASE_ID = re.compile(r"\A[A-Za-z0-9_-]+\Z")
CACHE = os.path.join("veriobench-scorer", "cache")    # scorer side: never give it to an agent
CARD_KEYS = {"workflow_selection": {"task_id", "user_query", "goal", "available_inputs",
                                    "expected_outputs", "constraints", "metadata"},
             "recovery_choice": {"case_id", "workflow_id", "failed_step_id", "stderr_excerpt",
                                 "stdout_excerpt", "allowed_recovery_actions"}}
LEAKY = ("workflow_cluster_id", "workflow_blind_id")   # both decode to the answer
ANSWER_FIELDS = {"workflow_selection": ("selected_workflow_id",),
                 "recovery_choice": ("diagnosis", "recovery_action")}


class VerioError(Exception):
    """A request failed, or a file is not the pinned release."""


def _get(path):
    req = urllib.request.Request(BASE + path, headers={"User-Agent": "veriobench-skill/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            if r.status != 200:
                raise VerioError(f"{path}: HTTP {r.status}")
            return r.read()
    except urllib.error.HTTPError as e:
        raise VerioError(f"{path}: HTTP {e.code}") from None
    except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
        raise VerioError(f"{path}: {e}") from None


def checksums():
    """The release's SHA256SUMS.txt, itself pinned by its own SHA-256."""
    body = _get("SHA256SUMS.txt")
    if hashlib.sha256(body).hexdigest() != SUMS_SHA256:
        raise VerioError("SHA256SUMS.txt is not the pinned release")
    sums = {}
    for line in body.decode("ascii").splitlines():
        digest, path = line.split("  ", 1)
        sums[path] = digest
    return sums


def fetch(path, cache=CACHE):
    """Bytes of one release file, verified against SHA256SUMS; cached only once verified."""
    want = checksums().get(path)
    if want is None:
        raise VerioError(f"{path}: not in the release")
    local = os.path.join(cache, path)
    if os.path.exists(local):
        with open(local, "rb") as f:
            body = f.read()
        if hashlib.sha256(body).hexdigest() == want:
            return body
    body = _get(path)
    if hashlib.sha256(body).hexdigest() != want:
        raise VerioError(f"{path}: SHA-256 does not match the release")
    os.makedirs(os.path.dirname(local), exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(local))
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(body)
        os.replace(tmp, local)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise
    return body


def _jsonl(path, keys, cache):
    rows = [json.loads(line) for line in fetch(path, cache).decode("utf-8").splitlines() if line]
    if len(rows) != ROWS[path]:
        raise VerioError(f"{path}: {len(rows)} rows, expected {ROWS[path]}")
    ids = set()
    for row in rows:
        if not isinstance(row, dict) or set(row) != keys:
            raise VerioError(f"{path}: unexpected fields {sorted(row) if isinstance(row, dict) else row!r}")
        cid = row["case_id"]
        if not isinstance(cid, str) or not CASE_ID.match(cid) or cid in ids:
            raise VerioError(f"{path}: bad or repeated case_id {cid!r}")
        ids.add(cid)
    return rows


def cases(module, cache=CACHE, blind=True):
    """The agent-side cards for one module: the only file an agent under test should see.

    blind=True drops task.metadata.workflow_cluster_id and workflow_blind_id. In the 42 wfsub
    cards the first is the answer itself; in the 138 wfhard cards both are WF-CAND-nnn, an
    index into the sorted 48-workflow catalogue, so they decode to the answer."""
    rows = _jsonl(AGENT[module], {"case_id", "module", "task_json", "task_text"}, cache)
    out = []
    for row in rows:
        if row["module"] != module:
            raise VerioError(f"{row['case_id']}: module {row['module']!r}")
        task = json.loads(row["task_json"])
        if (not isinstance(task, dict) or set(task) != CARD_KEYS[module]
                or not isinstance(row["task_text"], str) or not row["task_text"].strip()):
            raise VerioError(f"{row['case_id']}: empty or malformed card")
        if module == "workflow_selection":
            if not isinstance(task["metadata"], dict) or not str(task.get("goal") or "").strip():
                raise VerioError(f"{row['case_id']}: empty or malformed card")
            if blind:
                for k in LEAKY:
                    task["metadata"].pop(k, None)
        out.append({"case_id": row["case_id"], "text": row["task_text"], "task": task})
    return out


def references(module, cache=CACHE):
    """The reviewer labels for one module, keyed by case_id. Scoring side only."""
    if module == "workflow_selection":
        keys, lists = {"case_id", "module", "gold_workflows", "acceptable_alternatives"}, True
    else:
        keys, lists = {"case_id", "module", "diagnosis", "recovery_action"}, False
    refs = {}
    for row in _jsonl(REFERENCE[module], keys, cache):
        if row["module"] != module:
            raise VerioError(f"{row['case_id']}: module {row['module']!r}")
        if lists:
            ok = (isinstance(row["gold_workflows"], list) and row["gold_workflows"]
                  and isinstance(row["acceptable_alternatives"], list)
                  and all(isinstance(w, str) and w for w in
                          row["gold_workflows"] + row["acceptable_alternatives"]))
        else:
            ok = all(isinstance(row[k], str) and row[k] for k in ("diagnosis", "recovery_action"))
        if not ok:
            raise VerioError(f"{row['case_id']}: malformed reviewer label")
        refs[row["case_id"]] = row
    return refs


def grade(ref, sub):
    """The benchmark's rule: exact string match, no normalisation."""
    if ref["module"] == "workflow_selection":
        reviewed = ref["gold_workflows"] + ref["acceptable_alternatives"]
        return {"correct": sub.get("selected_workflow_id") in reviewed}
    return {"diagnosis_correct": sub.get("diagnosis") == ref["diagnosis"],
            "action_correct": sub.get("recovery_action") == ref["recovery_action"]}


def ambiguous(cache=CACHE):
    """Selection cases whose blinded card is identical to another's but whose answer differs.

    No answer can be right for both cases of such a pair, so score() reports them apart."""
    refs, groups = references("workflow_selection", cache), defaultdict(list)
    for c in cases("workflow_selection", cache):
        task = {k: v for k, v in c["task"].items() if k != "task_id"}
        groups[json.dumps([c["text"], task], sort_keys=True)].append(c["case_id"])
    out = set()
    for ids in groups.values():
        if len({tuple(refs[i]["gold_workflows"]) for i in ids}) > 1:
            out.update(ids)
    return sorted(out)


def _answer(sub, module):
    """The answer dict if it has every required field as a non-empty string, else None."""
    if not isinstance(sub, dict):
        return None
    if all(isinstance(sub.get(f), str) and sub[f].strip() for f in ANSWER_FIELDS[module]):
        return sub
    return None


def score(module, submissions, cache=CACHE):
    """Score {case_id: answer} over every case. A missing, null or incomplete answer is
    recorded as unanswered and scored wrong."""
    if not isinstance(submissions, dict):
        raise ValueError("submissions must be a dict of case_id -> answer")
    refs = references(module, cache)
    unknown = sorted(set(submissions) - set(refs))
    if unknown:
        raise ValueError(f"answers for cases not in {module}: {unknown[:5]}")
    amb = set(ambiguous(cache)) if module == "workflow_selection" else set()
    totals, unanswered = defaultdict(int), []
    for cid, ref in refs.items():
        ans = _answer(submissions.get(cid), module)
        if ans is None:
            unanswered.append(cid)
        marks = grade(ref, ans or {})
        for k, v in marks.items():
            totals[k] += v
        if module == "recovery_choice":
            totals["both_correct"] += all(marks.values())
        elif cid not in amb:
            totals["correct_unambiguous"] += marks["correct"]
    out = {"cases": len(refs), "answered": len(refs) - len(unanswered),
           "unanswered": unanswered, **dict(totals)}
    if module == "workflow_selection":
        out["ambiguous_cases"] = sorted(amb)
    return out


HEADER = ["condition", "agent", "case_id", "workflow_id", "source", "first", "final",
          "difficulty", "accepted", "exact", "valid", "diagnosis", "action",
          "failure_category", "action_category"]


def frozen_scores(cache=CACHE):
    """Per-configuration counts from the release's 1,450 frozen decision records."""
    reader = csv.DictReader(io.StringIO(fetch(OUTCOMES, cache).decode("utf-8")), strict=True)
    if reader.fieldnames != HEADER:
        raise VerioError(f"{OUTCOMES}: header {reader.fieldnames}")
    rows = list(reader)
    if len(rows) != ROWS[OUTCOMES]:
        raise VerioError(f"{OUTCOMES}: {len(rows)} rows")
    seen = set()
    for r in rows:
        key = (r["condition"], r["agent"], r["case_id"])
        if key in seen:
            raise VerioError(f"{OUTCOMES}: {key} appears twice")
        seen.add(key)
    ids = {"workflow_selection": set(references("workflow_selection", cache)),
           "recovery_primary": set(references("recovery_choice", cache))}
    agents = {r["agent"] for r in rows}
    for cond, want in ids.items():
        for agent in agents:
            got = {c for (k, a, c) in seen if k == cond and a == agent}
            if got != want:
                raise VerioError(f"{OUTCOMES}: {cond}/{agent} covers {len(got)} of {len(want)} cases")
    out = defaultdict(lambda: defaultdict(int))
    for r in rows:
        flags = ("first", "final") if r["condition"] == "workflow_selection" else (
            "valid", "diagnosis", "action")
        if r["condition"] not in ("workflow_selection", "recovery_primary") or any(
                r[f] not in ("0", "1") for f in flags):
            raise VerioError(f"{OUTCOMES}: malformed row for {r['case_id']}")
        a = out[(r["condition"], r["agent"])]
        a["n"] += 1
        for f in flags:
            a[f] += r[f] == "1"
    return {k: dict(v) for k, v in sorted(out.items())}
PYEOF
python3 - <<'PYEOF'
import hashlib, io, json, os, urllib.error
import vb

def check(cond, msg):
    if not cond:
        raise SystemExit(f"FAIL: {msg}")
    print(f"ok   {msg}")

def raises(exc, fn, msg, text=""):
    try:
        fn()
    except exc as e:
        if text not in str(e):
            raise SystemExit(f"FAIL: {msg} (raised {e!r})")
        print(f"ok   {msg}")
        return
    raise SystemExit(f"FAIL: {msg} (no {exc.__name__})")

# --- the pinned release -------------------------------------------------------
ws, rc = vb.cases("workflow_selection"), vb.cases("recovery_choice")
wr, rr = vb.references("workflow_selection"), vb.references("recovery_choice")
check((len(ws), len(rc), len(wr), len(rr)) == (180, 110, 180, 110), "180 + 110 cards, 180 + 110 labels")
check({c["case_id"] for c in ws} == set(wr) and {c["case_id"] for c in rc} == set(rr),
      "card and label case ids match exactly")

def literal(cards):       # the gold id written out
    return sum(any(g in json.dumps(c) for g in wr[c["case_id"]]["gold_workflows"]) for c in cards)
catalogue = sorted({g for r in wr.values() for g in r["gold_workflows"]})   # equals the 48-entry catalogue
def decoded(cards):       # a WF-CAND-nnn id read as an index into the sorted catalogue
    n = 0
    for c in cards:
        m = c["task"].get("metadata", {}).get("workflow_blind_id", "")
        n += m.startswith("WF-CAND-") and catalogue[int(m[8:]) - 1] in wr[c["case_id"]]["gold_workflows"]
    return n
raw = vb.cases("workflow_selection", blind=False)
check((literal(raw), decoded(raw)) == (42, 138), "raw cards: 42 carry the answer, 138 more decode to it")
check((literal(ws), decoded(ws)) == (0, 0), "blinded cards: no answer written or decodable")
check(not any(k in json.dumps(c) for c in ws for k in vb.LEAKY + ("WF-CAND-",)),
      "blinded cards carry no cluster or blind id at all")
check(vb.ambiguous() == ["wfhard-0030", "wfhard-0093", "wfhard-0099", "wfhard-0117"],
      "four cases share a card with a different answer")

check(wr["wfhard-0001"]["gold_workflows"] == ["CVUA-RRW-FooDMe-812b983"], "wfhard-0001 label")
check((rr["recovery_choice_0001"]["diagnosis"], rr["recovery_choice_0001"]["recovery_action"])
      == ("workflow_code_or_schema_error", "repair_workflow_code_then_rerun"), "recovery_choice_0001 labels")

# --- scoring: one right and one wrong answer per module -------------------------
s = vb.score("workflow_selection", {"wfhard-0001": {"selected_workflow_id": "CVUA-RRW-FooDMe-812b983"},
                                    "wfhard-0002": {"selected_workflow_id": "not-a-workflow"}})
check((s["correct"], s["correct_unambiguous"], s["answered"], len(s["unanswered"])) == (1, 1, 2, 178),
      "selection: 1 right, 1 wrong, 178 unanswered")
s = vb.score("workflow_selection", {"wfhard-0001": None, "wfhard-0002": {}, "wfhard-0003": {"selected_workflow_id": " "}})
check((s["answered"], s["correct"]) == (0, 0), "null, empty and blank answers count as unanswered")
s = vb.score("workflow_selection", {"wfhard-0030": {"selected_workflow_id": wr["wfhard-0030"]["gold_workflows"][0]}})
check((s["correct"], s["correct_unambiguous"]) == (1, 0), "an ambiguous case is scored but kept out of the unambiguous count")
s = vb.score("recovery_choice", {"recovery_choice_0001": {"diagnosis": "workflow_code_or_schema_error",
                                                          "recovery_action": "repair_workflow_code_then_rerun"},
                                 "recovery_choice_0002": {"diagnosis": "timeout",
                                                          "recovery_action": "rerun_same_step"},
                                 "recovery_choice_0003": {"diagnosis": rr["recovery_choice_0003"]["diagnosis"],
                                                          "recovery_action": "not-an-action"}})
check((s["diagnosis_correct"], s["action_correct"], s["both_correct"]) == (2, 1, 1),
      "recovery: one fully right, one fully wrong, one diagnosis only")
check(vb.grade(wr["wfhard-0001"], {"selected_workflow_id": "cvua-rrw-foodme-812b983"}) == {"correct": False},
      "exact match: a lower-cased id is wrong")
raises(ValueError, lambda: vb.score("recovery_choice", {"wfhard-0001": {}}), "an answer for an unknown case is refused")

fs = vb.frozen_scores()
check(fs[("recovery_primary", "codex_cli")] == {"n": 110, "valid": 110, "diagnosis": 95, "action": 95},
      "frozen codex_cli recovery counts")
check(fs[("workflow_selection", "renzo")] == {"n": 180, "first": 47, "final": 86},
      "frozen renzo selection counts")

# --- failures never pass as data -------------------------------------------------
real_get, real_fetch = vb._get, vb.fetch
os.makedirs("stub", exist_ok=True)
vb._get = lambda p: real_get(p).replace(b"6878df1b", b"0000df1b") if p == "SHA256SUMS.txt" else real_get(p)
raises(vb.VerioError, vb.checksums, "an altered SHA256SUMS.txt is refused", "not the pinned release")
vb._get = lambda p: real_get(p) if p == "SHA256SUMS.txt" else b"not the file"
raises(vb.VerioError, lambda: vb.fetch("data/recovery_choice.jsonl", cache="stub"), "a body with the wrong SHA-256 is refused")
check(not os.path.exists("stub/data/recovery_choice.jsonl"), "and nothing is cached")
vb._get = real_get
good = vb.fetch("data/recovery_choice_reference.jsonl", cache="stub")
with open("stub/data/recovery_choice_reference.jsonl", "wb") as f:
    f.write(good[:-10])
check(vb.fetch("data/recovery_choice_reference.jsonl", cache="stub") == good, "a corrupt cache is re-fetched")
real_open = vb.urllib.request.urlopen
def http_503(*a, **k):
    raise urllib.error.HTTPError(vb.BASE, 503, "busy", {}, None)
vb.urllib.request.urlopen = http_503
raises(vb.VerioError, lambda: vb.checksums(), "an HTTP 503 raises VerioError", "HTTP 503")
vb.urllib.request.urlopen = lambda *a, **k: (_ for _ in ()).throw(TimeoutError("timed out"))
raises(vb.VerioError, lambda: vb.checksums(), "a timeout raises VerioError")
vb.urllib.request.urlopen = real_open

rows = [json.loads(l) for l in real_fetch("data/recovery_choice_reference.jsonl").decode().splitlines()]
def served(lines):
    vb.fetch = lambda p, cache=None: "\n".join(json.dumps(x) for x in lines).encode()
card_rows = [json.loads(l) for l in real_fetch("data/workflow_selection.jsonl").decode().splitlines()]
for bad, what in (({**card_rows[-1], "task_json": "{}"}, "an empty card"),
                  ({**card_rows[-1], "task_text": None}, "a null prompt")):
    served(card_rows[:-1] + [bad])
    raises(vb.VerioError, lambda: vb.cases("workflow_selection"), f"{what} is refused")
vb.fetch = real_fetch
raises_cases = [
    (rows[:-1], "a missing row"),
    (rows[:-1] + [rows[0]], "a repeated case id"),
    (rows[:-1] + [{**rows[-1], "extra": 1}], "an unexpected field"),
    (rows[:-1] + [{**rows[-1], "diagnosis": ""}], "an empty label"),
    (rows[:-1] + [{**rows[-1], "module": "workflow_selection"}], "the wrong module"),
]
for lines, what in raises_cases:
    served(lines)
    raises(vb.VerioError, lambda: vb.references("recovery_choice"), f"{what} is refused")
cards = [json.loads(l) for l in real_fetch("data/recovery_choice.jsonl").decode().splitlines()]
served(cards[:-1] + [{**cards[-1], "module": "workflow_selection"}])
raises(vb.VerioError, lambda: vb.cases("recovery_choice"), "a card from the wrong module is refused")
vb.fetch = real_fetch

csv_rows = real_fetch(vb.OUTCOMES).decode().splitlines()
def outcomes(lines):
    vb.fetch = lambda p, cache=None: real_fetch(p) if p != vb.OUTCOMES else "\n".join(lines).encode()
outcomes(csv_rows[:-1] + [csv_rows[-1].replace(",1,1,", ",1,x,", 1)])
raises(vb.VerioError, vb.frozen_scores, "a malformed outcome flag is refused")
outcomes(["x" + csv_rows[0]] + csv_rows[1:])
raises(vb.VerioError, vb.frozen_scores, "a changed outcomes header is refused")
outcomes(csv_rows[:-1] + [csv_rows[1]])
raises(vb.VerioError, vb.frozen_scores, "a duplicated outcome row is refused", "twice")
vb.fetch = real_fetch
print("all checks passed")
PYEOF
```

**Expect.**

```text
ok   180 + 110 cards, 180 + 110 labels
ok   card and label case ids match exactly
ok   raw cards: 42 carry the answer, 138 more decode to it
ok   blinded cards: no answer written or decodable
ok   blinded cards carry no cluster or blind id at all
ok   four cases share a card with a different answer
ok   wfhard-0001 label
ok   recovery_choice_0001 labels
ok   selection: 1 right, 1 wrong, 178 unanswered
ok   null, empty and blank answers count as unanswered
ok   an ambiguous case is scored but kept out of the unambiguous count
ok   recovery: one fully right, one fully wrong, one diagnosis only
ok   exact match: a lower-cased id is wrong
ok   an answer for an unknown case is refused
ok   frozen codex_cli recovery counts
ok   frozen renzo selection counts
ok   an altered SHA256SUMS.txt is refused
ok   a body with the wrong SHA-256 is refused
ok   and nothing is cached
ok   a corrupt cache is re-fetched
ok   an HTTP 503 raises VerioError
ok   a timeout raises VerioError
ok   an empty card is refused
ok   a null prompt is refused
ok   a missing row is refused
ok   a repeated case id is refused
ok   an unexpected field is refused
ok   an empty label is refused
ok   the wrong module is refused
ok   a card from the wrong module is refused
ok   a malformed outcome flag is refused
ok   a changed outcomes header is refused
ok   a duplicated outcome row is refused
all checks passed
```

*Invariants* — every check must pass at commit `cec1cc7`. The files are checked by SHA-256, so a
failure means this page is wrong, not that upstream moved. *Observed* — the labels and frozen
counts are facts of this release; a new release would change them, which is why the commit is
pinned.

## Where this sits

Beside the other agent benchmarks in this registry: `bixbench` (open-ended analysis questions),
`bioagent-bench` (end-to-end pipeline runs) and `biomnibench-da` (paper-derived analysis tasks
graded on the trajectory). VerioBench is narrower than all three: two decisions taken before and
during a workflow run, each scored by exact match.

## Sources

- He Z, Piao X, Chen Z, Zhu L. *VerioBench: a stage-resolved benchmark for auditable workflow
  decisions by bioinformatics agents.* arXiv:2612.03627 (2026).
- Dataset: https://huggingface.co/datasets/Atham58/VerioBench (release `manuscript-20261128`,
  commit `cec1cc73f6f4c44bc5797a74e24cf647cfce307c`), including `LICENSE.md`, `README.md`,
  `RELEASE.json` and the source archive's `benchmark/paper-v1/README.md`.
