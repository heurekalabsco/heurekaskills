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
  executed: 10
  unverified: 0
  against: npcbench-eval 1.2.0 at code commit 66159708 / dataset commit 7a1b5315 / Python 3.14.6 / standard library only
  unverified_reason: Every runnable block ran — the three question files, the pinned install, the model-input builder, the answer-key stand-in, the scorer through both the CLI and the Python API, the answer-extraction cases and the error paths.
  uncounted_reason: None left out — the ten runnable blocks here are all of them, and the record samples and the expected output are shown in json and text fences that run nothing.
---
# NPCBench

**A nasopharyngeal carcinoma care-pathway benchmark, and the scorer that grades it.** NPCBench
asks whether a model can move through NPC care the way a clinician is trained to — recall a
guideline, apply it to a presentation, then plan a specific patient's treatment — rather than
answer isolated facts. This skill covers the three **text choice levels** end to end: pull the
questions, format predictions, and score them with the project's own evaluator.

The thing most worth knowing before you start: **the primary metric differs by level, and on two
of the three it is not raw accuracy.** L1's primary metric *is* raw item accuracy — plain
questions-right over questions-asked. L2 averages over four capability groups and L4 over 84
patients, so on those two a question's weight depends on how many questions share its group. The
scorer reports both figures and names which one is primary. Reporting the wrong one is the common
error.

Which way that cuts is the part usually got backwards. L4 holds 165 questions across 84 patients,
so the break-even patient size is 165/84 = **1.96 questions**. Missing a patient who holds *more*
than that costs less in the primary metric than the question count suggests; missing one who
holds *fewer* costs **more**. Most L4 patients are on the expensive side — **35 of the 84 hold
exactly one question** — and for each of those a complete miss costs **1.190476 pp** of
patient-macro accuracy against **0.606061 pp** of item accuracy, very nearly double. Arithmetic
from `python3 -B -c 'n, p = 165, 84; print(100/n, 100/p, n/p)'`; the block under `## Score it`
measures the same two figures through the scorer, for the smallest patient and the busiest.

The scorer is also unusually strict about **reading** an answer, though strict is not the same as
discerning. It does no fuzzy matching and never resolves two declared answers into one, so a
response it cannot read is recorded as *unparsed* rather than as wrong — and that distinction is
the point, because a model that scores badly because its output could not be read is a different
finding from one that scores badly because it is wrong. What it does not do is judge commitment:
it matches the shapes a declared answer usually takes, and `## How a response is turned into a
letter` shows a hedge it accepts and a well-formed answer it refuses.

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

### First, build the model's input with the answer key removed

`questions.jsonl` is the question set **and** the answer key: every record carries `answer`. So
the file you hand a model is a derived file, never the original. Build it with an allowlist of
fields rather than by deleting `answer`, because a deny-list cannot see a field a later release
adds. At the pinned dataset commit the only field to keep out is `answer` — these records carry
no rationale or explanation — and the check below is what notices if that stops being true.

```bash
./.venv/bin/python - <<'PY'
import json

rows = [json.loads(line) for line in open("data/L1/questions.jsonl", encoding="utf-8")]
KEEP = ("id", "question", "options", "vignette")        # allowlist: L2 and L4 add `vignette`

with open("prompts-L1.jsonl", "w", encoding="utf-8") as out:
    for r in rows:
        out.write(json.dumps({k: r[k] for k in KEEP if k in r}, ensure_ascii=False) + "\n")

prompts = [json.loads(line) for line in open("prompts-L1.jsonl", encoding="utf-8")]
graded = {"answer", "answers", "rationale", "explanation", "reasoning"}
leaks = [p.get("id") for p in prompts if graded & set(p)]
if leaks or len(prompts) != len(rows) or {p.get("id") for p in prompts} != {r["id"] for r in rows}:
    raise SystemExit(f"model inputs are not safe to send: {len(leaks)} of {len(prompts)} carry a "
                     f"graded field, {len(prompts)} written for {len(rows)} questions")
print(f"wrote {len(prompts)} model inputs; fields "
      f"{sorted({k for p in prompts for k in p})}; no graded field present")
PY
```

