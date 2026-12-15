---
name: nih-vertebrate-animals
description: Check an NIH application's Vertebrate Animals section, euthanasia answers and, for NCI animal-model applications from the 2026-10-05 deadline, the abstract sentences, against NIH's own instructions. Each element is confirmed with a verbatim quote from your text or listed as missing. Nothing is written or graded for you. Covers the FORMS-I research plan (G.400) and Cover Page Supplement (G.210).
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
Vertebrate Animals section that addresses each of NIH's criteria. It also answers "Are vertebrate
animals euthanized?" on the Cover Page Supplement and, only after a Yes there, whether the method
is consistent with AVMA guidelines. From the **2026-10-05** deadline, NCI also asks for a sentence
or two in the abstract on each of two points.

This skill lists those requirements with their sources. It then checks your own text against
them: for every element, either a verbatim quote from what you wrote is supplied and found, or
the element is listed as missing. It writes nothing for you.

> **What `ADDRESSED` means.** Only that a quote from the applicant's text was supplied for the
> element and is really in the text. A program can't tell whether a quote covers the element,
> so the person checking confirms that it does. The checker prints this line above its results.
> Whether a statement is *good enough* is for you, your IACUC and the reviewers to judge.

## What NIH requires

Quoted from NIH's instructions, because the wording is the requirement. Everything else on
this page is ours.

**Vertebrate Animals attachment, G.400 PHS 398 Research Plan** (FORMS-I application guide,
Last Revised December 2025). It is required "if you answered 'Yes' to the question 'Are
Vertebrate Animals Used?'" on G.220, and must be attached "as a PDF file". In a multi-project
application it is "optional unless specifically requested in the NOFO" for the Overall
Component, and required in each other component that answered Yes. "If live vertebrate animals
are involved in the project, address each of the following criteria":

| id | requirement, as NIH words it |
|---|---|
| `procedures` | "Provide a concise description of the proposed procedures to be used that involve live vertebrate animals … The description must include sufficient detail to allow evaluation of the procedures." |
| `species:<s>`, `strain:<s>`, `age:<s>`, `sex:<s>`, `number:<s>` | "Identify the species, strains, ages, sex, and total numbers of animals by species, to be used in the proposed work." Each listed species needs its own quotes. |
| `dog_cat_source:<s>` | "If dogs or cats are proposed, provide the source of the animals." Checked for each dog or cat species. The checker recognises common and scientific names (dog, canine, beagle, *Canis lupus familiaris*; cat, feline, *Felis catus*) and refuses a species list that names one without marking it. |
| `justification:<s>` | "Provide justification that the species are appropriate for the proposed research." Quoted for each species. |
| `alternatives` | "Explain why the research goals cannot be accomplished using an alternative model (e.g. computational, human, invertebrate, in vitro)." |
| `pain_distress` | "Describe the interventions including analgesia, anesthesia, sedation, palliative care and humane endpoints that will be used to minimize discomfort, distress, pain, and injury." |

"Each of the criteria must be addressed. Failure to adequately address the criteria may
negatively affect the application's impact score." The same section adds two things you
"should also" do:

| id | requirement |
|---|---|
| `site:<name>` | "Identify all project performance (or collaborating) sites and describe the proposed research activities with vertebrate animals that will be conducted at those sites." |
| `timing` | "Explain when and how animals are expected to be used if plans for the use of animals have not been finalized." |

OLAW's worksheet (v6/22/2017) puts the site point more firmly: "The proposed work involving
live vertebrate animals should be described for every performance site." Its checklist asks
"If more than one performance site is planned, are descriptions of animal use addressing the
required criteria provided for each site?" The checker confirms there is a quoted description
for each site, and refuses a quote that only names the site (it must run to at least five
words). Whether each description covers every criterion is a judgement it leaves to you.

**When plans are not final.** G.220: "If animal involvement is anticipated within the period of
award but plans are indefinite, check 'Yes.'" The applicant "must also provide an explanation
and anticipated timing of animal use" in the attachment. GPS 4.1.1 adds what follows an award:
"prior to conducting any animal activities the recipient must submit to the NIH awarding IC for
prior approval the detailed information about the use of animals as required in the Research
Plan of the application". In that case the checker accepts unknown species and sites and
requires two separate quotes: `timing_explanation` (how animals are expected to be used) and
`timing_when` (when). Only Research Plan details that aren't yet given are reported as
`DEFERRED`, not `MISSING`: procedures, the per-species items, alternatives, pain and distress,
and sites. When no species is known yet, it notes that dog or cat sourcing will apply if those
species are used. The euthanasia answers and the NCI abstract items still apply in full.

**Euthanasia, G.210 PHS 398 Cover Page Supplement** (same guide). These are form answers, not
part of the attachment:

| id | requirement |
|---|---|
| `euthanasia`, `avma_consistent` | "Are vertebrate animals euthanized?" Yes or No, and a No is a valid answer. Only after a Yes: "Is method consistent with American Veterinary Medical Association (AVMA) guidelines?" If Yes to that, "skip this question" (the text field). |
| `euthanasia_method`, `euthanasia_justification`, `euthanasia_text` | After a No on AVMA: "you must describe (in 1000 characters or fewer) the method of euthanasia and provide a scientific justification for its use. This justification will be reviewed by Office of Laboratory Animal Welfare (OLAW)." The checker requires the method and the justification as two different quotes from the field, and the field to be at most 1,000 characters. |

In a multi-project application: "If vertebrate animals will be euthanized in any Component, then
you must answer 'Yes'" for the Overall Component. An Overall No while another component reports
euthanasia (`euthanized_any_component`) is listed as a problem to fix.

The questions sit on the Cover Page Supplement, so a description of euthanasia in the
attachment doesn't answer them.

## What NCI additionally asks, from the 2026-10-05 deadline

NCI's Director asked for two additions in the **abstract** (Project Summary), starting with the
2026-10-05 deadline, for "applications ... that include the use of animal models" and "when
grant proposals contain animal experiments". This is a request published on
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
The checker applies the NCI items only to NCI applications due on or after 2026-10-05 that you
mark `animal_models: true`. Deciding that is a judgement for you. For example, a project whose
only animal activity is custom antibody production counts as vertebrate animal use under G.220,
but it isn't plainly the "animal models" and "animal experiments" the post describes. The checker
treats a missing institute or due date as an input error, not as N/A. It reads `NCI`, `nci` or
`National Cancer Institute` as NCI, and refuses an institute string it doesn't recognise.

For `abstract_animal_justification` the checker records only that a sentence justifying the
animal model was quoted. It doesn't judge whether that sentence argues why alternatives are
inferior, which is what the post asks for.

## What a gap costs

The sources describe consequences in these words, and nothing stronger:

- NIH Grants Policy Statement 4.1.1 (revised March 2026): "Applications from organizations
  proposing the use of animals are incomplete if they do not thoroughly address the use of
  vertebrate animals required in the Research Plan of the application."
