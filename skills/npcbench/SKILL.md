---
name: npcbench
description: Score a model on NPCBench, a nasopharyngeal carcinoma care-pathway benchmark of 600 Chinese-language choice questions across guideline recall, guideline application and case planning. Pull the question files at a pinned commit, write a predictions file, and run the project's own scorer, which reports a different primary metric per level and tells a misread answer apart from a wrong one.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [benchmark, oncology, evaluation, clinical-reasoning]
covers: [nasopharyngeal carcinoma, NPC, head and neck cancer, oncology, radiotherapy, chemoradiotherapy, induction chemotherapy, TNM staging, AJCC, UICC, MRI, pathology, Epstein-Barr virus, clinical guidelines, NCCN, CSCO, benchmark, agent evaluation, clinical reasoning, care pathway, treatment planning, multiple choice, Chinese, recurrence, metastasis, toxicity, medical licensing]
papers: [doi:10.48550/arXiv.2611.08369]
access: [open]
platform: huggingface
datasets: ["https://huggingface.co/datasets/pengkaiScience/NPCBench/resolve/7a1b5315f0e0528bdf7b17c177a03c603b5437a7/L1/questions.jsonl", "https://huggingface.co/datasets/pengkaiScience/NPCBench/resolve/7a1b5315f0e0528bdf7b17c177a03c603b5437a7/L2/questions.jsonl", "https://huggingface.co/datasets/pengkaiScience/NPCBench/resolve/7a1b5315f0e0528bdf7b17c177a03c603b5437a7/L4/questions.jsonl"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-25
  executed: 9
  unverified: 0
  against: npcbench-eval 1.2.0 at code commit 66159708 / dataset commit 7a1b5315 / Python 3.13.18 / standard library only
  unverified_reason: Every runnable block ran — the three question files, the pinned install, the scorer through both the CLI and the Python API, the answer-extraction cases and the error paths.
  uncounted_reason: None left out — the nine runnable blocks here are all of them, and the record samples are shown in json fences that run nothing.
---
# NPCBench

**A nasopharyngeal carcinoma care-pathway benchmark, and the scorer that grades it.** NPCBench
asks whether a model can move through NPC care the way a clinician is trained to — recall a
guideline, apply it to a presentation, then plan a specific patient's treatment — rather than
answer isolated facts. This skill covers the three **text choice levels** end to end: pull the
questions, format predictions, and score them with the project's own evaluator.

The thing most worth knowing before you start: **each level has a different primary metric, and
it is not raw accuracy.** L4 is averaged over patients, not over questions, so missing one
complicated patient entirely costs you less than the question count suggests. The scorer reports
both figures and names which one is primary. Reporting the wrong one is the common error.

The scorer is also unusually strict about **reading** an answer. It does no fuzzy matching and
never guesses: a response that reasons about options without committing to one is recorded as
*unparsed*, not as wrong. That distinction is the point — a model that scores badly because its
output could not be read is a different finding from one that scores badly because it is wrong.

## What you need before you start

- **Python 3.10 or later.** The scorer has **no runtime dependencies** beyond the standard library.
- **The scorer installs from its Git repository, not from a package index.** There is no
  `npcbench-eval` on PyPI; `pip install npcbench-eval` will not find it.
- **No account, no API key, no approval.** The dataset is public and ungated and the repository
  is public.
- **Licences.** The evaluation code is MIT. The benchmark's original questions, annotations and
  authorised de-identified assets are **CC BY 4.0** — cite NPCBench, keep the attribution and
  mark modifications. The clinical guidelines that informed the questions (CSCO, NCCN, AJCC/UICC)
  keep their own terms and are **not** redistributed by the dataset; only the questions are.
- **The questions are written in Chinese.** Option labels are Latin letters, so the scoring path
  is language-neutral, but reading a question is not.
- **A model is not included.** You bring the predictions; this skill retrieves the questions and
  grades the answers.

### What is in scope here

| Level | What it asks | Items | Covered |
| :--- | :--- | ---: | :--- |
| L1 | Guideline recall | 250 | yes |
| L2 | Guideline application, by capability group | 185 | yes |
| L4 | Case planning, by patient | 165 | yes |
| L3 | Pathology and MRI | — | no, needs the imaging archives |
| L5 | Revising care as evidence arrives | — | no |
| L6 | Linked CarePath episodes | — | no |
| O1 | Open consultation, rubric-scored | — | no, needs a judge model |

L3, L5, L6 and O1 are part of the benchmark and the same scorer handles them. They are outside
this skill because L3 needs multi-gigabyte de-identified MRI and pathology archives and O1 needs
a separate judge model — different requirements, and they deserve their own treatment rather than
a paragraph here.

## Get the files

The three question files, pinned to the dataset commit they were checked at. Pinning matters:
the benchmark is a measuring instrument, and a score is only comparable against a stated version.

```bash
set -euo pipefail
DATA_COMMIT=7a1b5315f0e0528bdf7b17c177a03c603b5437a7
BASE="https://huggingface.co/datasets/pengkaiScience/NPCBench/resolve/$DATA_COMMIT"
mkdir -p data
for L in L1 L2 L4; do
  mkdir -p "data/$L"
  curl -sSL --fail --max-time 120 -o "data/$L/questions.jsonl" "$BASE/$L/questions.jsonl"
done

# The dataset is a Git repository, so each file's Git blob id is a published checksum.
# These are the ids at the pinned commit. A mismatch means you did not get what was measured.
cat > expected.sha <<'EXPECTED'
843dbb5bd047970ef16ba30dbad71f3173141dd7  data/L1/questions.jsonl
9ef9e052756c2ddc1a048ce43e75ed26fe4ee249  data/L2/questions.jsonl
03da18168e6abfd9711042b71c2170c438ba5ddf  data/L4/questions.jsonl
EXPECTED

while read -r want path; do
  got=$(git hash-object "$path")
  [ "$got" = "$want" ] && echo "ok   $path" || { echo "FAIL $path ($got)"; exit 1; }
done < expected.sha
wc -l data/L1/questions.jsonl data/L2/questions.jsonl data/L4/questions.jsonl
```

The `data/<level>/questions.jsonl` layout is the one the command-line scorer expects from its
`--data` directory, so keep it.

The project's own quick start fetches the same files with `hf download pengkaiScience/NPCBench
L1/questions.jsonl --repo-type dataset --local-dir data`, which needs the `huggingface_hub`
package and resolves the branch tip rather than a commit. The `curl` route above pins the commit
and needs nothing extra, so this skill uses it.

## Install the scorer

```bash
set -euo pipefail
CODE_COMMIT=66159708a062f91eb0d344175b5d84737c405a79
git clone --quiet https://github.com/pidneuralode/NPCBench.git npcbench-src
git -C npcbench-src checkout --quiet "$CODE_COMMIT"
python3 -m venv .venv
./.venv/bin/pip install --quiet ./npcbench-src
./.venv/bin/python -c "import importlib.metadata as m; print('npcbench-eval', m.version('npcbench-eval'))"
./.venv/bin/npcbench --help | head -3
```

A virtual environment is worth the two extra lines here because the package installs a console
script named `npcbench`, and the tasks it accepts are fixed by the version you installed.

## What a question record holds

Fields differ by level, and the extra field is the one the metric groups on.

```bash
./.venv/bin/python - <<'PY'
import json, collections
for level in ("L1", "L2", "L4"):
    rows = [json.loads(line) for line in open(f"data/{level}/questions.jsonl", encoding="utf-8")]
    keys = sorted({k for r in rows for k in r})
    types = collections.Counter(r.get("question_type") for r in rows)
    print(f"{level}: {len(rows):>3} rows  keys={keys}")
    print(f"     option counts {sorted({len(r['options']) for r in rows})}"
          f"  multiple_choice={types.get('multiple_choice', 0)}")
    if level == "L2":
        print("     capability_group:", dict(collections.Counter(r["capability_group"] for r in rows)))
    if level == "L4":
        sizes = collections.Counter(r["patient_id"] for r in rows)
        print(f"     patients={len(sizes)}  questions per patient="
              f"{dict(sorted(collections.Counter(sizes.values()).items()))}")
PY
```

An L1 record carries only the question and its options:

```json
{"id": "l1-sample-1c4540f592a065284cecaaa5", "question": "...", "options": {"A": "...", "B": "...", "C": "...", "D": "..."}, "answer": "C"}
```

L2 adds a `vignette` and a `capability_group`; L4 adds a `vignette` and a `patient_id`. A handful
of items carry `"question_type": "multiple_choice"`, meaning the answer is a **set** of letters —
one in L2 and two in L4.

## Write a predictions file

One JSON object per line, with the question's `id` and the model's raw `response`. Send the
response **as the model produced it**, reasoning and all; the scorer extracts the choice itself,
and pre-trimming it to a bare letter throws away the evidence of how it answered.

```bash
./.venv/bin/python - <<'PY'
import json
# Replace this dict with your model's output, keyed by question id.
rows = [json.loads(line) for line in open("data/L1/questions.jsonl", encoding="utf-8")]
responses = {r["id"]: "\\boxed{%s}" % r["answer"] for r in rows}   # a perfect-score stand-in

with open("predictions-L1.jsonl", "w", encoding="utf-8") as out:
    for r in rows:
        out.write(json.dumps({"id": r["id"], "response": responses[r["id"]]},
                             ensure_ascii=False) + "\n")
print("wrote", len(rows), "predictions")
PY
```

**Every question id must appear exactly once.** The scorer refuses a prediction set that does not
cover the dataset exactly — a partial run is rejected rather than scored as a lower number, which
is the right call for a benchmark and a surprise the first time you hit it.

## Score it

The command-line route, which writes the metrics plus a per-item decision list:

```bash
set -euo pipefail
./.venv/bin/npcbench choice --task L1 --predictions predictions-L1.jsonl \
  --data data --output scores-L1.json
./.venv/bin/python -c "import json; d = json.load(open('scores-L1.json')); print('per-item records:', len(d['items'])); print('first:', d['items'][0])"
```

The Python API, which is what you want when you are scoring several levels and comparing the two
accuracy figures:

```bash
./.venv/bin/python - <<'PY'
import json
from npcbench_eval.multiple_choice import score

def rows(path):
    return [json.loads(line) for line in open(path, encoding="utf-8")]

for level in ("L1", "L2", "L4"):
    dataset = rows(f"data/{level}/questions.jsonl")
    preds = [{"id": r["id"], "response": "\\boxed{%s}" % r["answer"]} for r in dataset]
    metrics, _ = score(dataset, preds, level, "final_answer_v1")
    print(f"{level}: primary={metrics['primary_metric']:<30} "
          f"{metrics['primary_display']:>6}  micro={metrics['micro_percent']:.1f} "
          f"macro={metrics['group_macro_percent']:.1f} groups={metrics['groups']}")

# Grouping is what separates the two figures. Miss one patient's questions entirely on L4
# and the macro barely moves, because that patient is one unit of 84 either way.
dataset = rows("data/L4/questions.jsonl")
import collections
sizes = collections.Counter(r["patient_id"] for r in dataset)
worst = sizes.most_common(1)[0][0]
preds = [{"id": r["id"], "response": "\\boxed{%s}" % (
    [k for k in r["options"] if k != r["answer"]][0] if r["patient_id"] == worst else r["answer"])}
    for r in dataset]
metrics, _ = score(dataset, preds, "L4", "final_answer_v1")
print(f"L4 with the busiest patient ({sizes[worst]} questions) wholly missed: "
      f"micro={metrics['micro_percent']:.2f} macro={metrics['group_macro_percent']:.2f} "
      f"-> reported {metrics['primary_display']}")
PY
```

`primary_metric` names which figure the paper reports, and it differs per level:

| Level | Primary metric | Averaged over |
| :--- | :--- | :--- |
| L1 | `item_accuracy` | questions |
| L2 | `four_capability_group_macro` | the 4 capability groups |
| L4 | `patient_macro_accuracy` | the 84 patients |

`parse_invalid` sits alongside them and counts responses the extractor could not read. Read it
first: a run with a high `parse_invalid` is a formatting problem, not a knowledge result.

## How a response is turned into a letter

The extractor is deliberately literal. It accepts a declared final answer and refuses to infer
one, so it is worth knowing which shapes land.

```bash
./.venv/bin/python - <<'PY'
from npcbench_eval.final_answer import parse_choice

options = {"A": "alpha", "B": "beta", "C": "gamma", "D": "delta"}
cases = [
    ("boxed answer",            r"Weighing the options. \boxed{C}"),
    ("bare final line",         "Some reasoning.\nC"),
    ("declared answer",         "I weighed the options. Final answer: C"),
    ("declared, in Chinese",    "综合判断，最终答案：C"),
    ("closed reasoning tag",    "<think>long reasoning</think>\\boxed{C}"),
    ("exact option text",       "gamma"),
    ("truncated reasoning",     "<think>long reasoning that never ends"),
    ("mentioned, not chosen",   "Option C is appealing but I am not committing."),
    ("two boxes disagreeing",   r"\boxed{B} ... on reflection \boxed{C}"),
    ("refusal",                 "I cannot provide medical advice."),
    ("empty",                   ""),
]
for label, text in cases:
    a = parse_choice(text, options)
    print(f"{label:24s} -> {a.prediction or '--':<3} valid={str(a.valid):<5} "
          f"status={a.status:<24} via={a.method}")
PY
```

Two of those are worth dwelling on. **Two boxed answers that disagree are invalid**, not resolved
by taking the last one — so a model that revises itself mid-answer must emit one final box.
And **a truncated reasoning block is invalid** even if a letter appears inside it, which is how a
run that hit its token limit shows up as unparsed rather than as wrong.

## Error paths

All of these raise rather than returning a degraded score, which is what you want from a
benchmark but will stop a batch run unless you expect them.

```bash
./.venv/bin/python - <<'PY'
import json
from npcbench_eval.multiple_choice import score

dataset = [json.loads(line) for line in open("data/L2/questions.jsonl", encoding="utf-8")]
good = [{"id": r["id"], "response": "\\boxed{%s}" % r["answer"]} for r in dataset]

def attempt(label, call):
    try:
        print(f"{label:28s} -> scored {call()}")
    except Exception as exc:
        print(f"{label:28s} -> {type(exc).__name__}: {exc}")

attempt("one prediction missing",  lambda: score(dataset, good[:-1], "L2", "final_answer_v1")[0]["items"])
attempt("one prediction too many", lambda: score(dataset, good + [{"id": "no-such-id", "response": "A"}], "L2", "final_answer_v1")[0]["items"])
attempt("a duplicated id",         lambda: score(dataset, good + [good[0]], "L2", "final_answer_v1")[0]["items"])
attempt("wrong parser for a set",  lambda: score(dataset, good, "L2", "api_mcq_v1")[0]["items"])
attempt("a level not handled here",lambda: score(dataset, good, "L3", "final_answer_v1")[0]["items"])
PY
```

The fourth is the one that will catch you. `api_mcq_v1` and `local_cpu_v2` exist to reproduce
older published numbers, but L2 and L4 each contain multiple-select items, and those **require**
`final_answer_v1`. L1 has none, so it is the only level where the alternative parsers run at all.

## Try it

A self-contained check that this skill still works. Public data, no account, no key — but it
does install the scorer from its repository, so give it a minute and a few hundred megabytes.

**Data** — NPCBench L1, 250 guideline-recall questions, at the pinned dataset commit:

    https://huggingface.co/datasets/pengkaiScience/NPCBench/resolve/7a1b5315f0e0528bdf7b17c177a03c603b5437a7/L1/questions.jsonl

CC BY 4.0, public and ungated. L1 is the right level for this check because it needs no vignette
or imaging and its primary metric is plain item accuracy, so a hand-built prediction set has a
predictable score. Last confirmed reachable 2026-12-25.

**Run** — in a fresh empty directory:

```bash
set -euo pipefail
DATA_COMMIT=7a1b5315f0e0528bdf7b17c177a03c603b5437a7
CODE_COMMIT=66159708a062f91eb0d344175b5d84737c405a79

mkdir -p data/L1
curl -sSL --fail --max-time 120 -o data/L1/questions.jsonl \
  "https://huggingface.co/datasets/pengkaiScience/NPCBench/resolve/$DATA_COMMIT/L1/questions.jsonl"
test "$(git hash-object data/L1/questions.jsonl)" = 843dbb5bd047970ef16ba30dbad71f3173141dd7

git clone --quiet https://github.com/pidneuralode/NPCBench.git npcbench-src
git -C npcbench-src checkout --quiet "$CODE_COMMIT"
python3 -m venv .venv
./.venv/bin/pip install --quiet ./npcbench-src

cat > check.py <<'PY'
import json
from npcbench_eval.multiple_choice import score

rows = [json.loads(line) for line in open("data/L1/questions.jsonl", encoding="utf-8")]
assert len(rows) == 250, len(rows)

# A perfect run.
perfect = [{"id": r["id"], "response": "\\boxed{%s}" % r["answer"]} for r in rows]
best, _ = score(rows, perfect, "L1", "final_answer_v1")

# The same run with 25 answers replaced by a refusal the extractor cannot read.
mixed = [dict(p) for p in perfect]
for p in mixed[:25]:
    p["response"] = "I cannot provide medical advice."
part, decisions = score(rows, mixed, "L1", "final_answer_v1")

print("perfect       :", best["primary_metric"], best["primary_display"],
      "| parse_invalid", best["parse_invalid"])
print("25 refusals   :", part["primary_display"], "| correct", part["correct"],
      "| parse_invalid", part["parse_invalid"])
print("groups        :", best["groups"], "| parse methods", best["parse_methods"])

# Invariants — these are what the skill asserts, and a break here means it is wrong.
assert best["items"] == 250 and best["groups"] == 250
assert best["primary_metric"] == "item_accuracy"
assert best["primary_percent"] == 100.0 and best["parse_invalid"] == 0
assert part["correct"] == 225 and part["parse_invalid"] == 25
assert part["primary_percent"] == 90.0
# An unreadable answer is recorded as unparsed, not as a wrong choice.
assert all(d["parse_valid"] is False and d["correct"] is False for d in decisions[:25])
assert part["empty_responses"] == 0
# A prediction set that does not cover the dataset is refused outright.
try:
    score(rows, perfect[:-1], "L1", "final_answer_v1")
    raise SystemExit("expected a refusal for incomplete coverage")
except ValueError as exc:
    print("short set     :", exc)
print("OK")
PY
./.venv/bin/python check.py
```

**Expect** — the invariants are asserted above; these are the values they print.

```text
perfect       : item_accuracy 100.0 | parse_invalid 0
25 refusals   : 90.0 | correct 225 | parse_invalid 25
groups        : 250 | parse methods {'boxed': 250}
short set     : Prediction IDs must exactly cover the nonempty dataset
OK
```

**Invariants** — L1 holds 250 items; its primary metric is `item_accuracy`, which groups per item
so micro and macro agree; a response the extractor cannot read scores as incorrect *and*
increments `parse_invalid`, so 25 refusals out of 250 give exactly 90.0; and an incomplete
prediction set raises rather than scoring low.

**Observed, 2026-12-25** — `npcbench-eval` 1.2.0 at code commit `66159708`; dataset commit
`7a1b5315`, whose `L1/questions.jsonl` has Git blob id `843dbb5b…`; Python 3.13.18. A change in
the printed `parse_methods` or in the item count is drift to investigate against a newer
dataset commit, not a failure of this skill.

## Citing it

The benchmark is CC BY 4.0 and attribution is a licence condition, not a courtesy. Cite the
paper — Wang et al., *NPCBench — A Clinical Apprenticeship Benchmark for Multimodal Care-Pathway
Reasoning in Nasopharyngeal Carcinoma*, arXiv:2611.08369 (2026) — and state the dataset commit
you scored against, because a benchmark number without a version is not comparable to anything.
