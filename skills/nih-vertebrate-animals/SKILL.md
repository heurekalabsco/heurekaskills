---
name: nih-vertebrate-animals
description: Check an NIH application's Vertebrate Animals section, euthanasia answers and, for NCI from the 2026-10-05 deadline, the abstract sentences, against NIH's own instructions. Each element is confirmed with a verbatim quote from your text or listed as missing. Nothing is written or graded for you. Covers the FORMS-I research plan (G.400) and Cover Page Supplement (G.210).
category: grants
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [nih, grants, animal-research, compliance]
covers: [vertebrate animals section, vas, phs 398 research plan, cover page supplement, euthanasia, avma guidelines, iacuc, animal welfare assurance, olaw, phs policy, description of procedures, justification of species, alternatives to animals, minimization of pain and distress, humane endpoints, performance sites, nci, animal model justification, human model validation, project summary, abstract, administrative review, just-in-time, custom antibodies, dogs and cats]
papers: []
access: [open]
datasets: []
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-14
  against: NIH FORMS-I application guide G.400, G.210 and G.220 (each Last Revised December 2025, read via Internet Archive snapshots of 2026-10-19, 2026-05-14 and 2026-10-09) / NIH Grants Policy Statement 4.1.1 (revised March 2026, snapshot 2026-10-08) / OLAW Vertebrate Animals Section worksheet v6/22/2017 / NCI Bottom Line blog 2026-08-04 (live) / Python 3.14.6
  executed: 2
  unverified: 0
---
# NIH Vertebrate Animals section

An NIH application that answers **Yes** to "Are Vertebrate Animals Used?" owes reviewers a
Vertebrate Animals section that addresses each of NIH's criteria, and two euthanasia answers on
the Cover Page Supplement. From the **2026-10-05** deadline, NCI also asks for two sentences in
the abstract.

This skill lists those requirements with their sources. It then checks your own text against
them: every element is either confirmed by a verbatim quote from what you wrote, or listed as
missing. It writes nothing for you. Whether a statement is *good enough* is for you, your IACUC
and the reviewers to judge, not this skill.

## What NIH requires

Quoted from NIH's instructions, because the wording is the requirement. Everything else on
this page is ours.

**Vertebrate Animals attachment, G.400 PHS 398 Research Plan** (FORMS-I application guide,
Last Revised December 2025). "If live vertebrate animals are involved in the project, address
each of the following criteria":

| id | requirement, as NIH words it |
|---|---|
| `procedures` | "Provide a concise description of the proposed procedures to be used that involve live vertebrate animals … The description must include sufficient detail to allow evaluation of the procedures." |
| `species`, `strains`, `ages`, `sex`, `numbers:<species>` | "Identify the species, strains, ages, sex, and total numbers of animals by species, to be used in the proposed work." |
| `dog_cat_source` | "If dogs or cats are proposed, provide the source of the animals." |
| `species_justification` | "Provide justification that the species are appropriate for the proposed research." |
| `alternatives` | "Explain why the research goals cannot be accomplished using an alternative model (e.g. computational, human, invertebrate, in vitro)." |
| `pain_distress` | "Describe the interventions including analgesia, anesthesia, sedation, palliative care and humane endpoints that will be used to minimize discomfort, distress, pain, and injury." |

"Each of the criteria must be addressed. Failure to adequately address the criteria may
negatively affect the application's impact score." The same section adds two things you
"should also" do:

| id | requirement |
|---|---|
| `site:<name>` | "Identify all project performance (or collaborating) sites and describe the proposed research activities with vertebrate animals that will be conducted at those sites." |
| `timing` | "Explain when and how animals are expected to be used if plans for the use of animals have not been finalized." |

OLAW's worksheet (v6/22/2017) states the site requirement more firmly: the work "should be
described for every performance site", and its reviewer checklist asks whether "all
collaborative performance sites [are] identified".

**Euthanasia, G.210 PHS 398 Cover Page Supplement** (same guide). These are form answers, not
part of the attachment:

| id | requirement |
|---|---|
| `euthanasia` | "Are vertebrate animals euthanized?" — Yes/No. If Yes: "Is method consistent with American Veterinary Medical Association (AVMA) guidelines?" If No, "you must describe (in 1000 characters or fewer) the method of euthanasia and provide a scientific justification for its use. This justification will be reviewed by Office of Laboratory Animal Welfare (OLAW)." |

The questions sit on the Cover Page Supplement, so a description of euthanasia in the
attachment doesn't answer them.

## What NCI additionally asks, from the 2026-10-05 deadline

NCI's Director asked for two additions in the **abstract** (Project Summary) of applications
that use animal models, starting with the 2026-10-05 deadline. This is a request published on
the NCI Bottom Line blog (2026-08-04), not an instruction in the FORMS-I guide:

| id | NCI's words |
|---|---|
| `abstract_animal_justification` | "a brief, explicit justification of the use of animal models and why alternatives are inferior. This justification must be included in the application's Abstract section. A sentence or two … is likely sufficient." |
| `abstract_human_validation` | "a plan for validation of the findings of this animal experiment in a human model … I request that this brief validation plan, again a sentence or two should suffice, be included in the Abstract." |