- OLAW worksheet: review staff perform "an administrative review checking that all criteria
  are addressed". "An application will be rated UNACCEPTABLE if all required items are not
  addressed adequately or found inappropriate." Program staff "obtains additional information
  or clarification to resolve concerns for any application found to be UNACCEPTABLE if it is to
  be recommended for funding".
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
- **Check the Assurance and IACUC answers.** These are G.220 form fields, outside the
  attachment: "Is the IACUC review Pending?" (check Yes "even if the IACUC review/approval
  process has not started"), the "IACUC Approval Date" ("Leave blank if IACUC approval is
  pending"; "not required at the time of submission"), and the "Animal Welfare Assurance Number"
  ("Enter 'None' if the applicant organization does not have" one). GPS 4.1.1.2: "Verification
  of IACUC approval may be filed at any time before award in accord with Just-in-Time
  procedures, unless required earlier by the IC", and approval must date from "not more than
  three years prior to the budget period start date".

## Before you start

- **Which form.** This checks the research form, G.400. Career development (G.410), training
  (G.420) and fellowship applications use their own forms and differ. G.220 says trainees
  "may not design or conduct independent vertebrate animal research" without an Assurance and
  IACUC approval.
- **Custom antibodies count.** G.220: "the generation of custom antibodies constitutes an
  activity involving vertebrate animals." So does obtaining or euthanizing animals for tissue
  (OLAW worksheet).
- **The abstract has a 30-line limit.** G.220: "A summary that exceeds the 30-line limit will
  be flagged as an error by the Agency upon submission." NCI's sentences count toward it.
  The checker reads text, not the PDF, so it can't count lines; check the rendered PDF.
- **The attachment isn't overflow space.** G.400: "Do not use this attachment to circumvent
  the page limits of the Research Strategy."
- **Dogs and cats have a sourcing rule as well as a disclosure rule.** GPS 4.1.1: "NIH funds may
  not be used to procure or support the use of dogs from Class B dealers. Dogs used in
  NIH-supported research may only be from USDA Class A dealers or other approved legal
  sources." For cats: "The procurement of cats may only be from USDA Class A dealers or other
  approved legal sources."

## Set up the checker

Plain Python, standard library only. This writes `va_check.py` in the current directory, and
refuses if a file of that name is already there.

```bash
if [ -e va_check.py ]; then
  echo "va_check.py already exists here; not overwriting it" >&2
else
  (set -o noclobber; cat > va_check.py <<'VA_CHECK_PY'
"""Check that an NIH application has a quote for each Vertebrate Animals element.

It never writes or grades text. You (or an agent reading the application) record, per
element, verbatim quotes from the applicant's own text. This script confirms each quote is
really in that text, applies NIH's conditional rules, and lists what has no quote.

ADDRESSED means only that a quote from the applicant's text was supplied for the element.
Whether the quote actually covers the element is for the person to confirm.

  python3 va_check.py answers.json vas.txt [abstract.txt]

Exit 0: nothing to fix. 1: something missing or not called for. 2: bad input.
"""
import datetime, json, re, sys

FORMS = "NIH FORMS-I application guide, Last Revised December 2025"
G400 = f"G.400 Vertebrate Animals ({FORMS})"
G210 = f"G.210 Cover Page Supplement ({FORMS})"
NCI_BLOG = "NCI Director's request, NCI Bottom Line blog, 2026-08-04"
NCI_FROM = datetime.date(2026, 10, 5)
EUTH_LIMIT = 1000  # characters in the G.210 text field
MEANING = ("ADDRESSED means a quote from the applicant's text was supplied for the element; "
           "the person confirms it covers it.")
DOG_CAT = re.compile(r"\b(dogs?|canines?|canis|beagles?|pupp(?:y|ies)|cats?|felines?|felis|kittens?)\b", re.I)
# Institutes and centers (acronyms), plus NCI's full name; anything else is an input error.
ICS = {"NCI", "NEI", "NHLBI", "NHGRI", "NIA", "NIAAA", "NIAID", "NIAMS", "NIBIB", "NICHD",
       "NIDCD", "NIDCR", "NIDDK", "NIDA", "NIEHS", "NIGMS", "NIMH", "NIMHD", "NINDS", "NINR",
       "NLM", "NCCIH", "NCATS", "FIC", "OD"}
PER_SPECIES = ("species", "strain", "age", "sex", "number", "justification")
# Quotes that may legitimately serve several elements of the same species: one sentence
# often states its strain, age, sex and number together. Every other quote serves one
# element only.
SHAREABLE = {"species", "strain", "age", "sex", "number"}
PROBLEM = ("MISSING", "NOT CALLED FOR")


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
    seen = 0
    for n, line in enumerate(text.splitlines(), 1):
        seen += len(norm(line)) + (1 if norm(line) else 0)
        if seen > pos:
            return n
    return len(text.splitlines())


def quote_list(v, where):
    if not isinstance(v, list) or not all(isinstance(q, str) for q in v):
        raise InputError(f"{where} must be a list of quotes")
    return v


def names(v, where, allow_empty):
    if not isinstance(v, list) or not all(isinstance(s, str) and s.strip() for s in v):
        raise InputError(f"{where} must be a list of non-empty names")
    if not v and not allow_empty:
        raise InputError(f"{where} must not be empty when plans_final is true")
    if len(set(v)) != len(v):
        raise InputError(f"{where} names a value twice")
    return v


def per_name(el, key, keys):
    d = el.get(key, {})
    if not isinstance(d, dict):
        raise InputError(f"elements.{key} must map each name to quotes")
    extra = set(d) - set(keys)
    if extra:
        raise InputError(f"elements.{key} names something not listed: {sorted(extra)}")
    return {k: quote_list(d.get(k, []), f"elements.{key}[{k!r}]") for k in keys}


def flag(a, k):
    if not isinstance(a.get(k), bool):
        raise InputError(f"{k} must be true or false")
    return a[k]


def institute(ic):
    if not isinstance(ic, str) or not ic.strip():
        raise InputError("ic must name the funding institute, e.g. NCI")
    k = norm(ic).upper()
    if k == "NATIONAL CANCER INSTITUTE":
        k = "NCI"
    if k not in ICS:
        raise InputError(f"ic {ic!r} is not a recognised NIH institute acronym (e.g. NCI, NIAID)")
    return k


def check(a, vas, abstract=None):
    """Return [(element, status, detail)].
    status: ADDRESSED / ANSWERED / MISSING / DEFERRED / NOT CALLED FOR / N/A."""
    if not isinstance(a, dict) or not isinstance(a.get("elements"), dict):
        raise InputError("answers must be an object with an 'elements' object")
    el, rows, used = a["elements"], [], {}
    final = flag(a, "plans_final")
    species = names(a.get("species"), "species", allow_empty=not final)
    sites = names(a.get("sites"), "sites", allow_empty=not final)
    dogcat = names(a.get("dog_cat_species", []), "dog_cat_species", allow_empty=True)
    if set(dogcat) - set(species):
        raise InputError("dog_cat_species must be drawn from species")
    unlisted = [s for s in species if DOG_CAT.search(s) and s not in dogcat]
    if unlisted:
        raise InputError(f"species {unlisted} look like dogs or cats: list them in dog_cat_species")
    component = a.get("component", "single")
    if component not in ("single", "overall", "other"):
        raise InputError("component must be single, overall or other")

    def item(key, src, text, qs, where, deferrable=False, kind=None, group=None):
        locs = []
        for q in qs:
            line = find(q, text)
            if line is None:
                raise InputError(f"{key}: quote not found verbatim in {where}: {q!r}")
            k, kind_ = (where, norm(q)), kind or key
            prev = used.get(k)
            shared = prev and prev[1] in SHAREABLE and kind_ in SHAREABLE and prev[2] == group
            if prev and prev[0] != key and not shared:
                raise InputError(f"the same quote is used for {prev[0]} and {key}: {q!r}")
            used.setdefault(k, (key, kind_, group))
            locs.append(f"{where} L{line}: \"{norm(q)[:70]}\"")
        if locs:
            rows.append((key, "ADDRESSED", "; ".join(locs)))
        elif deferrable and not final:
            rows.append((key, "DEFERRED", "plans not final: Research Plan detail for NIH prior approval before animal work (GPS 4.1.1)"))
        else:
            rows.append((key, "MISSING", src))

    vas_needed = component != "overall" or flag(a, "nofo_requires_vas")
    if not vas_needed:
        rows.append(("vas_attachment", "N/A", "Overall Component: optional unless the NOFO requests it (G.400)"))
    else:
        if vas is None:
            raise InputError("the Vertebrate Animals attachment text is required")
        g = lambda k, qs, **kw: item(k, G400, vas, qs, "VAS", **kw)
        q = lambda k: quote_list(el.get(k, []), f"elements.{k}")
        g("procedures", q("procedures"), deferrable=True)
        for part in PER_SPECIES:
            for s, qs in per_name(el, part, species).items():
                g(f"{part}:{s}", qs, deferrable=True, kind=part, group=s)
        for s, qs in per_name(el, "dog_cat_source", dogcat).items():
            g(f"dog_cat_source:{s}", qs, deferrable=True)
        if not species:
            rows.append(("dog_cat_source", "DEFERRED", "species not yet known: if dogs or cats are used, give their source (G.400)"))
        elif not dogcat:
            rows.append(("dog_cat_source", "N/A", "no dogs or cats among the species"))
        g("alternatives", q("alternatives"), deferrable=True)
        g("pain_distress", q("pain_distress"), deferrable=True)
        for s, qs in per_name(el, "sites", sites).items():
            for x in qs:
                if norm(x).lower() == norm(s).lower() or len(norm(x).split()) < 5:
                    raise InputError(f"site {s!r}: quote must describe the animal work there, not just name it: {x!r}")
            g(f"site:{s}", qs, deferrable=True)
        if final:
            rows.append(("timing", "N/A", "plans for animal use are final"))
        else:
            g("timing_explanation", q("timing_explanation"))
            g("timing_when", q("timing_when"))

    # G.210: "Are vertebrate animals euthanized?" is always answered; the AVMA question
    # only after a Yes.
    euth = flag(a, "euthanized")
    avma = a.get("avma_consistent")
    text = a.get("euthanasia_text", "")
    if not isinstance(text, str):
        raise InputError("euthanasia_text must be text")
    method = quote_list(el.get("euthanasia_method", []), "elements.euthanasia_method")
    justif = quote_list(el.get("euthanasia_justification", []), "elements.euthanasia_justification")
    if component == "overall":
        if flag(a, "euthanized_any_component") and not euth:
            rows.append(("euthanasia", "MISSING", f"another component reports euthanasia, so the Overall Component must answer Yes ({G210})"))
    if not euth:
        if avma is not None or text.strip() or method or justif:
            raise InputError("no animals euthanized: leave avma_consistent and the euthanasia text empty")
        if not any(r[0] == "euthanasia" for r in rows):
            rows.append(("euthanasia", "ANSWERED", "answered: No"))
        rows.append(("avma_consistent", "N/A", "asked only after a Yes to euthanasia"))
    elif not isinstance(avma, bool):
        raise InputError("euthanized is true, so avma_consistent must be true or false")
    else:
        rows.append(("euthanasia", "ANSWERED", "answered: Yes"))
        if avma:
            if text.strip() or method or justif:
                rows.append(("avma_consistent", "NOT CALLED FOR", f"method is AVMA-consistent, so G.210 says to skip the text field ({G210})"))
            else:
                rows.append(("avma_consistent", "ANSWERED", "answered: Yes (consistent with AVMA guidelines)"))
        else:
            rows.append(("avma_consistent", "ANSWERED", "answered: No (not consistent with AVMA guidelines)"))
            if {norm(x) for x in method} & {norm(x) for x in justif}:
                raise InputError("the method and the justification must be different quotes")
            if len(text) > EUTH_LIMIT:
                rows.append(("euthanasia_text", "MISSING", f"text is {len(text)} characters; limit {EUTH_LIMIT} ({G210})"))
            item("euthanasia_method", G210, text, method, "G.210 text")
            item("euthanasia_justification", G210, text, justif, "G.210 text")

    # NCI-only: abstract sentences requested from the 2026-10-05 deadline
    ic = institute(a.get("ic"))
    try:
        due_d = datetime.date.fromisoformat(a.get("due_date"))
    except (TypeError, ValueError):
        raise InputError("due_date must be YYYY-MM-DD")
    nci = ("abstract_animal_justification", "abstract_human_validation")
    if ic != "NCI" or due_d < NCI_FROM:
        for k in nci:
            rows.append((k, "N/A", "applies to NCI applications due on or after 2026-10-05"))
    elif not flag(a, "animal_models"):
        for k in nci:
            rows.append((k, "N/A", "no animal models or animal experiments in the research (e.g. custom antibodies only)"))
    else:
        if abstract is None:
            raise InputError("NCI application with animal models due on or after 2026-10-05: pass the abstract text")
        for k in nci:
            item(k, NCI_BLOG, abstract, quote_list(el.get(k, []), f"elements.{k}"), "abstract")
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
    print(MEANING + "\n")
    for key, status, detail in rows:
        print(f"{status:<15} {key:<32} {detail}")
    bad = [k for k, s, _ in rows if s in PROBLEM]
    print(f"\n{len(bad)} to fix" + (": " + ", ".join(bad) if bad else ""))
    return 1 if bad else 0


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

Read the applicant's Vertebrate Animals attachment, the G.210 euthanasia text field, and the
abstract, as plain text exported from the PDF or the word processor. For each element, copy the
sentence or phrase that addresses it, **verbatim**, into an answers file. Leave the list empty
when nothing in the text addresses it. Don't paraphrase, and don't fill a gap with something
plausible: the checker refuses any quote it can't find in the text.

The other fields come from the application's own answers:

- `plans_final`: false when animal use is anticipated but not yet planned (then `species` and
  `sites` may be empty);
- `species`: every species named, and `dog_cat_species`: those that are dogs or cats;
- `sites`: every performance site where animal work happens;
- `euthanized`, `avma_consistent` and `euthanasia_text`: the G.210 answers, the last being the
  exact text of the field;
- `component`: `single`, `overall` or `other`. For `overall`, also `nofo_requires_vas` and
  `euthanized_any_component`;
- `ic` and `due_date`: required. `animal_models`: required for NCI applications due on or after
  2026-10-05.

```json
{
  "plans_final": true,
  "species": ["mouse"],
  "dog_cat_species": [],
  "sites": ["Example University"],
  "euthanized": true,
  "avma_consistent": false,
  "euthanasia_text": "…the G.210 field, verbatim…",
  "component": "single",
  "ic": "NCI",
  "due_date": "2026-10-05",
  "animal_models": true,
  "elements": {
    "procedures": ["…verbatim…"],
    "species": {"mouse": ["…"]}, "strain": {"mouse": ["…"]}, "age": {"mouse": ["…"]},
    "sex": {"mouse": []}, "number": {"mouse": ["…"]}, "justification": {"mouse": ["…"]},
    "dog_cat_source": {},
    "alternatives": ["…"], "pain_distress": ["…"],
    "sites": {"Example University": ["…what is done there…"]},
    "timing_explanation": [], "timing_when": [],
    "euthanasia_method": ["…"], "euthanasia_justification": ["…"],
    "abstract_animal_justification": ["…"], "abstract_human_validation": ["…"]
  }
}
```

Then run it:

```text
python3 va_check.py answers.json vas.txt abstract.txt
```

The abstract is needed only when the NCI items apply. The checker first prints what
`ADDRESSED` means, then one line per element:

- `ADDRESSED`, with each quote's line;
- `ANSWERED`, for a G.210 Yes/No answer;
- `MISSING`, with the requirement's source;
- `DEFERRED`, when plans aren't final and a Research Plan detail isn't given yet;
- `NOT CALLED FOR`, for a euthanasia text after an AVMA-consistent Yes;
- `N/A`, with the reason.

It exits with **0** when nothing is missing or not called for, **1** otherwise, and **2** when
the answers are malformed or a quote isn't in the text.

How it decides, so you can check it:

- **Quotes must be verbatim.** Whitespace and line breaks are collapsed, because exported PDF
  text wraps. Case, punctuation and spelling must match.
- **One quote, one element.** A quote can't serve two different elements. The exception is
  within one species: a single sentence may state its species, strain, age, sex and number.
  The euthanasia method and justification must be different quotes.
- **Per species, per site.** Each species needs its own species, strain, age, sex, number and
  justification quotes, each dog or cat species its own source, and each site a description of
  the work there.
- **Indefinite plans.** With `plans_final: false`, the timing explanation and the timing are
  each required, and Research Plan details not yet given are `DEFERRED`. G.210 and NCI items
  still apply.
- **Euthanasia.** No is an answer, and then there's no AVMA answer and no text. After an
  AVMA-consistent Yes, any text is `NOT CALLED FOR`. After a No, the method and justification
  are each quoted from the field, and the field must be at most 1,000 characters, counted as
  Python counts them.
- **Overall Component.** The attachment's elements are skipped unless `nofo_requires_vas` is
  true. A No to euthanasia is a problem if `euthanized_any_component` is true.
- **NCI.** The abstract items apply when the institute is NCI (normalised), `due_date` is on or
  after 2026-10-05, and `animal_models` is true.

The output lists gaps in NIH's terms, with each source, for the applicant to fill in their own
words.

## Try it

**Data.** Two synthetic Vertebrate Animals sections and abstracts, written for this test:

- One has five deliberate gaps: the animals' sex is never stated; there's no reason given why
  alternatives won't do; a second performance site is never described; the euthanasia field
  names a method but gives no justification; and the NCI human-validation sentence is missing.
- The other gives a quote for every element, including both sites and an AVMA-inconsistent
  method with its method and justification.

The checks then vary the answers to prove that each conditional element can reach `ADDRESSED`
as well as `MISSING`:

- a second species;
- dog and cat sources;
- indefinite plans with their explanation and timing;
- per-site descriptions;
- a No to euthanasia, and the Overall Component rules;
- the institute spelled out or in lower case.

Nothing is fetched, so `datasets:` is empty.

**Run.** The block writes the checker, the texts and the answers into a fresh temporary
directory, then checks every result exactly.

```bash
d=$(mktemp -d) || exit 1
cd "$d" || exit 1
cat > va_check.py <<'VA_CHECK_PY'
"""Check that an NIH application has a quote for each Vertebrate Animals element.

It never writes or grades text. You (or an agent reading the application) record, per
element, verbatim quotes from the applicant's own text. This script confirms each quote is
really in that text, applies NIH's conditional rules, and lists what has no quote.

ADDRESSED means only that a quote from the applicant's text was supplied for the element.
Whether the quote actually covers the element is for the person to confirm.

  python3 va_check.py answers.json vas.txt [abstract.txt]

Exit 0: nothing to fix. 1: something missing or not called for. 2: bad input.
"""
import datetime, json, re, sys

FORMS = "NIH FORMS-I application guide, Last Revised December 2025"
G400 = f"G.400 Vertebrate Animals ({FORMS})"
G210 = f"G.210 Cover Page Supplement ({FORMS})"
NCI_BLOG = "NCI Director's request, NCI Bottom Line blog, 2026-08-04"
NCI_FROM = datetime.date(2026, 10, 5)
EUTH_LIMIT = 1000  # characters in the G.210 text field
MEANING = ("ADDRESSED means a quote from the applicant's text was supplied for the element; "
           "the person confirms it covers it.")
DOG_CAT = re.compile(r"\b(dogs?|canines?|canis|beagles?|pupp(?:y|ies)|cats?|felines?|felis|kittens?)\b", re.I)
# Institutes and centers (acronyms), plus NCI's full name; anything else is an input error.
ICS = {"NCI", "NEI", "NHLBI", "NHGRI", "NIA", "NIAAA", "NIAID", "NIAMS", "NIBIB", "NICHD",
       "NIDCD", "NIDCR", "NIDDK", "NIDA", "NIEHS", "NIGMS", "NIMH", "NIMHD", "NINDS", "NINR",
       "NLM", "NCCIH", "NCATS", "FIC", "OD"}
PER_SPECIES = ("species", "strain", "age", "sex", "number", "justification")
# Quotes that may legitimately serve several elements of the same species: one sentence
# often states its strain, age, sex and number together. Every other quote serves one
# element only.
SHAREABLE = {"species", "strain", "age", "sex", "number"}
PROBLEM = ("MISSING", "NOT CALLED FOR")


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
    seen = 0
    for n, line in enumerate(text.splitlines(), 1):
        seen += len(norm(line)) + (1 if norm(line) else 0)
        if seen > pos:
            return n
    return len(text.splitlines())


def quote_list(v, where):
    if not isinstance(v, list) or not all(isinstance(q, str) for q in v):
        raise InputError(f"{where} must be a list of quotes")
    return v


def names(v, where, allow_empty):
    if not isinstance(v, list) or not all(isinstance(s, str) and s.strip() for s in v):
        raise InputError(f"{where} must be a list of non-empty names")
    if not v and not allow_empty:
        raise InputError(f"{where} must not be empty when plans_final is true")
    if len(set(v)) != len(v):
        raise InputError(f"{where} names a value twice")
    return v


def per_name(el, key, keys):
    d = el.get(key, {})
    if not isinstance(d, dict):
        raise InputError(f"elements.{key} must map each name to quotes")
    extra = set(d) - set(keys)
    if extra:
        raise InputError(f"elements.{key} names something not listed: {sorted(extra)}")
    return {k: quote_list(d.get(k, []), f"elements.{key}[{k!r}]") for k in keys}


def flag(a, k):
    if not isinstance(a.get(k), bool):
        raise InputError(f"{k} must be true or false")
    return a[k]


def institute(ic):
    if not isinstance(ic, str) or not ic.strip():
        raise InputError("ic must name the funding institute, e.g. NCI")
    k = norm(ic).upper()
    if k == "NATIONAL CANCER INSTITUTE":
        k = "NCI"
    if k not in ICS:
        raise InputError(f"ic {ic!r} is not a recognised NIH institute acronym (e.g. NCI, NIAID)")
    return k


def check(a, vas, abstract=None):
    """Return [(element, status, detail)].
    status: ADDRESSED / ANSWERED / MISSING / DEFERRED / NOT CALLED FOR / N/A."""
    if not isinstance(a, dict) or not isinstance(a.get("elements"), dict):
        raise InputError("answers must be an object with an 'elements' object")
    el, rows, used = a["elements"], [], {}
    final = flag(a, "plans_final")
    species = names(a.get("species"), "species", allow_empty=not final)
    sites = names(a.get("sites"), "sites", allow_empty=not final)
    dogcat = names(a.get("dog_cat_species", []), "dog_cat_species", allow_empty=True)
    if set(dogcat) - set(species):
        raise InputError("dog_cat_species must be drawn from species")
    unlisted = [s for s in species if DOG_CAT.search(s) and s not in dogcat]
    if unlisted:
        raise InputError(f"species {unlisted} look like dogs or cats: list them in dog_cat_species")
    component = a.get("component", "single")
    if component not in ("single", "overall", "other"):
        raise InputError("component must be single, overall or other")

    def item(key, src, text, qs, where, deferrable=False, kind=None, group=None):
        locs = []
        for q in qs:
            line = find(q, text)
            if line is None:
                raise InputError(f"{key}: quote not found verbatim in {where}: {q!r}")
            k, kind_ = (where, norm(q)), kind or key
            prev = used.get(k)
            shared = prev and prev[1] in SHAREABLE and kind_ in SHAREABLE and prev[2] == group
            if prev and prev[0] != key and not shared:
                raise InputError(f"the same quote is used for {prev[0]} and {key}: {q!r}")
            used.setdefault(k, (key, kind_, group))
            locs.append(f"{where} L{line}: \"{norm(q)[:70]}\"")
        if locs:
            rows.append((key, "ADDRESSED", "; ".join(locs)))
        elif deferrable and not final:
            rows.append((key, "DEFERRED", "plans not final: Research Plan detail for NIH prior approval before animal work (GPS 4.1.1)"))
        else:
            rows.append((key, "MISSING", src))

    vas_needed = component != "overall" or flag(a, "nofo_requires_vas")
    if not vas_needed:
        rows.append(("vas_attachment", "N/A", "Overall Component: optional unless the NOFO requests it (G.400)"))
    else:
        if vas is None:
            raise InputError("the Vertebrate Animals attachment text is required")
        g = lambda k, qs, **kw: item(k, G400, vas, qs, "VAS", **kw)
        q = lambda k: quote_list(el.get(k, []), f"elements.{k}")
        g("procedures", q("procedures"), deferrable=True)
        for part in PER_SPECIES:
            for s, qs in per_name(el, part, species).items():
                g(f"{part}:{s}", qs, deferrable=True, kind=part, group=s)
        for s, qs in per_name(el, "dog_cat_source", dogcat).items():
            g(f"dog_cat_source:{s}", qs, deferrable=True)
        if not species:
            rows.append(("dog_cat_source", "DEFERRED", "species not yet known: if dogs or cats are used, give their source (G.400)"))
        elif not dogcat:
            rows.append(("dog_cat_source", "N/A", "no dogs or cats among the species"))
        g("alternatives", q("alternatives"), deferrable=True)
        g("pain_distress", q("pain_distress"), deferrable=True)
        for s, qs in per_name(el, "sites", sites).items():
            for x in qs:
                if norm(x).lower() == norm(s).lower() or len(norm(x).split()) < 5:
                    raise InputError(f"site {s!r}: quote must describe the animal work there, not just name it: {x!r}")
            g(f"site:{s}", qs, deferrable=True)
        if final:
            rows.append(("timing", "N/A", "plans for animal use are final"))
        else:
            g("timing_explanation", q("timing_explanation"))
            g("timing_when", q("timing_when"))

    # G.210: "Are vertebrate animals euthanized?" is always answered; the AVMA question
    # only after a Yes.
    euth = flag(a, "euthanized")
    avma = a.get("avma_consistent")
    text = a.get("euthanasia_text", "")
    if not isinstance(text, str):
        raise InputError("euthanasia_text must be text")
    method = quote_list(el.get("euthanasia_method", []), "elements.euthanasia_method")
    justif = quote_list(el.get("euthanasia_justification", []), "elements.euthanasia_justification")
    if component == "overall":
        if flag(a, "euthanized_any_component") and not euth:
            rows.append(("euthanasia", "MISSING", f"another component reports euthanasia, so the Overall Component must answer Yes ({G210})"))
    if not euth:
        if avma is not None or text.strip() or method or justif:
            raise InputError("no animals euthanized: leave avma_consistent and the euthanasia text empty")
        if not any(r[0] == "euthanasia" for r in rows):
            rows.append(("euthanasia", "ANSWERED", "answered: No"))
        rows.append(("avma_consistent", "N/A", "asked only after a Yes to euthanasia"))
    elif not isinstance(avma, bool):
        raise InputError("euthanized is true, so avma_consistent must be true or false")
    else:
        rows.append(("euthanasia", "ANSWERED", "answered: Yes"))
        if avma:
            if text.strip() or method or justif:
                rows.append(("avma_consistent", "NOT CALLED FOR", f"method is AVMA-consistent, so G.210 says to skip the text field ({G210})"))
            else:
                rows.append(("avma_consistent", "ANSWERED", "answered: Yes (consistent with AVMA guidelines)"))
        else:
            rows.append(("avma_consistent", "ANSWERED", "answered: No (not consistent with AVMA guidelines)"))
            if {norm(x) for x in method} & {norm(x) for x in justif}:
                raise InputError("the method and the justification must be different quotes")
            if len(text) > EUTH_LIMIT:
                rows.append(("euthanasia_text", "MISSING", f"text is {len(text)} characters; limit {EUTH_LIMIT} ({G210})"))
            item("euthanasia_method", G210, text, method, "G.210 text")
            item("euthanasia_justification", G210, text, justif, "G.210 text")

    # NCI-only: abstract sentences requested from the 2026-10-05 deadline
    ic = institute(a.get("ic"))
    try:
        due_d = datetime.date.fromisoformat(a.get("due_date"))
    except (TypeError, ValueError):
        raise InputError("due_date must be YYYY-MM-DD")
    nci = ("abstract_animal_justification", "abstract_human_validation")
    if ic != "NCI" or due_d < NCI_FROM:
        for k in nci:
            rows.append((k, "N/A", "applies to NCI applications due on or after 2026-10-05"))
    elif not flag(a, "animal_models"):
        for k in nci:
            rows.append((k, "N/A", "no animal models or animal experiments in the research (e.g. custom antibodies only)"))
    else:
        if abstract is None:
            raise InputError("NCI application with animal models due on or after 2026-10-05: pass the abstract text")
        for k in nci:
            item(k, NCI_BLOG, abstract, quote_list(el.get(k, []), f"elements.{k}"), "abstract")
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
    print(MEANING + "\n")
    for key, status, detail in rows:
        print(f"{status:<15} {key:<32} {detail}")
    bad = [k for k, s, _ in rows if s in PROBLEM]
    print(f"\n{len(bad)} to fix" + (": " + ", ".join(bad) if bad else ""))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
VA_CHECK_PY
cat > vas.txt <<'EOF_FIXTURE'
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
EOF_FIXTURE
cat > abstract.txt <<'EOF_FIXTURE'
Tumor-associated macrophages shape response to checkpoint blockade. We will define
how macrophage metabolism limits T-cell infiltration. Animal models are necessary
because tumor-immune interactions require an intact immune system, which organoid
co-cultures do not yet reproduce.
EOF_FIXTURE
cat > answers.json <<'EOF_FIXTURE'
{
  "species": [
    "mouse"
  ],
  "plans_final": true,
  "sites": [
    "Example University",
    "Partner Institute"
  ],
  "euthanized": true,
  "avma_consistent": false,
  "euthanasia_text": "Cervical dislocation without prior anesthesia.",
  "ic": "NCI",
  "due_date": "2026-10-05",
  "animal_models": true,
  "elements": {
    "procedures": [
      "Mice receive a subcutaneous tumor implant in the right flank"
    ],
    "species": {
      "mouse": [
        "C57BL/6J mice"
      ]
    },
    "strain": {
      "mouse": [
        "C57BL/6J"
      ]
    },
    "age": {
      "mouse": [
        "aged 8-12 weeks at enrollment"
      ]
    },
    "sex": {
      "mouse": []
    },
    "number": {
      "mouse": [
        "A total of 240 mice will be used over five years"
      ]
    },
    "justification": {
      "mouse": [
        "The mouse is appropriate because the tumor-immune interactions studied in Aim 2 require an intact immune system"
      ]
    },
    "alternatives": [],
    "pain_distress": [
      "Buprenorphine SR (1 mg/kg) is given before implantation",
      "euthanized when tumors reach 2,000 mm3 or at 20% weight loss"
    ],
    "sites": {
      "Example University": [
        "All procedures will be performed in the Example University vivarium"
      ],
      "Partner Institute": []
    },
    "euthanasia_method": [
      "Cervical dislocation without prior anesthesia"
    ],
    "euthanasia_justification": [],
    "abstract_animal_justification": [
      "Animal models are necessary because tumor-immune interactions require an intact immune system"
    ],
    "abstract_human_validation": []
  }
}
EOF_FIXTURE
cat > vas_full.txt <<'EOF_FIXTURE'
Vertebrate Animals

1. Description of Procedures. Aim 2 uses C57BL/6J mice obtained from The Jackson
Laboratory, aged 8-12 weeks at enrollment. Male and female mice are used in equal
numbers. A total of 240 mice will be used over five years. Mice receive a
subcutaneous tumor implant in the right flank and are imaged by bioluminescence
twice weekly for up to 28 days.

2. Justifications. The mouse is appropriate because the tumor-immune interactions
studied in Aim 2 require an intact immune system and syngeneic tumor lines. In vitro
and computational models cannot reproduce lymphocyte trafficking into a tumor.

3. Minimization of Pain and Distress. Buprenorphine SR (1 mg/kg) is given before
implantation. Animals are monitored daily and euthanized when tumors reach 2,000
mm3 or at 20% weight loss.

Implantation and imaging are performed in the Example University vivarium. Survival
PET imaging of 40 of these mice is performed at the Partner Institute small-animal
imaging core, under the same procedures and endpoints.
EOF_FIXTURE
cat > abstract_full.txt <<'EOF_FIXTURE'
Tumor-associated macrophages shape response to checkpoint blockade. We will define
how macrophage metabolism limits T-cell infiltration. Animal models are necessary
because tumor-immune interactions require an intact immune system, which organoid
co-cultures do not yet reproduce. Key findings will be validated in patient-derived
tumor organoids co-cultured with autologous T cells.
EOF_FIXTURE
cat > full.json <<'EOF_FIXTURE'
{
  "species": [
    "mouse"
  ],
  "plans_final": true,
  "sites": [
    "Example University",
    "Partner Institute"
  ],
  "euthanized": true,
  "avma_consistent": false,
  "euthanasia_text": "Cervical dislocation without prior anesthesia. Anesthetic agents alter the tumor metabolites measured in Aim 2, so tissue must be collected without them.",
  "ic": "NCI",
  "due_date": "2026-10-05",
  "animal_models": true,
  "elements": {
    "procedures": [
      "Mice receive a subcutaneous tumor implant in the right flank"
    ],
    "species": {
      "mouse": [
        "C57BL/6J mice"
      ]
    },
    "strain": {
      "mouse": [
        "C57BL/6J"
      ]
    },
    "age": {
      "mouse": [
        "aged 8-12 weeks at enrollment"
      ]
    },
    "sex": {
      "mouse": [
        "Male and female mice are used in equal numbers"
      ]
    },
    "number": {
      "mouse": [
        "A total of 240 mice will be used over five years"
      ]
    },
    "justification": {
      "mouse": [
        "The mouse is appropriate because the tumor-immune interactions studied in Aim 2 require an intact immune system"
      ]
    },
    "alternatives": [
      "In vitro and computational models cannot reproduce lymphocyte trafficking into a tumor"
    ],
    "pain_distress": [
      "Buprenorphine SR (1 mg/kg) is given before implantation",
      "euthanized when tumors reach 2,000 mm3 or at 20% weight loss"
    ],
    "sites": {
      "Example University": [
        "Implantation and imaging are performed in the Example University vivarium"
      ],
      "Partner Institute": [
        "Survival PET imaging of 40 of these mice is performed at the Partner Institute small-animal imaging core"
      ]
    },
    "euthanasia_method": [
      "Cervical dislocation without prior anesthesia"
    ],
    "euthanasia_justification": [
      "Anesthetic agents alter the tumor metabolites measured in Aim 2"
    ],
    "abstract_animal_justification": [
      "Animal models are necessary because tumor-immune interactions require an intact immune system"
    ],
    "abstract_human_validation": [
      "Key findings will be validated in patient-derived tumor organoids"
    ]
  }
}
EOF_FIXTURE
cat > checks.py <<'CHECKS_PY'
import copy, json, subprocess, sys
import va_check as v

vas, abstract = open("vas.txt").read(), open("abstract.txt").read()
a = json.load(open("answers.json"))
vas_f, abs_f = open("vas_full.txt").read(), open("abstract_full.txt").read()
full = json.load(open("full.json"))

def status(b, *texts):
    return {k: s for k, s, _ in v.check(b, *texts)}

def raises(b, needle, *texts):
    try:
        v.check(b, *texts)
    except v.InputError as e:
        if needle not in str(e):
            sys.exit(f"FAIL wrong refusal: {e}")
        return
    sys.exit(f"FAIL accepted, expected refusal containing {needle!r}")

def need(cond, msg):
    if not cond:
        sys.exit("FAIL " + msg)

got = status(a, vas, abstract)
want = {
    "procedures": "ADDRESSED", "species:mouse": "ADDRESSED", "strain:mouse": "ADDRESSED",
    "age:mouse": "ADDRESSED", "sex:mouse": "MISSING", "number:mouse": "ADDRESSED",
    "justification:mouse": "ADDRESSED", "dog_cat_source": "N/A", "alternatives": "MISSING",
    "pain_distress": "ADDRESSED", "site:Example University": "ADDRESSED",
    "site:Partner Institute": "MISSING", "timing": "N/A", "euthanasia": "ANSWERED",
    "avma_consistent": "ANSWERED", "euthanasia_method": "ADDRESSED",
    "euthanasia_justification": "MISSING", "abstract_animal_justification": "ADDRESSED",
    "abstract_human_validation": "MISSING",
}
need(got == want, f"gaps fixture:\n got  {got}\n want {want}")
print("ok   gaps fixture: 5 to fix (sex, alternatives, Partner Institute, euthanasia justification, NCI validation)")

got = status(full, vas_f, abs_f)
need(set(got.values()) <= {"ADDRESSED", "ANSWERED", "N/A"} and sum(s == "ADDRESSED" for s in got.values()) == 15,
     f"complete fixture not fully addressed: {got}")
print("ok   complete fixture: all 15 quoted elements addressed, both sites included")

rows = {k: d for k, s, d in v.check(a, vas, abstract)}
for k, want_line in {"pain_distress": "VAS L12", "procedures": "VAS L5", "species:mouse": "VAS L3",
                     "site:Example University": "VAS L15", "abstract_animal_justification": "abstract L2"}.items():
    need(rows[k].startswith(want_line + ":") or f"; {want_line}:" in rows[k], f"{k} located at {rows[k][:20]!r}, want {want_line}")
print("ok   quotes are located at their first line, including one broken across lines (L12)")

b = copy.deepcopy(a); b["elements"]["sex"] = {"mouse": ["male and female mice in equal numbers"]}
raises(b, "quote not found verbatim in VAS", vas, abstract)
b = copy.deepcopy(a); b["elements"]["strain"] = {"mouse": ["c57bl/6j"]}
raises(b, "not found verbatim", vas, abstract)
print("ok   an invented quote is refused, and matching is case-sensitive")

# per species: a second species needs its own quotes, and can reach ADDRESSED
two = copy.deepcopy(full); two["species"] = ["mouse", "rat"]
vas_two = vas_f + "\nSprague-Dawley rats (n = 24), females aged 10 weeks, are used in Aim 3 because\nrat brain is large enough for the microdialysis probes.\n"
st = status(two, vas_two, abs_f)
need(all(st[f"{p}:rat"] == "MISSING" for p in v.PER_SPECIES), f"rat items not checked separately: {st}")
for p, q in (("species", "Sprague-Dawley rats"), ("strain", "Sprague-Dawley"), ("age", "aged 10 weeks"),
             ("sex", "females"), ("number", "(n = 24)"), ("justification", "rat brain is large enough for the microdialysis probes")):
    two["elements"][p]["rat"] = [q]
st = status(two, vas_two, abs_f)
need(all(st[f"{p}:rat"] == "ADDRESSED" for p in v.PER_SPECIES), f"rat items cannot be addressed: {st}")
b = copy.deepcopy(two); b["elements"]["strain"]["rat"] = ["C57BL/6J"]
raises(b, "the same quote is used for", vas_two, abs_f)
print("ok   strain, age, sex, number and justification are per species; one species' quote can't serve another")

# dogs and cats: scientific names recognised, sources per species and never shared
raises(dict(full, species=["Canis lupus familiaris"]), "look like dogs or cats", vas_f, abs_f)
raises(dict(full, species=["Felis catus"]), "look like dogs or cats", vas_f, abs_f)
dc = copy.deepcopy(full)
dc["species"], dc["dog_cat_species"] = ["mouse", "beagle dog", "domestic cat"], ["beagle dog", "domestic cat"]
vas_dc = vas_f + "\nBeagle dogs (n = 6) are purchased from Marshall BioResources.\nDomestic cats (n = 4) come from a USDA Class A breeder.\n"
for p in v.PER_SPECIES:
    dc["elements"][p].update({"beagle dog": [], "domestic cat": []})
dc["elements"]["number"].update({"beagle dog": ["Beagle dogs (n = 6)"], "domestic cat": ["Domestic cats (n = 4)"]})
dc["elements"]["dog_cat_source"] = {"beagle dog": ["purchased from Marshall BioResources"]}
st = status(dc, vas_dc, abs_f)
need(st["dog_cat_source:beagle dog"] == "ADDRESSED" and st["dog_cat_source:domestic cat"] == "MISSING",
     f"dog and cat sources not checked per species: {st}")
b = copy.deepcopy(dc); b["elements"]["dog_cat_source"]["domestic cat"] = ["purchased from Marshall BioResources"]
raises(b, "the same quote is used for", vas_dc, abs_f)
dc["elements"]["dog_cat_source"]["domestic cat"] = ["come from a USDA Class A breeder"]
need(status(dc, vas_dc, abs_f)["dog_cat_source:domestic cat"] == "ADDRESSED", "cat source cannot be addressed")
print("ok   dogs and cats: scientific names recognised; each source quoted separately and can be addressed")

# indefinite plans: only Research Plan details defer; G.210 and NCI still apply
ind = copy.deepcopy(full)
ind["plans_final"], ind["species"], ind["sites"] = False, [], []
for k in ("procedures", "alternatives", "pain_distress"):
    ind["elements"][k] = []
for p in v.PER_SPECIES:
    ind["elements"][p] = {}
ind["elements"]["sites"] = {}
ind["elements"]["abstract_human_validation"] = []
vas_ind = ("Animal use is anticipated in Year 3. Mice would be used only to test Aim 1 hits that\n"
           "have first been confirmed in patient-derived organoids.\n")
st = status(ind, vas_ind, abs_f)
need(st["procedures"] == "DEFERRED" and st["dog_cat_source"] == "DEFERRED", f"Research Plan details not deferred: {st}")
need(st["timing_explanation"] == "MISSING" and st["timing_when"] == "MISSING", f"timing not required: {st}")
need(st["abstract_human_validation"] == "MISSING", f"NCI item deferred with plans: {st}")
need(st["euthanasia_method"] == "ADDRESSED", f"G.210 skipped with plans not final: {st}")
ind["elements"]["timing_when"] = ["Animal use is anticipated in Year 3"]
st = status(ind, vas_ind, abs_f)
need(st["timing_when"] == "ADDRESSED" and st["timing_explanation"] == "MISSING", "timing date alone accepted as the explanation")
ind["elements"]["timing_explanation"] = ["Mice would be used only to test Aim 1 hits"]
need(status(ind, vas_ind, abs_f)["timing_explanation"] == "ADDRESSED", "timing explanation cannot be addressed")
raises({k: x for k, x in ind.items() if k != "euthanized"}, "euthanized must be true or false", vas_ind, abs_f)
raises(dict(full, species=[]), "must not be empty when plans_final is true", vas_f, abs_f)
print("ok   indefinite plans: Research Plan details defer; timing needs an explanation and a date; G.210 and NCI still apply")

# euthanasia: No is an answer; method and justification are different quotes
b = copy.deepcopy(full); b["euthanized"], b["avma_consistent"], b["euthanasia_text"] = False, None, ""
b["elements"]["euthanasia_method"], b["elements"]["euthanasia_justification"] = [], []
rows = {k: (s, d) for k, s, d in v.check(b, vas_f, abs_f)}
need(rows["euthanasia"] == ("ANSWERED", "answered: No") and rows["avma_consistent"][0] == "N/A", f"No not recorded: {rows['euthanasia']}")
o = copy.deepcopy(b); o["component"], o["nofo_requires_vas"], o["euthanized_any_component"] = "overall", False, True
need(status(o, None, abs_f)["euthanasia"] == "MISSING", "Overall No with euthanasia elsewhere accepted")
o["euthanized_any_component"] = False
need(status(o, None, abs_f)["euthanasia"] == "ANSWERED", "Overall No without euthanasia elsewhere refused")
b = copy.deepcopy(full); b["avma_consistent"], b["euthanasia_text"] = True, ""
b["elements"]["euthanasia_method"], b["elements"]["euthanasia_justification"] = [], []
need(status(b, vas_f, abs_f)["avma_consistent"] == "ANSWERED", "AVMA-consistent Yes not accepted")
b["euthanasia_text"] = full["euthanasia_text"]
need(status(b, vas_f, abs_f)["avma_consistent"] == "NOT CALLED FOR", "text after an AVMA Yes not flagged")
b = copy.deepcopy(full); b["elements"]["euthanasia_justification"] = b["elements"]["euthanasia_method"]
raises(b, "must be different quotes", vas_f, abs_f)
b = copy.deepcopy(full); b["euthanasia_text"] = full["euthanasia_text"] + " " + " ".join(["The metabolite panel in Aim 2 is sensitive to isoflurane."] * 16)
need(len(b["euthanasia_text"]) > 1000 and status(b, vas_f, abs_f)["euthanasia_text"] == "MISSING", "over-long field not flagged")
need("euthanasia_text" not in status(full, vas_f, abs_f), "a field under 1000 characters flagged")
raises(dict(full, avma_consistent=None), "avma_consistent must be true or false", vas_f, abs_f)
raises(dict(full, euthanized=False), "leave avma_consistent and the euthanasia text empty", vas_f, abs_f)
print("ok   euthanasia: No is an answer; Overall Yes rule; method and justification differ; 1000-character limit")

# sites: each needs a description of the work, not just its name
b = copy.deepcopy(full); b["sites"] = ["Example University", "Partner Institute", "Third Site"]
need(status(b, vas_f, abs_f)["site:Third Site"] == "MISSING", "a third site without description not flagged")
b = copy.deepcopy(full); b["elements"]["sites"]["Partner Institute"] = ["Partner Institute"]
raises(b, "must describe the animal work there", vas_f, abs_f)
raises(dict(full, sites=[{}]), "list of non-empty names", vas_f, abs_f)
b = copy.deepcopy(full); b["component"], b["nofo_requires_vas"], b["euthanized_any_component"] = "overall", False, True
st = status(b, None, abs_f)
need(st.get("vas_attachment") == "N/A" and "procedures" not in st, f"Overall Component exception: {st}")
b["nofo_requires_vas"] = True
raises(b, "attachment text is required", None, abs_f)
print("ok   sites need a description of the work there; Overall Component VAS optional unless the NOFO asks")

# NCI: institute normalised; unknown institute is an error; gate on date and animal models
for ic in ("National Cancer Institute", " nci "):
    need(status(dict(full, ic=ic), vas_f, abs_f)["abstract_human_validation"] == "ADDRESSED", f"{ic!r} not read as NCI")
raises(dict(full, ic="Natl Cancer Inst"), "not a recognised NIH institute", vas_f, abs_f)
for ic, due in (("NIAID", "2026-10-05"), ("NCI", "2026-10-04")):
    b = copy.deepcopy(full); b["ic"], b["due_date"] = ic, due
    need(status(b, vas_f)["abstract_human_validation"] == "N/A", f"NCI request applied to {ic} due {due}")
b = copy.deepcopy(full); b["animal_models"] = False
need(status(b, vas_f)["abstract_animal_justification"] == "N/A", "NCI request applied without animal models")
raises(dict(full, ic=None), "ic must name", vas_f, abs_f)
raises(dict(full, due_date=None), "YYYY-MM-DD", vas_f, abs_f)
raises({k: x for k, x in full.items() if k != "animal_models"}, "animal_models must be true or false", vas_f, abs_f)
raises(full, "pass the abstract text", vas_f)
print("ok   NCI: institute normalised, unknown institutes refused; NCI from 2026-10-05 with animal models only")

b = copy.deepcopy(a); b["elements"]["number"] = {"mouse": "240 mice"}
raises(b, "must be a list of quotes", vas, abstract)
b = copy.deepcopy(a); b["elements"]["number"] = {"rat": ["A total of 240 mice"]}
raises(b, "names something not listed", vas, abstract)
b = copy.deepcopy(a); b["elements"]["alternatives"] = b["elements"]["procedures"]
raises(b, "the same quote is used for", vas, abstract)
print("ok   malformed answers and reused quotes are refused, never read as missing")

codes, out = {}, ""
for name, args in (("gaps", ["answers.json", "vas.txt", "abstract.txt"]),
                   ("complete", ["full.json", "vas_full.txt", "abstract_full.txt"]),
                   ("bad", ["answers.json", "vas.txt"])):
    r = subprocess.run([sys.executable, "-I", "va_check.py", *args], capture_output=True, text=True)
    codes[name] = r.returncode
    out += r.stdout
need(codes == {"gaps": 1, "complete": 0, "bad": 2}, f"exit codes {codes}")
need(out.startswith(v.MEANING), "output does not state what ADDRESSED means")
print("ok   exit codes 1/0/2; the output states that ADDRESSED means a quote was supplied")
print("all checks passed")
CHECKS_PY
python3 checks.py
```

**Expect.** All of these hold on every run. Nothing here depends on the network or on NIH's
pages:

```
ok   gaps fixture: 5 to fix (sex, alternatives, Partner Institute, euthanasia justification, NCI validation)
ok   complete fixture: all 15 quoted elements addressed, both sites included
ok   quotes are located at their first line, including one broken across lines (L12)
ok   an invented quote is refused, and matching is case-sensitive
ok   strain, age, sex, number and justification are per species; one species' quote can't serve another
ok   dogs and cats: scientific names recognised; each source quoted separately and can be addressed
ok   indefinite plans: Research Plan details defer; timing needs an explanation and a date; G.210 and NCI still apply
ok   euthanasia: No is an answer; Overall Yes rule; method and justification differ; 1000-character limit
ok   sites need a description of the work there; Overall Component VAS optional unless the NOFO asks
ok   NCI: institute normalised, unknown institutes refused; NCI from 2026-10-05 with animal models only
ok   malformed answers and reused quotes are refused, never read as missing
ok   exit codes 1/0/2; the output states that ADDRESSED means a quote was supplied
all checks passed
```

Each guard in the checker was broken in turn, 47 breaks in all, and each makes this block fail.
The breaks include:

- accepting a quote that isn't in the text, or reusing one quote for two elements or species;
- missing *Canis* or *Felis*;
- deferring the euthanasia or NCI items when plans aren't final;
- accepting a date alone as the timing explanation, or a site's name as its description;
- recording a No to euthanasia as N/A, or accepting an Overall No while another component
  reports euthanasia;
- letting the method quote double as the justification;
- reading `National Cancer Institute` or `nci` as another institute, or accepting an unknown one;
- dropping the line that says what `ADDRESSED` means.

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