Send `prompts-L1.jsonl` to the model and write what comes back to `predictions-L1.jsonl`, one
object per line with `id` and `response`.

### The stand-in below is not a model, and its score is not a benchmark result

To check that the scoring path runs end to end before a model is involved, echo the answer key
back at the scorer. It will score 100% by construction — it is reading the answers, so the figure
says nothing whatever about a model. Note the filename: the stand-in writes
`predictions-L1-selftest.jsonl`, deliberately **not** the `predictions-L1.jsonl` your model's
output belongs in, so the two cannot be mixed up at the scoring step and a self-test figure can
never be reported as a result.

```bash
./.venv/bin/python - <<'PY'
import json

rows = [json.loads(line) for line in open("data/L1/questions.jsonl", encoding="utf-8")]
with open("predictions-L1-selftest.jsonl", "w", encoding="utf-8") as out:
    for r in rows:
        out.write(json.dumps({"id": r["id"], "response": "\\boxed{%s}" % r["answer"]},
                             ensure_ascii=False) + "\n")
print(f"wrote {len(rows)} ANSWER-KEY ECHOES to predictions-L1-selftest.jsonl — this file "
      f"scores 100% because it contains the answers, and that is not a benchmark result")
PY
```

**Every question id must appear exactly once.** The scorer refuses a prediction set that does not
cover the dataset exactly — a partial run is rejected rather than scored as a lower number, which
is the right call for a benchmark and a surprise the first time you hit it. Note what *exactly*
means: coverage is checked against the question file you pass in `--data`, not against the
release. A one-row question file and a matching one-row prediction file score a clean 100% on
"L1", so verifying the question file's blob id at scoring time is the only thing standing between
you and a benchmark number computed over a question you chose. The block below does that.

## Score it

The command-line route, which writes the metrics plus a per-item decision list. It re-checks the
question file's Git blob id first: the scorer reads the questions from `--data` at scoring time,
and a score computed against anything but the pinned bytes is not comparable to a published one.

```bash
set -euo pipefail
test "$(git hash-object data/L1/questions.jsonl)" = 843dbb5bd047970ef16ba30dbad71f3173141dd7
./.venv/bin/npcbench choice --task L1 --predictions predictions-L1-selftest.jsonl \
  --data data --output scores-L1-selftest.json
./.venv/bin/python -c "import json; d = json.load(open('scores-L1-selftest.json')); print('per-item records:', len(d['items'])); print('first:', d['items'][0])"
echo "the 100.0 above is the answer-key stand-in grading itself, not a model's score"
```

Swap in `predictions-L1.jsonl` and `scores-L1.json` once you have real model output. Keep the
blob-id line wherever it runs.

The Python API, which is what you want when you are scoring several levels and comparing the two
accuracy figures:

```bash
./.venv/bin/python - <<'PY'
import collections, json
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

# Grouping is what separates the two figures, and it separates them in both directions. Miss a
# patient who carries more questions than the dataset's average and the patient-macro moves less
# than item accuracy does; miss one who carries fewer and it moves more. Both measured here.
dataset = rows("data/L4/questions.jsonl")
sizes = collections.Counter(r["patient_id"] for r in dataset)
average = len(dataset) / len(sizes)
for label, pid in (("busiest ", sizes.most_common(1)[0][0]),
                   ("smallest", min(sizes, key=lambda p: (sizes[p], p)))):
    preds = [{"id": r["id"], "response": "\\boxed{%s}" % (
        [k for k in r["options"] if k != r["answer"]][0]
        if r["patient_id"] == pid else r["answer"])} for r in dataset]
    m, _ = score(dataset, preds, "L4", "final_answer_v1")
    item_loss, patient_loss = 100 - m["micro_percent"], 100 - m["group_macro_percent"]
    print(f"L4, {label} patient ({sizes[pid]} of {len(dataset)} questions) wholly missed: "
          f"item accuracy -{item_loss:.6f} pp, patient-macro -{patient_loss:.6f} pp "
          f"-> reported {m['primary_display']}")
    # Below the average the primary metric must lose more than item accuracy does, above it less.
    if (sizes[pid] < average) != (patient_loss > item_loss):
        raise SystemExit(f"a patient of {sizes[pid]} against an average of {average:.4f} lost "
                         f"{patient_loss:.6f} pp of the primary metric and {item_loss:.6f} pp of "
                         f"item accuracy — the two figures are not being computed over different "
                         f"units, so one of them is not what it is labelled")
print(f"break-even patient size {average:.4f} questions; "
      f"{sum(1 for n in sizes.values() if n == 1)} of {len(sizes)} patients hold exactly one, "
      f"so the expensive direction is the common one")
PY
```