The post names organoids, fresh tumor biopsy samples, early-passage cultures and
patient-derived xenografts as human models. It adds that a fuller description "might be
provided in the Vertebrate Animal Section".

**What we could not confirm.** We found no NCI notice in the NIH Guide (`NOT-CA-26-…`) that
restates this request, and no NIH-wide notice that makes it a requirement for every
institute, as of 2026-12-14. That search was bounded: `grants.nih.gov` refuses scripted
clients, so we read the notices the Internet Archive holds, which is not all of them. Check
the funding opportunity (NOFO) and the institute's notices for any application you check.
The checker applies the NCI items only to NCI applications due on or after 2026-10-05.

## What a gap costs

The sources describe consequences in these words, and nothing stronger:

- NIH Grants Policy Statement 4.1.1 (revised March 2026): "Applications from organizations
  proposing the use of animals are incomplete if they do not thoroughly address the use of
  vertebrate animals required in the Research Plan of the application."
- OLAW worksheet: review staff perform "an administrative review checking that all criteria
  are addressed". Reviewers rate the section "UNACCEPTABLE if all required items are not
  addressed adequately". For an UNACCEPTABLE application that is "to be recommended for
  funding", program staff obtain the missing information first.
- G.400: inadequate answers "may negatively affect the application's impact score".

None of these sources says an application is withdrawn automatically for one missing item. So
this skill reports gaps and doesn't predict what NIH will do about them.

## What this skill will not do

- **Write or improve any text.** Every statement comes from the applicant. The checker refuses
  a quote that isn't in the applicant's text, so a "confirmed" element can't rest on words
  the applicant never wrote.
- **Judge adequacy.** It confirms an element is *addressed*, with the location. Whether the
  description is detailed enough, or the justification persuasive, is a judgment for people.
- **Fill in protocol details.** Species, numbers, drugs and endpoints come from the applicant
  and their IACUC protocol, never from this skill.
- **Check the Animal Welfare Assurance or IACUC approval.** NIH doesn't put these in the
  application. GPS 4.1.1.2: "Verification of IACUC approval may be filed at any time before
  award in accord with Just-in-Time", and the approval must date from "not more than three
  years prior to the budget period start date".

## Before you start

- **Which form.** This checks the research form, G.400. Career development (G.410), training
  (G.420) and fellowship applications use their own forms and differ. G.220 says trainees
  "may not design or conduct independent vertebrate animal research" without an Assurance and
  IACUC approval.
- **Custom antibodies count.** G.220: "the generation of custom antibodies constitutes an
  activity involving vertebrate animals." So does obtaining or euthanizing animals for tissue
  (OLAW worksheet).
- **The abstract has a 30-line limit.** G.220: "A summary that exceeds the 30-line limit will
  be flagged as an error by the Agency upon submission." NCI's two sentences count toward it.
  The checker reads text, not the PDF, so it can't count lines; check the rendered PDF.
- **The attachment isn't overflow space.** G.400: "Do not use this attachment to circumvent
  the page limits of the Research Strategy."
- **Dogs and cats have a sourcing rule as well as a disclosure rule.** GPS 4.1.1: NIH funds may
  not be used to procure dogs or cats from USDA Class B dealers.

## Set up the checker

Plain Python, standard library only. This writes `va_check.py` in the current directory, and
refuses if a file of that name is already there.

```bash
if [ -e va_check.py ]; then
  echo "va_check.py already exists here; not overwriting it" >&2
else
  (set -o noclobber; cat > va_check.py <<'VA_CHECK_PY'
"""Check that an NIH application addresses each Vertebrate Animals element.

It never writes or grades text. You (or an agent reading the application) record, per
element, verbatim quotes from the applicant's own text; this script confirms each quote
is really in that text, applies NIH's conditional rules, and lists what is missing.

  python3 va_check.py answers.json vas.txt [abstract.txt]

Exit 0: every required element addressed. 1: something missing. 2: bad input.
"""
import datetime, json, re, sys

FORMS = "NIH FORMS-I application guide, Last Revised December 2025"
NCI_BLOG = "NCI Director's request, NCI Bottom Line blog, 2026-08-04"
NCI_FROM = datetime.date(2026, 10, 5)
EUTH_LIMIT = 1000  # characters, G.210 Cover Page Supplement


class InputError(Exception):
    pass


def norm(s):
    return re.sub(r"\s+", " ", s).strip()


def find(quote, text):
    """1-based line where the quote starts, or None. Whitespace and line breaks are
    collapsed on both sides, because PDF text wraps; nothing else is forgiven."""
    q, flat = norm(quote), norm(text)
    if len(q) < 3:
        raise InputError(f"quote too short to locate: {quote!r}")
    pos = flat.find(q)
    if pos < 0:
        return None
    # map the flat offset back to a line of the original text
    seen = 0
    for n, line in enumerate(text.splitlines(), 1):
        seen += len(norm(line)) + (1 if norm(line) else 0)
        if seen > pos:
            return n
    return len(text.splitlines())


def quotes_for(el, key):
    v = el.get(key, [])
    if not isinstance(v, list) or not all(isinstance(q, str) for q in v):
        raise InputError(f"elements.{key} must be a list of quotes")
    return v


def located(qs, text, where, key):
    out = []
    for q in qs:
        line = find(q, text)
        if line is None:
            raise InputError(f"{key}: quote not found verbatim in {where}: {q!r}")
        out.append(f"{where} L{line}: \"{norm(q)[:70]}\"")
    return out


def listed(d, name, key):
    v = d.get(name, [])
    if not isinstance(v, list) or not all(isinstance(q, str) for q in v):
        raise InputError(f"elements.{key}[{name!r}] must be a list of quotes")
    return v


def check(a, vas, abstract=None):
    """Return [(element, status, detail)], status in ADDRESSED / MISSING / N/A."""
    if not isinstance(a, dict) or not isinstance(a.get("elements"), dict):
        raise InputError("answers must be an object with an 'elements' object")
    el, rows = a["elements"], []
    species = a.get("species")
    if not isinstance(species, list) or not species or not all(isinstance(s, str) and s.strip() for s in species):
        raise InputError("species must be a non-empty list of names")
    for flag in ("dogs_or_cats", "plans_final", "euthanized"):
        if not isinstance(a.get(flag), bool):
            raise InputError(f"{flag} must be true or false")
    sites = a.get("sites")
    if not isinstance(sites, list) or not sites:
        raise InputError("sites must list every performance site with animal work")

    def item(key, src, where="VAS", text=vas, qs=None):
        qs = quotes_for(el, key) if qs is None else qs
        locs = located(qs, text, where, key)
        rows.append((key, "ADDRESSED" if locs else "MISSING", "; ".join(locs) or src))

    g400 = f"G.400 Vertebrate Animals ({FORMS})"
    item("procedures", g400)
    for k in ("species", "strains", "ages", "sex"):
        item(k, g400)
    nums = el.get("numbers", {})
    if not isinstance(nums, dict):
        raise InputError("elements.numbers must map each species to quotes")
    for s in species:
        item(f"numbers:{s}", g400, qs=listed(nums, s, "numbers"))
    if a["dogs_or_cats"]:
        item("dog_cat_source", g400)
    else:
        rows.append(("dog_cat_source", "N/A", "no dogs or cats"))
    item("species_justification", g400)
    item("alternatives", g400)
    item("pain_distress", g400)
    by_site = el.get("sites", {})
    if not isinstance(by_site, dict):
        raise InputError("elements.sites must map each site to quotes")
    for s in sites:
        item(f"site:{s}", g400, qs=listed(by_site, s, "sites"))
    if a["plans_final"]:
        rows.append(("timing", "N/A", "plans for animal use are final"))
    else:
        item("timing", g400)

    # G.210 PHS 398 Cover Page Supplement: answers, not attachment text
    g210 = f"G.210 Cover Page Supplement ({FORMS})"
    if not a["euthanized"]:
        if a.get("avma_consistent") is not None:
            raise InputError("avma_consistent is only answered when animals are euthanized")
        rows.append(("euthanasia", "N/A", "no animals euthanized"))
    else:
        avma = a.get("avma_consistent")
        if not isinstance(avma, bool):
            raise InputError("euthanized is true, so avma_consistent must be true or false")
        just = a.get("euthanasia_justification", "")
        if not isinstance(just, str):
            raise InputError("euthanasia_justification must be text")
        if avma:
            rows.append(("euthanasia", "ADDRESSED", "method consistent with AVMA guidelines"))
        elif not just.strip():
            rows.append(("euthanasia", "MISSING", f"not AVMA-consistent: method and justification required, {g210}"))
        elif len(just) > EUTH_LIMIT:
            rows.append(("euthanasia", "MISSING", f"justification is {len(just)} characters; limit {EUTH_LIMIT}, {g210}"))
        else:
            rows.append(("euthanasia", "ADDRESSED", f"justification given, {len(just)}/{EUTH_LIMIT} characters"))

    # NCI-only: abstract sentences requested from the 2026-10-05 deadline
    ic, due = a.get("ic"), a.get("due_date")
    try:
        due_d = datetime.date.fromisoformat(due) if due else None
    except (TypeError, ValueError):
        raise InputError("due_date must be YYYY-MM-DD")
    if ic == "NCI" and due_d and due_d >= NCI_FROM:
        if abstract is None:
            raise InputError("NCI application due on or after 2026-10-05: pass the abstract text")
        item("abstract_animal_justification", NCI_BLOG, "abstract", abstract)
        item("abstract_human_validation", NCI_BLOG, "abstract", abstract)
    else:
        for k in ("abstract_animal_justification", "abstract_human_validation"):
            rows.append((k, "N/A", "applies to NCI applications due on or after 2026-10-05"))
    return rows


def main(argv):
    if len(argv) not in (3, 4):
        print(__doc__.strip())
        return 2
    try:
        with open(argv[1], encoding="utf-8") as f:
            answers = json.load(f)
        texts = []
        for p in argv[2:]:
            with open(p, encoding="utf-8") as f:
                texts.append(f.read())
        rows = check(answers, *texts)
    except (OSError, json.JSONDecodeError, UnicodeDecodeError, InputError) as e:
        print(f"error: {e}", file=sys.stderr)
        return 2
    for key, status, detail in rows:
        print(f"{status:<10} {key:<30} {detail}")
    missing = [k for k, s, _ in rows if s == "MISSING"]
    print(f"\n{len(missing)} missing" + (": " + ", ".join(missing) if missing else ""))
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
VA_CHECK_PY
  ) || exit 1
  python3 va_check.py >/dev/null
  if [ $? -eq 2 ]; then echo "va_check.py ready"; else echo "va_check.py did not run" >&2; exit 1; fi
fi
```