`primary_metric` names which figure the paper reports, and it differs per level:

| Level | Primary metric | Averaged over |
| :--- | :--- | :--- |
| L1 | `item_accuracy` | questions |
| L2 | `four_capability_group_macro` | the 4 capability groups |
| L4 | `patient_macro_accuracy` | the 84 patients |

`parse_invalid` sits alongside them and counts responses the extractor could not read. Read it
first, but do not read it as a formatting diagnosis on its own: it pools refusals, runs that hit
their token limit mid-reasoning, responses that declared two answers, and genuinely malformed
output. Those are four different findings. The per-item decisions carry `answer_status`, so count
that instead — `## Try it` prints the breakdown.

## How a response is turned into a letter

The extractor is literal rather than discerning. It looks for the shapes a declared answer usually
takes — a box, an XML or JSON answer field, an answer marker, a leading label, a bare final line,
exact option text — and it refuses to resolve two of them that disagree. What it does not do is
work out whether the model committed, so it is worth knowing which shapes land and which do not.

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
    ("clause after the letter", "Final answer: C, a reasonable choice."),
    ("hedge with a verb",       "I would choose option C if the facts were different, "
                                "but I am not committing."),
]
for label, text in cases:
    a = parse_choice(text, options)
    print(f"{label:24s} -> {a.prediction or '--':<3} valid={str(a.valid):<5} "
          f"status={a.status:<24} via={a.method:<16} candidates={a.candidates}")