Run with no arguments, it prints its usage and exits 2.

## Record what the application says

Read the applicant's Vertebrate Animals attachment and abstract, as plain text exported from
the PDF or the word processor. For each element, copy the sentence or phrase that addresses it,
**verbatim**, into an answers file. Leave the list empty when nothing in the text addresses it.
Don't paraphrase, and don't fill a gap with something plausible: the checker refuses any quote
it can't find in the text.

The flags come from the application's own form answers: `dogs_or_cats` and `species` from the
procedures, `plans_final` from whether animal use is finalised, `euthanized`, `avma_consistent`
and `euthanasia_justification` from the G.210 Cover Page Supplement, `ic` and `due_date` from
the NOFO and the submission. `sites` lists every performance site where animal work happens.

```json
{
  "species": ["mouse"],
  "dogs_or_cats": false,
  "plans_final": true,
  "sites": ["Example University"],
  "euthanized": true,
  "avma_consistent": true,
  "euthanasia_justification": "",
  "ic": "NCI",
  "due_date": "2026-10-05",
  "elements": {
    "procedures": ["…verbatim…"], "species": ["…"], "strains": ["…"], "ages": ["…"], "sex": [],
    "numbers": {"mouse": ["…"]},
    "species_justification": ["…"], "alternatives": ["…"], "pain_distress": ["…"],
    "sites": {"Example University": ["…"]},
    "abstract_animal_justification": ["…"], "abstract_human_validation": ["…"]
  }
}
```

Then run it:

```text
python3 va_check.py answers.json vas.txt abstract.txt
```

The abstract is needed only for NCI applications due on or after 2026-10-05. The checker
prints one line per element (`ADDRESSED` with each quote's line, `MISSING` with the
requirement's source, or `N/A` with the reason) and exits with:

- **0** when every applicable element is addressed;
- **1** when something is missing;
- **2** when the answers are malformed or a quote isn't in the text.

How it decides, so you can check it:

- **Quotes must be verbatim.** Whitespace and line breaks are collapsed, because exported PDF
  text wraps. Case, punctuation and spelling must match.
- **Numbers are per species.** Every species in `species` needs its own `numbers` entry.
- **Sites are per site.** Every site in `sites` needs its own entry.
- **Conditional elements.** `dog_cat_source` applies only when `dogs_or_cats` is true, and
  `timing` only when `plans_final` is false.
- **Euthanasia.** A No to AVMA consistency needs a non-empty justification of at most 1,000
  characters, counted as Python counts them.
- **The NCI items** apply when `ic` is `NCI` and `due_date` is on or after 2026-10-05.

The output lists gaps in NIH's terms, with each source, for the applicant to fill in their own
words.

## Try it

**Data.** A synthetic Vertebrate Animals section and abstract, written for this test, with five
deliberate gaps:

- the sex of the animals is never stated;
- there is no reason given why alternatives won't do;
- a second performance site is listed but its animal work is never described;
- the euthanasia method is not AVMA-consistent and has no justification;
- the NCI human-validation sentence is missing from the abstract.

Nothing is fetched, so `datasets:` is empty.

**Run.** The block writes the checker, the texts and the answers into a fresh temporary
directory, then checks every result exactly.

```bash
d=$(mktemp -d) || exit 1
cd "$d" || exit 1
cat > va_check.py <<'VA_CHECK_PY'
"""Check that an NIH application addresses each Vertebrate Animals element.

It never writes or grades text. You (or an agent reading the application) record, per
element, verbatim quotes from the applicant's own text; this script confirms each quote
is really in that text, applies NIH's conditional rules, and lists what is missing.

  python3 va_check.py answers.json vas.txt [abstract.txt]

Exit 0: every required element addressed. 1: something missing. 2: bad input.
"""
import datetime, json, re, sys

FORMS = "NIH FORMS-I application guide, Last Revised December 2025"
NCI_BLOG = "NCI Director's request, NCI Bottom Line blog, 2026-08-04"
NCI_FROM = datetime.date(2026, 10, 5)
EUTH_LIMIT = 1000  # characters, G.210 Cover Page Supplement


class InputError(Exception):
    pass


def norm(s):
    return re.sub(r"\s+", " ", s).strip()


def find(quote, text):
    """1-based line where the quote starts, or None. Whitespace and line breaks are
    collapsed on both sides, because PDF text wraps; nothing else is forgiven."""
    q, flat = norm(quote), norm(text)
    if len(q) < 3:
        raise InputError(f"quote too short to locate: {quote!r}")
    pos = flat.find(q)
    if pos < 0:
        return None
    # map the flat offset back to a line of the original text
    seen = 0
    for n, line in enumerate(text.splitlines(), 1):
        seen += len(norm(line)) + (1 if norm(line) else 0)
        if seen > pos:
            return n
    return len(text.splitlines())


def quotes_for(el, key):
    v = el.get(key, [])
    if not isinstance(v, list) or not all(isinstance(q, str) for q in v):
        raise InputError(f"elements.{key} must be a list of quotes")
    return v


def located(qs, text, where, key):
    out = []
    for q in qs:
        line = find(q, text)
        if line is None:
            raise InputError(f"{key}: quote not found verbatim in {where}: {q!r}")
        out.append(f"{where} L{line}: \"{norm(q)[:70]}\"")
    return out


def listed(d, name, key):
    v = d.get(name, [])
    if not isinstance(v, list) or not all(isinstance(q, str) for q in v):
        raise InputError(f"elements.{key}[{name!r}] must be a list of quotes")
    return v


def check(a, vas, abstract=None):
    """Return [(element, status, detail)], status in ADDRESSED / MISSING / N/A."""
    if not isinstance(a, dict) or not isinstance(a.get("elements"), dict):
        raise InputError("answers must be an object with an 'elements' object")
    el, rows = a["elements"], []
    species = a.get("species")
    if not isinstance(species, list) or not species or not all(isinstance(s, str) and s.strip() for s in species):
        raise InputError("species must be a non-empty list of names")
    for flag in ("dogs_or_cats", "plans_final", "euthanized"):
        if not isinstance(a.get(flag), bool):
            raise InputError(f"{flag} must be true or false")
    sites = a.get("sites")
    if not isinstance(sites, list) or not sites:
        raise InputError("sites must list every performance site with animal work")

    def item(key, src, where="VAS", text=vas, qs=None):
        qs = quotes_for(el, key) if qs is None else qs
        locs = located(qs, text, where, key)
        rows.append((key, "ADDRESSED" if locs else "MISSING", "; ".join(locs) or src))

    g400 = f"G.400 Vertebrate Animals ({FORMS})"
    item("procedures", g400)
    for k in ("species", "strains", "ages", "sex"):
        item(k, g400)
    nums = el.get("numbers", {})
    if not isinstance(nums, dict):
        raise InputError("elements.numbers must map each species to quotes")
    for s in species:
        item(f"numbers:{s}", g400, qs=listed(nums, s, "numbers"))
    if a["dogs_or_cats"]:
        item("dog_cat_source", g400)
    else:
        rows.append(("dog_cat_source", "N/A", "no dogs or cats"))
    item("species_justification", g400)
    item("alternatives", g400)
    item("pain_distress", g400)
    by_site = el.get("sites", {})
    if not isinstance(by_site, dict):
        raise InputError("elements.sites must map each site to quotes")
    for s in sites:
        item(f"site:{s}", g400, qs=listed(by_site, s, "sites"))
    if a["plans_final"]:
        rows.append(("timing", "N/A", "plans for animal use are final"))
    else:
        item("timing", g400)

    # G.210 PHS 398 Cover Page Supplement: answers, not attachment text
    g210 = f"G.210 Cover Page Supplement ({FORMS})"
    if not a["euthanized"]:
        if a.get("avma_consistent") is not None:
            raise InputError("avma_consistent is only answered when animals are euthanized")
        rows.append(("euthanasia", "N/A", "no animals euthanized"))
    else:
        avma = a.get("avma_consistent")
        if not isinstance(avma, bool):
            raise InputError("euthanized is true, so avma_consistent must be true or false")
        just = a.get("euthanasia_justification", "")
        if not isinstance(just, str):
            raise InputError("euthanasia_justification must be text")
        if avma:
            rows.append(("euthanasia", "ADDRESSED", "method consistent with AVMA guidelines"))
        elif not just.strip():
            rows.append(("euthanasia", "MISSING", f"not AVMA-consistent: method and justification required, {g210}"))
        elif len(just) > EUTH_LIMIT:
            rows.append(("euthanasia", "MISSING", f"justification is {len(just)} characters; limit {EUTH_LIMIT}, {g210}"))
        else:
            rows.append(("euthanasia", "ADDRESSED", f"justification given, {len(just)}/{EUTH_LIMIT} characters"))

    # NCI-only: abstract sentences requested from the 2026-10-05 deadline
    ic, due = a.get("ic"), a.get("due_date")
    try:
        due_d = datetime.date.fromisoformat(due) if due else None
    except (TypeError, ValueError):
        raise InputError("due_date must be YYYY-MM-DD")
    if ic == "NCI" and due_d and due_d >= NCI_FROM:
        if abstract is None:
            raise InputError("NCI application due on or after 2026-10-05: pass the abstract text")
        item("abstract_animal_justification", NCI_BLOG, "abstract", abstract)
        item("abstract_human_validation", NCI_BLOG, "abstract", abstract)
    else:
        for k in ("abstract_animal_justification", "abstract_human_validation"):
            rows.append((k, "N/A", "applies to NCI applications due on or after 2026-10-05"))
    return rows


def main(argv):
    if len(argv) not in (3, 4):
        print(__doc__.strip())
        return 2
    try:
        with open(argv[1], encoding="utf-8") as f:
            answers = json.load(f)
        texts = []
        for p in argv[2:]:
            with open(p, encoding="utf-8") as f:
                texts.append(f.read())
        rows = check(answers, *texts)
    except (OSError, json.JSONDecodeError, UnicodeDecodeError, InputError) as e:
        print(f"error: {e}", file=sys.stderr)
        return 2
    for key, status, detail in rows:
        print(f"{status:<10} {key:<30} {detail}")
    missing = [k for k, s, _ in rows if s == "MISSING"]
    print(f"\n{len(missing)} missing" + (": " + ", ".join(missing) if missing else ""))
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
VA_CHECK_PY
cat > vas.txt <<'VAS_TXT'
Vertebrate Animals

1. Description of Procedures. Aim 2 uses C57BL/6J mice obtained from The Jackson
Laboratory, aged 8-12 weeks at enrollment. A total of 240 mice will be used over
five years. Mice receive a subcutaneous tumor implant in the right flank and are
imaged by bioluminescence twice weekly for up to 28 days.

2. Justifications. The mouse is appropriate because the tumor-immune interactions
studied in Aim 2 require an intact immune system and syngeneic tumor lines.

3. Minimization of Pain and Distress. Buprenorphine SR (1 mg/kg) is given before
implantation. Animals are monitored daily and euthanized when tumors reach 2,000
mm3 or at 20% weight loss.

All procedures will be performed in the Example University vivarium.
VAS_TXT
cat > abstract.txt <<'ABSTRACT_TXT'
Tumor-associated macrophages shape response to checkpoint blockade. We will define
how macrophage metabolism limits T-cell infiltration. Animal models are necessary
because tumor-immune interactions require an intact immune system, which organoid
co-cultures do not yet reproduce.
ABSTRACT_TXT
cat > answers.json <<'ANSWERS_JSON'
{
  "species": ["mouse"],
  "dogs_or_cats": false,
  "plans_final": true,
  "sites": ["Example University", "Partner Institute"],
  "euthanized": true,
  "avma_consistent": false,
  "euthanasia_justification": "",
  "ic": "NCI",
  "due_date": "2026-10-05",
  "elements": {
    "procedures": ["Mice receive a subcutaneous tumor implant in the right flank"],
    "species": ["C57BL/6J mice"],
    "strains": ["C57BL/6J"],
    "ages": ["aged 8-12 weeks at enrollment"],
    "sex": [],
    "numbers": {"mouse": ["A total of 240 mice will be used over five years"]},
    "species_justification": ["The mouse is appropriate because the tumor-immune interactions studied in Aim 2 require an intact immune system"],
    "alternatives": [],
    "pain_distress": ["Buprenorphine SR (1 mg/kg) is given before implantation", "euthanized when tumors reach 2,000 mm3 or at 20% weight loss"],
    "sites": {"Example University": ["All procedures will be performed in the Example University vivarium"], "Partner Institute": []},
    "abstract_animal_justification": ["Animal models are necessary because tumor-immune interactions require an intact immune system"],
    "abstract_human_validation": []
  }
}
ANSWERS_JSON
cat > checks.py <<'CHECKS_PY'
import copy, json, subprocess, sys
import va_check as v

vas, abstract = open("vas.txt").read(), open("abstract.txt").read()
a = json.load(open("answers.json"))

got = {k: s for k, s, _ in v.check(a, vas, abstract)}
want = {
    "procedures": "ADDRESSED", "species": "ADDRESSED", "strains": "ADDRESSED",
    "ages": "ADDRESSED", "sex": "MISSING", "numbers:mouse": "ADDRESSED",
    "dog_cat_source": "N/A", "species_justification": "ADDRESSED",
    "alternatives": "MISSING", "pain_distress": "ADDRESSED",
    "site:Example University": "ADDRESSED", "site:Partner Institute": "MISSING",
    "timing": "N/A", "euthanasia": "MISSING",
    "abstract_animal_justification": "ADDRESSED", "abstract_human_validation": "MISSING",
}
if got != want:
    sys.exit(f"FAIL gaps fixture:\n got  {got}\n want {want}")
print("ok   gaps fixture: 5 missing (sex, alternatives, Partner Institute, euthanasia, NCI validation plan)")

# a quote that a line wrap splits is still found; its line is where it starts
rows = {k: d for k, s, d in v.check(a, vas, abstract)}
lines = {"pain_distress": "VAS L12", "procedures": "VAS L5", "species": "VAS L3",
         "site:Example University": "VAS L15", "abstract_animal_justification": "abstract L2"}
for k, want_line in lines.items():
    if not rows[k].startswith(want_line + ":") and f"; {want_line}:" not in rows[k]:
        sys.exit(f"FAIL {k} located at {rows[k][:20]!r}, want {want_line}")
print("ok   quotes are located at their first line, including one broken across lines (L12)")

def raises(b, needle, *texts):
    try:
        v.check(b, *texts)
    except v.InputError as e:
        if needle not in str(e):
            sys.exit(f"FAIL wrong refusal: {e}")
        return
    sys.exit(f"FAIL accepted, expected refusal containing {needle!r}")

b = copy.deepcopy(a); b["elements"]["sex"] = ["male and female mice in equal numbers"]
raises(b, "quote not found verbatim in VAS", vas, abstract)
print("ok   an invented quote is refused (the text never says the sex)")

b = copy.deepcopy(a); b["elements"]["species"] = ["c57bl/6j mice"]
raises(b, "not found verbatim", vas, abstract)
print("ok   matching is case-sensitive: only whitespace is forgiven")

b = copy.deepcopy(a); b["euthanasia_justification"] = "x" * 1001
if dict((k, d) for k, s, d in v.check(b, vas, abstract))["euthanasia"].find("1001 characters") < 0:
    sys.exit("FAIL 1001-character justification not flagged")
b["euthanasia_justification"] = "x" * 1000
if dict((k, s) for k, s, _ in v.check(b, vas, abstract))["euthanasia"] != "ADDRESSED":
    sys.exit("FAIL 1000-character justification refused")
print("ok   euthanasia justification: 1000 characters passes, 1001 is flagged")

b = copy.deepcopy(a); b["avma_consistent"] = None
raises(b, "avma_consistent must be true or false", vas, abstract)
b = copy.deepcopy(a); b["euthanized"] = False
raises(b, "only answered when animals are euthanized", vas, abstract)
print("ok   euthanasia answers must be consistent with each other")

b = copy.deepcopy(a); b["dogs_or_cats"] = True
if dict((k, s) for k, s, _ in v.check(b, vas, abstract))["dog_cat_source"] != "MISSING":
    sys.exit("FAIL dogs/cats without a source not flagged")
b = copy.deepcopy(a); b["plans_final"] = False
if dict((k, s) for k, s, _ in v.check(b, vas, abstract))["timing"] != "MISSING":
    sys.exit("FAIL indefinite plans without timing not flagged")
print("ok   conditional elements: dog/cat source and timing appear only when they apply")

b = copy.deepcopy(a); b["species"] = ["mouse", "rat"]
if dict((k, s) for k, s, _ in v.check(b, vas, abstract))["numbers:rat"] != "MISSING":
    sys.exit("FAIL second species without a number not flagged")
print("ok   numbers are required for every species named")

for ic, due in (("NIAID", "2026-10-05"), ("NCI", "2026-10-04")):
    b = copy.deepcopy(a); b["ic"], b["due_date"] = ic, due
    st = dict((k, s) for k, s, _ in v.check(b, vas))
    if st["abstract_human_validation"] != "N/A" or st["abstract_animal_justification"] != "N/A":
        sys.exit(f"FAIL NCI abstract check applied to {ic} due {due}")
raises(a, "pass the abstract text", vas)
print("ok   NCI abstract sentences apply to NCI from 2026-10-05 only, and need the abstract")

for bad, needle in ((dict(a, species=[]), "species must be"), (dict(a, sites=[]), "sites must"),
                    (dict(a, due_date="5 Oct 2026"), "YYYY-MM-DD")):
    raises(bad, needle, vas, abstract)
b = copy.deepcopy(a); b["elements"]["numbers"] = {"mouse": "240 mice"}
raises(b, "must be a list of quotes", vas, abstract)
print("ok   malformed answers are refused, never read as missing")

full = copy.deepcopy(a)
full["sites"] = ["Example University"]
vas_full = vas + "\nBoth sexes are used in equal numbers. In vitro and computational models cannot\nreproduce an intact tumor immune microenvironment.\n"
abs_full = abstract + "Key findings will be validated in patient-derived organoids.\n"
full["elements"]["sex"] = ["Both sexes are used in equal numbers"]
full["elements"]["alternatives"] = ["In vitro and computational models cannot reproduce an intact tumor immune microenvironment"]
full["avma_consistent"], full["euthanasia_justification"] = True, ""
full["elements"]["abstract_human_validation"] = ["validated in patient-derived organoids"]
for p, t in (("vas_full.txt", vas_full), ("abstract_full.txt", abs_full), ("full.json", json.dumps(full))):
    with open(p, "x") as f:
        f.write(t)

codes = {}
for name, args in (("gaps", ["answers.json", "vas.txt", "abstract.txt"]),
                   ("complete", ["full.json", "vas_full.txt", "abstract_full.txt"]),
                   ("bad", ["answers.json", "vas.txt"])):
    r = subprocess.run([sys.executable, "-I", "va_check.py", *args], capture_output=True, text=True)
    codes[name] = r.returncode
if codes != {"gaps": 1, "complete": 0, "bad": 2}:
    sys.exit(f"FAIL exit codes {codes}")
print("ok   exit codes: 1 with gaps, 0 when complete, 2 on bad input")
print("all checks passed")
CHECKS_PY
python3 checks.py
```

**Expect.** All of these hold on every run. Nothing here depends on the network or on NIH's
pages:

```
ok   gaps fixture: 5 missing (sex, alternatives, Partner Institute, euthanasia, NCI validation plan)
ok   quotes are located at their first line, including one broken across lines (L12)
ok   an invented quote is refused (the text never says the sex)
ok   matching is case-sensitive: only whitespace is forgiven
ok   euthanasia justification: 1000 characters passes, 1001 is flagged
ok   euthanasia answers must be consistent with each other
ok   conditional elements: dog/cat source and timing appear only when they apply
ok   numbers are required for every species named
ok   NCI abstract sentences apply to NCI from 2026-10-05 only, and need the abstract
ok   malformed answers are refused, never read as missing
ok   exit codes: 1 with gaps, 0 when complete, 2 on bad input
all checks passed
```

Each guard in the checker was broken in turn, 17 breaks in all, and each makes this block fail.
The breaks include accepting a quote that isn't in the text, matching case-insensitively, an
off-by-one on the 1,000-character limit, applying the NCI items to other institutes, checking
only the first species or site, and reporting the wrong line.

## Sources

`grants.nih.gov` and `olaw.nih.gov` serve a challenge page to scripted clients, so the NIH
pages were read through Internet Archive snapshots; the dates are below. Read 2026-12-14.

- **G.400 PHS 398 Research Plan Form**, Vertebrate Animals. NIH FORMS-I application guide, Last
  Revised December 2025.
  [Page](https://grants.nih.gov/grants/how-to-apply-application-guide/forms-i/general/g.400-phs-398-research-plan-form.htm) ·
  [snapshot 2026-10-19](https://web.archive.org/web/20261019190930/https://grants.nih.gov/grants/how-to-apply-application-guide/forms-i/general/g.400-phs-398-research-plan-form.htm)
- **G.210 PHS 398 Cover Page Supplement Form**, Vertebrate Animals Section (euthanasia). Same
  guide, Last Revised December 2025.
  [Page](https://grants.nih.gov/grants/how-to-apply-application-guide/forms-i/general/g.210-phs-398-cover-page-supplement-form.htm) ·
  [snapshot 2026-05-14](https://web.archive.org/web/20260514011341/https://grants.nih.gov/grants/how-to-apply-application-guide/forms-i/general/g.210-phs-398-cover-page-supplement-form.htm)
- **G.220 R&R Other Project Information Form**: the "Are Vertebrate Animals Used?" question, and
  the Project Summary/Abstract limit. Same guide, Last Revised December 2025.
  [Page](https://grants.nih.gov/grants/how-to-apply-application-guide/forms-i/general/g.220-r&r-other-project-information-form.htm) ·
  [snapshot 2026-10-09](https://web.archive.org/web/20261009085249/https://grants.nih.gov/grants/how-to-apply-application-guide/forms-i/general/g.220-r&r-other-project-information-form.htm)
- **NIH Grants Policy Statement 4.1.1, Animal Welfare Requirements**, revised March 2026.
  [Page](https://grants.nih.gov/grants/policy/nihgps/HTML5/section_4/4.1.1_animal_welfare_requirements.htm) ·
  [snapshot 2026-10-08](https://web.archive.org/web/20261008190453/https://grants.nih.gov/grants/policy/nihgps/HTML5/section_4/4.1.1_animal_welfare_requirements.htm)
- **OLAW, Worksheet for Applications Involving Animals**, v6/22/2017.
  [PDF](https://grants.nih.gov/grants/olaw/VASchecklist.pdf) ·
  [snapshot 2026-08-31](https://web.archive.org/web/20260831144256/https://grants.nih.gov/grants/olaw/vaschecklist.pdf)
- **NCI Bottom Line blog**, "Guidance on Applications for Studies with Animal Models", NCI
  Director Dr. Anthony Letai, 2026-08-04, read live.
  [Page](https://www.cancer.gov/grants-training/nci-bottom-line-blog/2026/guidance-animal-models)
- [PHS Policy on Humane Care and Use of Laboratory Animals](https://olaw.nih.gov/policies-laws/phs-policy.htm)
  is the policy behind all of the above. GPS 4.1.1 summarises what it requires of an
  application.

NIH and NCI pages are US Government works and not subject to domestic copyright. NCI asks that
reproduced material credit the National Cancer Institute and link to the original, as above.
The requirement wording is quoted because it is the requirement; the rest of this page is
original.