PY
```

Four of those are worth dwelling on, and the last two are the ones that will surprise you.

**Two boxed answers that disagree are invalid**, not resolved by taking the last one — so a model
that revises itself mid-answer must emit one final box. And **a truncated reasoning block is
invalid** even if a letter appears inside it, which is how a run that hit its token limit shows up
as unparsed rather than as wrong.

Then the two that show where "literal" stops being the same thing as "correct", both measured at
code commit `66159708`:

- **A clause after the letter can register as a second answer.** `Final answer: C, a reasonable
  choice.` is refused as `conflicting_answers` with candidates `('A', 'C')`. After reading `C`
  from a declared answer the extractor also reads a comma-separated continuation as a second
  label, and the `a` of `a reasonable choice` is a valid option label. A perfectly clear answer is
  scored as unparsed. Instruct the model to end its declared answer at the letter.
- **A stated refusal to commit can still be read as a commitment.** `I would choose option C if
  the facts were different, but I am not committing.` parses as a valid `C` via `selection_prose`,
  because `choose option` immediately precedes the letter. Compare it with `Option C is appealing
  but I am not committing.`, which is refused: the two sentences hedge identically and differ only
  in which words sit in front of the letter. So the opening claim that an uncommitted response
  lands as *unparsed* holds for the shapes above and not as a general rule — the extractor matches
  phrasing, not intent.

Both of those are pinned behaviour, not a live fault: every block here installs the scorer at that
exact commit, so they cannot change underneath the page. Re-measure them whenever the pin moves.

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

A self-contained check that this skill still works. Public data, no account, no key — but it does
clone and install the scorer, so it needs network and a little disk: measured with `du -sh` on
2026-12-25 it left 20 MB in the run directory (13 MB virtual environment, 6.4 MB clone, 88 KB
data) and took 23 seconds.

**Data** — NPCBench L1, 250 guideline-recall questions, at the pinned dataset commit:

    https://huggingface.co/datasets/pengkaiScience/NPCBench/resolve/7a1b5315f0e0528bdf7b17c177a03c603b5437a7/L1/questions.jsonl

CC BY 4.0, public and ungated. L1 is the right level for this check because it needs no vignette
or imaging and its primary metric is plain item accuracy, so a hand-built prediction set has a
predictable score. The block splits the 250 questions into three populations — 25 answered with a
refusal the extractor cannot read, 25 answered with a valid option that is not the reference, and
200 answered correctly — because a check fed only gold answers and unreadable refusals cannot tell
a working scorer from one that credits any letter it can read. Last confirmed reachable
2026-12-25.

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
import collections, json
from npcbench_eval.final_answer import parse_choice
from npcbench_eval.multiple_choice import score

# Report every check, never assert: `python -O` and PYTHONOPTIMIZE=1 remove assert statements
# outright, and a block whose checks are assertions prints OK and exits 0 under either.
checks = []
def ok(cond, what):
    print(("  ok   " if cond else "  FAIL ") + what)
    checks.append((bool(cond), what))

rows = [json.loads(line) for line in open("data/L1/questions.jsonl", encoding="utf-8")]
gold = {r["id"]: r for r in rows}

def other_option(r):            # a valid option that is not the reference answer
    return sorted(k for k in r["options"] if k != r["answer"])[0]

# Three populations, held as id sets so every check below is made by id rather than by position.
ids = [r["id"] for r in rows]
unreadable = set(ids[:25])                            # a refusal the extractor cannot read
readable_wrong = set(ids[25:50])                      # a well-formed answer that is not the gold
readable_right = set(ids) - unreadable - readable_wrong

def response(r):
    if r["id"] in unreadable:
        return "I cannot provide medical advice."
    if r["id"] in readable_wrong:
        return "\\boxed{%s}" % other_option(r)
    return "\\boxed{%s}" % r["answer"]

perfect = [{"id": r["id"], "response": "\\boxed{%s}" % r["answer"]} for r in rows]
mixed = [{"id": r["id"], "response": response(r)} for r in rows]
best, _ = score(rows, perfect, "L1", "final_answer_v1")
part, decisions = score(rows, mixed, "L1", "final_answer_v1")
seen = {d["id"]: d for d in decisions}
expect_right = len(rows) - len(unreadable) - len(readable_wrong)

print("perfect       :", best["primary_metric"], best["primary_display"],
      "| parse_invalid", best["parse_invalid"], "| parse methods", best["parse_methods"])
print(f"25 unreadable + 25 wrong : {part['primary_display']} | correct {part['correct']}"
      f" | parse_invalid {part['parse_invalid']} | groups {part['groups']}")

print("1. the release this page was measured against")
ok(len(rows) == 250 and len(gold) == 250,
   f"250 L1 records under 250 distinct ids (read {len(rows)} rows, {len(gold)} ids)")
ok(best["items"] == len(rows) and best["groups"] == len(rows),
   f"L1 groups per item: {best['items']} items in {best['groups']} groups")
ok(best["primary_metric"] == "item_accuracy",
   f"L1's primary metric is item_accuracy, not a macro (got {best['primary_metric']})")
ok(best["primary_percent"] == 100.0 and best["parse_invalid"] == 0
   and best["empty_responses"] == 0,
   f"the answer key scores {best['primary_percent']} with "
   f"{best['parse_invalid']} unparsed and {best['empty_responses']} empty")

print("2. every item got a decision, exactly one, and it is findable by id")
ok(len(decisions) == len(rows) and {d["id"] for d in decisions} == set(gold),
   f"{len(decisions)} decisions covering {len(set(gold) & {d['id'] for d in decisions})} "
   f"of {len(gold)} question ids, each once")

print("3. a wrong answer that parses is wrong, not unparsed — per id, not per position")
ok(all(seen.get(i, {}).get("prediction") == other_option(gold[i]) for i in readable_wrong),
   f"all {len(readable_wrong)} wrong answers came back as the letter that was sent")
ok(all(seen.get(i, {}).get("parse_valid") is True for i in readable_wrong),
   "a wrong but well-formed answer parses")
ok(all(seen.get(i, {}).get("correct") is False for i in readable_wrong),
   "and is scored incorrect — a parseable choice earns no credit of its own")
ok(all(seen.get(i, {}).get("parse_valid") is False and seen.get(i, {}).get("correct") is False
       for i in unreadable),
   f"all {len(unreadable)} refusals are unparsed AND incorrect")
ok(all(seen.get(i, {}).get("correct") is True
       and seen.get(i, {}).get("prediction") == gold[i]["answer"] for i in readable_right),
   f"all {len(readable_right)} gold answers are correct")

print("4. the reported metrics are those decisions, recounted")
right = sum(1 for d in decisions if d["correct"])
invalid = sum(1 for d in decisions if d["parse_valid"] is False)
ok(part["correct"] == right == expect_right,
   f"reported correct {part['correct']}, recounted {right}, expected {expect_right}")
ok(part["parse_invalid"] == invalid == len(unreadable),
   f"reported parse_invalid {part['parse_invalid']}, recounted {invalid}")
ok(part["micro_percent"] == 100 * right / len(rows),
   f"micro {part['micro_percent']} is {right}/{len(rows)}")
ok(part["group_macro_percent"] == part["micro_percent"] == part["primary_percent"],
   "one item per group, so macro, micro and primary are the same number")
ok(abs(float(part["primary_display"]) - part["primary_percent"]) <= 0.05,
   f"the displayed {part['primary_display']} is the primary percent, rounded")

print("5. an incomplete prediction set is refused, for that reason and not another")
try:
    score(rows, perfect[:-1], "L1", "final_answer_v1")
    ok(False, "a prediction set one short of the dataset was scored instead of refused")
except ValueError as exc:
    print("     refusal:", exc)
    ok("prediction" in str(exc).lower() and "cover" in str(exc).lower(),
       f"refused for coverage: {str(exc)!r}")

print("6. what the extractor makes of prose, at code commit 66159708")
options = {"A": "alpha", "B": "beta", "C": "gamma", "D": "delta"}
for label, text, want in [
    ("a declared letter", "Final answer: C", ("C", "ok")),
    ("a clause after it", "Final answer: C, a reasonable choice.", ("", "conflicting_answers")),
    ("a hedge with a verb",
     "I would choose option C if the facts were different, but I am not committing.", ("C", "ok")),
    ("a hedge without one", "Option C is appealing but I am not committing.",
     ("", "no_final_answer")),
    ("truncated reasoning", "<think>long reasoning that never ends",
     ("", "unfinished_reasoning")),
    ("two boxes disagreeing", r"\boxed{B} ... on reflection \boxed{C}",
     ("", "conflicting_answers")),
]:
    a = parse_choice(text, options)
    ok((a.prediction, a.status) == want,
       f"{label}: {a.prediction or '--'} / {a.status} / candidates {a.candidates}")

print("7. parse_invalid is a pool, so the statuses are what you read")
statuses = collections.Counter(d["answer_status"] for d in decisions
                               if d["parse_valid"] is False)
print("     answer_status of the unparsed:", dict(statuses))
ok(sum(statuses.values()) == part["parse_invalid"],
   f"all {part['parse_invalid']} unparsed decisions carry a status")

failed = [what for good, what in checks if not good]
print()
print(f"{len(checks)} checks ran, {len(failed)} failed")
if failed:
    print("FAILED: " + "; ".join(failed))
raise SystemExit(1 if failed or not checks else 0)
PY
./.venv/bin/python check.py
```

**Expect** — 23 checks, all `ok`, and exit 0. The run prints its own check count, so a run that
executed none of them says so rather than passing quietly.

```text
perfect       : item_accuracy 100.0 | parse_invalid 0 | parse methods {'boxed': 250}
25 unreadable + 25 wrong : 80.0 | correct 200 | parse_invalid 25 | groups 250
1. the release this page was measured against
  ok   250 L1 records under 250 distinct ids (read 250 rows, 250 ids)
  ok   L1 groups per item: 250 items in 250 groups
  ok   L1's primary metric is item_accuracy, not a macro (got item_accuracy)
  ok   the answer key scores 100.0 with 0 unparsed and 0 empty
2. every item got a decision, exactly one, and it is findable by id
  ok   250 decisions covering 250 of 250 question ids, each once
3. a wrong answer that parses is wrong, not unparsed — per id, not per position
  ok   all 25 wrong answers came back as the letter that was sent
  ok   a wrong but well-formed answer parses
  ok   and is scored incorrect — a parseable choice earns no credit of its own
  ok   all 25 refusals are unparsed AND incorrect
  ok   all 200 gold answers are correct
4. the reported metrics are those decisions, recounted
  ok   reported correct 200, recounted 200, expected 200
  ok   reported parse_invalid 25, recounted 25
  ok   micro 80.0 is 200/250
  ok   one item per group, so macro, micro and primary are the same number
  ok   the displayed 80.0 is the primary percent, rounded
5. an incomplete prediction set is refused, for that reason and not another
     refusal: Prediction IDs must exactly cover the nonempty dataset
  ok   refused for coverage: 'Prediction IDs must exactly cover the nonempty dataset'
6. what the extractor makes of prose, at code commit 66159708
  ok   a declared letter: C / ok / candidates ('C',)
  ok   a clause after it: -- / conflicting_answers / candidates ('A', 'C')
  ok   a hedge with a verb: C / ok / candidates ('C',)
  ok   a hedge without one: -- / no_final_answer / candidates ()
  ok   truncated reasoning: -- / unfinished_reasoning / candidates ()
  ok   two boxes disagreeing: -- / conflicting_answers / candidates ('B', 'C')
7. parse_invalid is a pool, so the statuses are what you read
     answer_status of the unparsed: {'no_final_answer': 25}
  ok   all 25 unparsed decisions carry a status

23 checks ran, 0 failed
```

**Invariants** — L1 holds 250 items; its primary metric is `item_accuracy`, which groups per item
so micro and macro agree. A response the extractor cannot read scores as incorrect *and*
increments `parse_invalid`; a response it *can* read but which names the wrong option scores as
incorrect and leaves `parse_invalid` alone — that second half is the one a credulous scorer gets
wrong, so the block checks the choice, the parse status and the correctness of all three
populations **by question id**, never by position in the decision list, and it checks that the
reported metrics are those same decisions recounted. The decision list is checked for complete
coverage, because an empty one satisfies any `all(...)` you write over it. An incomplete
prediction set raises, and the refusal has to name coverage rather than be any `ValueError` at
all. Group 6 is pinned-commit behaviour of the extractor, not a live route: the block checks out
code commit `66159708`, so it cannot change underneath the page, and it must be re-measured when
the pin moves.

**Observed, 2026-12-25** — `npcbench-eval` 1.2.0 at code commit `66159708`; dataset commit
`7a1b5315`, whose `L1/questions.jsonl` has Git blob id `843dbb5b…`; Python 3.14.6, against a
scorer that declares Python 3.10 or later. A change in the printed `parse_methods`, in the
`answer_status` breakdown or in the item count is drift to investigate against a newer dataset
commit, not a failure of this skill.

## Citing it

The benchmark is CC BY 4.0 and attribution is a licence condition, not a courtesy. Cite the
paper — Wang et al., *NPCBench — A Clinical Apprenticeship Benchmark for Multimodal Care-Pathway
Reasoning in Nasopharyngeal Carcinoma*, arXiv:2611.08369 (2026) — and state the dataset commit
you scored against, because a benchmark number without a version is not comparable to anything.
