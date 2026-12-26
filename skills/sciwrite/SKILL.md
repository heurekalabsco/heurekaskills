---
name: sciwrite
description: Review the writing in a scientific manuscript, section, abstract or sentence — cut clutter, revive smothered verbs, fix sentence and paragraph structure, and check terms, acronyms and numbers. Improves delivery, never the claims.
category: communication
license: CC-BY-4.0
author: Lorena A. Barba (adapted by Heureka Labs)
attribution: https://github.com/labarba/sciwrite
version: 1.0.2
tags: [manuscript, publishing, scientific-writing, editing]
datasets: [https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11757131/fullTextXML]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-13
  against: bash and Python 3.14.6 standard library only, Europe PMC REST fullTextXML
  executed: 1
  unverified: 0
---
# Scientific writing review

## Overview

Most of what makes a paper hard to read is not the science. It is clutter, verbs buried
inside nouns, a subject separated from its verb by thirty words, a term renamed halfway
through, and a number in the abstract that the methods contradict. This skill reviews a
manuscript for those problems and hands back a report the author can act on line by line.

The method follows Kristin Sainani's *Writing in the Sciences* course (Stanford, CC BY):
every word should do work, and each sentence should be reduced to its cleanest form. An
abstract is reviewed like any other text, with the same five passes. This skill has no separate
check of abstract structure.

One rule outranks everything else: **the review changes how a claim is said, never what is
claimed.** It does not strengthen "is associated with" into "causes", soften "does" into
"may", invent a number, or add a citation.

## When to use

- An author wants their own research writing reviewed, tightened or made to flow: a whole
  manuscript, one section, a paragraph, or one pasted sentence.
- A targeted pass: "fix the passive voice", "check my acronyms", "do the numbers agree".

## When not to use

- **Peer review of the science** — methods, statistics, whether the conclusions follow. For
  critique of reasoning and evidence, use `scientific-critical-thinking`.
- **Citations** — formatting references, or checking that a cited work exists and supports
  the claim. This review flags a statistic cited only to a secondary source and goes no
  further.
- **Writing new text**, translation, or a cover letter. The review edits what exists.
- **Choosing a journal** or **suggesting reviewers** — `journal-selection` and
  `reviewer-scouting` handle those.

## Modes

| Mode | Asked for as | Passes run |
|---|---|---|
| full | "review my manuscript" (the default when unclear) | Passes 1–5 over the whole document, abstract included |
| section | "review my Introduction" | Passes 1–5 on that section |
| targeted | "fix passive voice", "check acronyms" | only the passes asked for |
| interactive | "walk me through it" | Passes 1–5 one paragraph at a time, waiting for the author between paragraphs |

In full and section mode, read `references/sections.md` and apply the part for each section
under review.

## Ground rules

**Source files**

- In LaTeX or Markdown, never change math, equations, `\cite`, `\ref`, `\eqref`, `\label`,
  macros or comments. Quote revisions with their markup intact, so the author can paste them
  back.
- Give line numbers from the file as it is, not from a rendered PDF.
- Skip the reference list, author list, affiliations, acknowledgements, code and data tables.
  Review running text and captions.

**Claims**

- Never change the strength of a claim. If a stronger verb would read better, offer it as an
  option and say what evidence it would need.
- Never put a result, number, actor or citation into a revision that the text does not
  already contain. When a sentence cannot be fixed without something only the author knows,
  do not write a revision with a gap in it; say in the finding what is missing ("the sentence
  names no outcome; state the result here").
- **Never correct a number.** When two numbers disagree, or a number looks wrong, report it as
  a question that quotes both places. The review cannot know which one is right, or whether
  they describe different groups (enrolled versus analysed, fed versus measured).
- Do not edit quotations from other authors.

**Language**

- Keep the author's spelling variety ("analyze" stays "analyze"). Mixed varieties within one
  document are a MINOR finding.
- Names of methods, quantities and model systems — "finite-volume method", "Reynolds number",
  "polymerization" — are the field's vocabulary. Flag a term only when a plain word says the
  same thing.

**Files**

- A review is a report. Do not edit the manuscript unless asked.
- When asked to apply changes, apply only the ones the author accepted, keep the formatting,
  and list what changed. For LaTeX, suggest `latexdiff` for a marked-up copy for coauthors.
- In a long manuscript, review section by section, but run Passes 4 and 5 over the whole
  document: a renamed term and a mismatched number usually sit sections apart.

## Step 0 — Mechanical pre-scan

Some checks are mechanical and easy to get wrong by reading: line numbers, whether an acronym
was used before it was defined, whether "45 of 48 (92%)" is arithmetic that holds, the
abstract's word count. A small tool does those, and lists candidate phrases for Passes 1–3
with their lines. It needs only the Python standard library, and it reads the manuscript
without ever writing to it.

The tool lives in the `## Try it` block, so that its one copy is also its test. That block
builds it in a fresh temporary directory, checks it, and prints its path. Then run
`python3 <that path> manuscript.md` from wherever the manuscript is. Each output row is
`file:line`, the pass it feeds (1–5, or 0 for a measurement of the abstract), kind, matched
text, tab-separated.

**It lists candidates for you to judge. It finds nothing on its own.** Every row needs a
reading of the sentence before it becomes a finding, and most rows of some kinds will not.

| Kind | What it actually matches | How far to trust it |
|---|---|---|
| `clutter`, `redundancy` | a fixed list of phrases, whole words, any case; inside an abstract, also a few phrases that describe the paper rather than its findings ("this paper describes", "the aim of this study was") | the phrase is there; whether to cut it is your call |
| `empty-opener`, `vague-this` | "There is/are … that", "It is … that", and "This/These" + verb at a sentence start | often worth a look, sometimes fine |
| `smothered-verb` | a weak verb + noun ending -tion, -ment, -sis … + of/in/to/on | a hint; a technical noun is not a hidden verb |
| `passive`, `passive-methods` | a form of "be" + a past participle | mostly fine; `-methods` marks Methods sections, where passive is usual |
| `acronym-undefined` | a capitalised token (with a lowercase prefix such as qPCR, or hyphen-joined such as LC-MS) used before a bracketed definition whose preceding words spell it, with at least two of its letters starting words (so "we accepted (ACT)" is not a definition), judged by order in the file; the abstract and the main text are checked separately | fairly reliable; the tool cannot know which acronyms the target journal's readers need no definition for |
| `acronym-used-once` | an acronym that appears once | a candidate for spelling out |
| `sample-size`, `percent` | every "n = 48", "48 mice", and percentage | a list for you to compare; it never compares them itself |
| `percent-arithmetic` | "45 of 48 … (92%)" inside one clause of one sentence, checked with exact fractions at the stated precision; a zero whole or a part larger than the whole is reported | reliable for what it matches; it misses percentages that sit in another clause or sentence |
| `abstract-length` (pass 0) | the abstract's words as written (whitespace-separated, markup and math included) and its sentences, with common abbreviations such as "e.g." not counted as sentence ends | a count, for comparing with the venue's limit |
| `abstract-no-result-marker` (pass 0) | the abstract contains none of a short list of phrases such as "Here we show" or "We found" | a phrase test only: an abstract can state a result without such a phrase, and one can use the phrase without stating a result |

It skips fenced code (``` and ~~~), Markdown table rows that start with `|`, inline math
(`$…$`, `\(…\)`, `\[…\]` on one line), display math that opens on a line beginning `$$` or
`\[`, citation and cross-reference commands, LaTeX table, math, verbatim and bibliography
environments, and everything under a References, Bibliography or Acknowledgements heading.
Tables without leading pipes and other plain-text layouts are read as prose. Headings below an
Abstract heading stay inside the abstract, and so do plain structured-abstract labels on a line
of their own ("Methods:", "Results:"). A plain-text line reading "Abstract" counts as a heading,
and such an abstract ends at the next plain heading that is not one of those labels, such as
"Introduction". Tokens containing digits — gene symbols
such as SIRT3, or 3D — are not checked as acronyms. What it cannot do is most of the review:
buried predicates, overloaded sentences, dangling modifiers, paragraph structure, renamed terms
("obese group" becoming "heavier participants") and numbers that disagree across sections.

## The five passes

The passes are independent and work sentence by sentence and paragraph by paragraph.

### Pass 1 — Clutter

Strip each sentence to what it needs.

- **Wordy phrases.** "Due to the fact that" → "because"; "in order to" → "to"; "a majority
  of" → "most"; "have an effect on" → "affect"; "on the basis of" → "based on"; "a number
  of" → "several". Phrases that only announce importance ("it is worth noting that", "it is
  important to note that") are deleted: state the point.
- **Throat-clearing openers.** "It should be emphasized that…" is deleted, leaving the point
  itself. "As it is well known…" is a question for the author, not a deletion: it claims the
  point is established, so ask whether that is meant — if so, the sentence should cite the
  support or say plainly that the point is established; never supply a citation.
- **Redundancy.** A modifier that repeats what its word already says goes: "completely
  eliminate", "future plans", "currently underway". Keep a modifier that carries information
  of its own — "successful solutions" stays unless the text shows that every solution it
  counts is successful.
- **Empty openers.** "There are several studies that have shown" → "Several studies have
  shown"; "It is the shear layer that controls mixing" → "The shear layer controls mixing".
- **Negatives.** "Not the same" → "different"; "not many" → "few". Keep "not"
  when the negation is the point ("the difference was not significant") or when the positive
  word would overstate.

### Pass 2 — Voice and verbs

- **Passive that hides the actor.** "It was found that X" hides who found it. When the text
  makes clear who acted — usually the authors — name them and write subject–verb–object. When
  it does not, flag the sentence and ask; do not guess an actor. Do not convert every passive:
  an unknown or irrelevant actor, Methods procedure where the journal expects passive, and
  deliberate emphasis on the object are all legitimate.
- **Smothered verbs.** "Performed an analysis of" → "analysed"; "provides a description of"
  → "describes"; "achieves a reduction in" → "reduces". Check every "noun + of" for a buried
  verb, and flag it only when the verb is shorter and clearer. Technical nouns stay
  ("recrystallization" is a thing, not a hidden verb).

### Pass 3 — Sentences and paragraphs

- **Buried predicate.** More than about twelve words between subject and main verb makes the
  reader hold the subject. Move the verb up, or split the sentence.
- **Overloaded sentence.** Three or more ideas chained with "and", "but", "whereas", "which"
  — split it, one idea per sentence. MAJOR when the main point is hard to find.
- **Dangling modifier.** "Using large-eddy simulation, the wake was resolved" says the wake
  used the simulation. Put the doer the text names next to the phrase — "Using large-eddy
  simulation, we resolved the wake" only when the paper says the authors ran the simulation;
  otherwise ask. MAJOR when it changes who did what.
- **Vague "this".** "This shows…" with no noun makes the reader hunt for the referent. Add
  the noun the previous sentence supplies: after a sentence reporting a drop in yield, "This
  drop in yield shows…". MINOR.
- **Monotony.** Flag rhythm only when four or more sentences in a row have the same length
  and shape. MINOR.
- **Paragraphs.** One main idea each — a sentence on another topic is MAJOR, with a note on
  where it belongs. In the Introduction and Discussion the first sentence should say what the
  paragraph is about; propose one from the paragraph's own content if it does not. Each
  sentence should link to the one before. A transition must match its logic: "however" for a
  contrast, "therefore" for a consequence; a wrong one is MINOR, or MAJOR if it reverses the
  meaning.
- **Sections.** Apply `references/sections.md`: what the Introduction, Methods, Results and
  Discussion must each do. Report those findings here.

### Pass 4 — Terms and acronyms

- **Keep a term once it is defined.** If the Methods say "obese group", the Results may not
  say "heavier participants": the reader cannot tell whether a new group has appeared.
  Collect the defined terms from the Methods — groups, variables, techniques, abbreviations —
  and check that the abstract, Results, Discussion, tables and captions use exactly those.
  A synonym that implies a different category is CRITICAL.
- **Acronyms.** Flag acronyms coined only for the author's convenience. Allow the ones the
  target readers know without a definition, which depends on the field. Every acronym is
  defined at first use in the abstract and again in the main text, because readers do not
  read in order. Where legends must stand alone, an undefined acronym there is MINOR.

### Pass 5 — Numbers and sources

- **Consistency.** Compare the sample size in the abstract with the Methods and Table 1,
  percentages with their counts, significant figures with the measurement, and text with the
  tables. Report a disagreement as a question that quotes both numbers and where each appears;
  do not say which is right and do not write a corrected value. Check figures only if you can
  see them, and say so when you could not.
- **Secondary sourcing.** A statistic stated as fact and cited only to a review or textbook
  is flagged MAJOR, with a recommendation to check the primary source.

## Severity

- **CRITICAL** — misleads the reader: numbers that contradict each other, a term change that
  implies a different variable, a passive that hides who did the work that matters.
- **MAJOR** — seriously impairs clarity: buried predicates, heavy nominalization, a paragraph
  with no point.
- **MINOR** — worth fixing, does not impede understanding.

Questions about substance — add a benchmark, report an uncertainty, cite a different source,
a claim that reaches further than the results — are **content notes**, untagged. The one
exception is an internal contradiction Pass 5 catches, such as text that disagrees with its
own table.

## Reporting

Ten findings that matter beat forty that include every defensible nitpick.

- **Group repeats.** The same problem in several places is reported once, with the count, the
  two or three clearest instances revised, and the other locations listed.
- **CRITICAL and MAJOR in full:** location, the original quoted exactly, a concrete revision
  where the text alone supports one, and one sentence of why. Where only the author can settle
  it — which number is right, who did the work — give a question instead of a revision.
- **MINOR as one line each** in a "Minor edits" list: location, original → revision.
- **Every finding has a location** — line numbers for a file, or paragraph number and first
  words for pasted text (¶2, "At Re = 20,000…").
- **Report only what a careful human editor would mark.** A clear, correct sentence stays,
  even if a rule could be stretched to cover it. When unsure, leave it out.

A full or section review is returned in this order: a two- or three-sentence summary of the
dominant problems; one heading per pass that found something (a pass with nothing to report is
named in the summary instead of getting an empty heading); Minor edits; at most three Content
notes; and the five revisions that would most improve the manuscript, ranked.

A finding shown in full looks like this:

```text
**[MAJOR] Buried predicate** (Results, lines 41–43)
- Original: "The classifier, which was trained on 1,200 labelled images collected at three
  hospitals over two years under the protocol in Section 2, reached 94% accuracy on the test set."
- Revision: "The classifier reached 94% accuracy on the test set. It was trained on 1,200
  labelled images collected at three hospitals over two years under the protocol in Section 2."
- Why: 20 words separate "The classifier" from "reached", so the reader holds the subject to the end.
```

**Close with review notes**, separate from the findings: which venue's conventions were
assumed (when none was named, say that general conventions were used and that naming the
journal would sharpen the venue-dependent items); what was not checked and why (figures not
visible, tables not provided, passes left out in a targeted review); and what the author must
supply before a flagged sentence can be fixed. This is where the author corrects a misreading
before acting on the report.

**Interactive mode:** for each paragraph, show the original, the revision with Passes 1–5
applied, and the reasons; wait for the author before moving on.

## Constraints

- Never alter scientific content. A claim that looks wrong is a content note.
- Respect disciplinary conventions. When the journal is unknown, do not stop to ask: review
  against general conventions, say so, and mark venue-dependent items as conditional rather
  than as errors.
- Preserve the author's voice. A sentence that is clear and effective while breaking a rule
  stays.
- Be specific. Every suggestion carries the original and either a concrete revision or, where
  only the author can supply the content, a precise question; "consider improving clarity" is
  not a finding.

## Try it

One bash block builds the pre-scan in a fresh temporary directory, checks it twice, and prints
where the tool is. It writes nothing outside that directory, so it cannot touch a manuscript.
It needs Python 3 with the standard library, and network access to Europe PMC for check 2.

**Data**

- **Check 1** — generated inline: a short invented manuscript with problems planted at known
  lines, and decoys that must stay quiet. Inline because the check needs the true answer. Its
  abstract states no result, so the result-marker row must fire; the block then adds a real
  result with a marker (the row must clear), and a marker with no result (the row also clears —
  asserted, because that is the tool's limit). The 45-of-48 (92%) error and the 39-of-44 (89%)
  decoy are reused from the upstream sciwrite test passages (CC BY 4.0).
- **Check 2** — *Valine metabolite, 3-hydroxyisobutyrate, promotes lipid metabolism and cell
  proliferation in porcine mammary gland epithelial cells* (Frontiers in Nutrition, 2024;
  doi:10.3389/fnut.2024.1524738; CC BY 4.0), PMCID PMC11757131, fetched from Europe PMC's open
  REST service as JATS XML. Confirmed reachable 2026-12-13. **A failed fetch fails the block**,
  with a line starting `check 2 FAILED:` that says whether the network (including a reset
  connection or a truncated read), the HTTP status or the response shape was the problem: this
  check doubles as the dataset's liveness test, and a silent skip would hide a dead source.
  Europe PMC returned one transient HTTP 500 and one timeout during testing on 2026-12-13; if
  the reason is a 5xx or a timeout, run the block again before treating the source as gone.

**Run**

```bash
d=$(mktemp -d) || exit 1
cd "$d" || exit 1
export PYTHONDONTWRITEBYTECODE=1   # no __pycache__ anywhere, inside or outside $d

cat > sciwrite_prescan.py <<'PRESCAN_EOF'
#!/usr/bin/env python3
"""List mechanical writing-review candidates in a manuscript, with line numbers.

Usage:  python3 sciwrite_prescan.py FILE [FILE ...]
Reads Markdown, LaTeX or plain text and never writes to it. Prints tab-separated rows:
  file:line  pass  kind  text
Pass is 1-5 for the review pass a row feeds, or 0 for a measurement of the abstract.
Every row is a candidate for the reviewer to judge, not a finding. Standard library only.
"""
import re
import sys
from fractions import Fraction

CLUTTER = [
    "due to the fact that", "a majority of", "are of the same opinion", "give rise to",
    "gives rise to", "have an effect on", "has an effect on", "in the event that",
    "at the present time", "in order to", "a number of", "on the basis of",
    "in light of the fact that", "it is worth noting that", "it is important to note that",
    "it is interesting to note that", "in terms of", "as it is well known",
    "it should be emphasized that", "it is noteworthy that", "as it has been shown",
]
ABSTRACT_ONLY = [  # sentences about the paper rather than its findings; costly in an abstract
    "this paper describes", "the aim of this study was", "in the present study, we",
    "the present work aims to", "we report here on", "this article reports",
]
REDUNDANT = [
    "successful solution", "completely eliminate", "future plans", "unexpected surprise",
    "currently underway", "past history", "end result", "basic fundamentals",
    "close proximity", "absolutely essential", "each and every", "final outcome",
]


def phrase_re(phrases):
    """Whole-word, case-insensitive, any whitespace between words; offsets are into the original."""
    alts = (r"\s+".join(map(re.escape, p.split())) for p in phrases)
    return re.compile(r"(?<!\w)(?:%s)(?!\w)" % "|".join(alts), re.I)


CLUTTER_RE, ABSTRACT_RE, REDUNDANT_RE = map(phrase_re, (CLUTTER, ABSTRACT_ONLY, REDUNDANT))
WEAK_VERBS = r"(?:provides?|provided|offers?|offered|performs?|performed|conducts?|conducted|" \
             r"makes?|made|achieves?|achieved|obtains?|obtained|gives?|gave|shows?|showed)"
NOMINALIZATION = re.compile(
    rf"\b{WEAK_VERBS}\s+(?:a|an|the)\s+(?:\w+\s+)?\w+(?:tion|sion|ment|sis|ance|ence|ure|al)\s+(?:of|in|to|on)\b",
    re.I)
BE = r"(?:am|is|are|was|were|be|been|being)"
IRREGULAR = ("shown|seen|done|made|taken|given|found|known|drawn|grown|chosen|written|"
             "held|kept|left|built|sent|spent|set|put|run|begun|brought|thought|caught|taught")
PASSIVE = re.compile(rf"\b{BE}\s+(?:not\s+)?(?:\w+ly\s+)?(?:\w+ed|{IRREGULAR})\b", re.I)
EMPTY_OPENER = re.compile(r"(?:^|(?<=[.!?])\s+)(There\s+(?:is|are|was|were)\b[^.!?]*?\b(?:that|who|which)\b"
                          r"|It\s+(?:is|was)\s+\w+(?:\s+\w+)?\s+that\b)")
VAGUE_THIS = re.compile(r"(?:^|(?<=[.!?])\s+)((?:This|These)\s+(?:shows?|suggests?|indicates?|means|"
                        r"demonstrates?|motivates?|leads?|allows?|implies|is|are|was|were|"
                        r"can|could|may|might|has|have)\b)")
RESULT_MARKER = re.compile(r"\b(?:here,?\s+we\s+(?:show|report|demonstrate|find|identify)|we\s+found|"
                           r"we\s+find|we\s+show|we\s+report|we\s+demonstrate|we\s+identify|"
                           r"our\s+(?:results|data|findings)\s+(?:show|demonstrate|reveal|indicate))\b", re.I)
# An acronym token: two or more capitals, optionally a lowercase prefix (qPCR, mRNA), a plural
# s, or hyphen-joined parts (LC-MS). Tokens containing digits are not checked (see the page).
ACRONYM = re.compile(r"(?<![\w-])([a-z]?[A-Z]{2,}(?:-[A-Z]{2,})*)(s?)(?![\w-])")
DEFINITION = re.compile(r"\(\s*([a-z]?[A-Z]{2,}(?:-[A-Z]{2,})*)s?\s*\)")
GLOSSARY = re.compile(r"(?<![\w-])([a-z]?[A-Z]{2,}(?:-[A-Z]{2,})*):\s+([A-Za-z][^;.:\n]*)")
COMMON = {"DNA", "RNA", "mRNA", "PCR", "ATP", "USA", "UK", "EU", "II", "III", "IV", "SD", "SEM",
          "CI", "PDF", "URL", "HTML", "ID", "PMID", "DOI", "UV", "OK", "AM", "PM"}
US_STATES = set("AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE "
                "NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC".split())
SAMPLE = re.compile(r"\b(?:[nN]\s*=\s*\d[\d,]*|\d[\d,]*\s+(?:participants|patients|subjects|"
                    r"mice|rats|animals|samples|cells|donors|individuals|people|cases|controls|adults|"
                    r"children|men|women|volunteers|eyes|plants|larvae|families))\b")
NUM = r"[−–+-]?(?:\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?|\.\d+)"
PERCENT = re.compile(rf"(?<![\w.]){NUM}\s?\\?%")
UNITS = ("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen "
         "fifteen sixteen seventeen eighteen nineteen").split()
TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split()
NUMWORD = r"(?:\d[\d,]*|(?:%s)(?:-(?:%s))?|%s)" % ("|".join(TENS), "|".join(UNITS[1:10]), "|".join(UNITS))
# "45 of 48 ... (92%)": the percentage must close the same clause — no comma, semicolon,
# colon, full stop, bracket or other number in between, and at most 60 characters.
RATIO = re.compile(rf"(?<![\w.])({NUMWORD})\s+(?:of|out\s+of)\s+(?:the\s+|all\s+)?({NUMWORD})\b"
                   r"([^,;:()\d.!?]{0,60}?)\(\s*(\d+(?:\.\d+)?|\.\d+)\s?\\?%\s*\)", re.I)
ABBREV = re.compile(r"\b(?:e\.g|i\.e|et al|etc|vs|cf|approx|ca|Fig|Figs|Eq|Eqs|Ref|Refs|No|Dr|Prof|"
                    r"St|Jr|Sr|Inc|Ltd|Co|al)\.", re.I)
MD_HEADING = re.compile(r"^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$")
TEX_HEADING = re.compile(r"^\s*\\(part|chapter|section|subsection|subsubsection|paragraph)\*?\{([^}]*)\}")
TEX_LEVEL = {"part": 0, "chapter": 1, "section": 2, "subsection": 3, "subsubsection": 4, "paragraph": 5}
STRUCTURED = ("background", "objective", "objectives", "aim", "aims", "purpose", "methods",
              "materials and methods", "design", "setting", "participants", "results", "findings",
              "conclusion", "conclusions", "interpretation", "significance")
PLAIN_HEADING = re.compile(r"^\s*(?:\*\*|__)?\s*(abstract|summary|introduction|discussion|keywords|"
                           r"references|bibliography|acknowledge?ments|%s)\s*:?\s*(?:\*\*|__)?\s*$"
                           % "|".join(STRUCTURED), re.I)
SKIP_SECTION = ("references", "bibliography", "literature cited", "acknowledg", "works cited")
SKIP_ENV = re.compile(r"\\begin\{(equation|align|alignat|flalign|gather|multline|eqnarray|table|tabular|tabularx|"
                      r"verbatim|lstlisting|minted|thebibliography|displaymath|math)\*?\}")


def number(word):
    """'45' -> 45, '1,200' -> 1200, 'Thirty-nine' -> 39, 'twelve' -> 12."""
    w = word.lower().replace(",", "")
    if w.isdigit():
        return int(w)
    if w in UNITS:
        return UNITS.index(w)
    tens, _, unit = w.partition("-")
    return (TENS.index(tens) + 2) * 10 + (UNITS.index(unit) if unit else 0)


def blank(m):
    return " " * len(m.group(0))


def clean(line, tex):
    """Blank out (same length) what a writing review must never touch: math, citations,
    cross-references, inline code, comments."""
    if tex:
        line = re.sub(r"(?<!\\)%.*$", blank, line)
    line = re.sub(r"\$\$.*?\$\$|(?<!\\)\$[^$]*\$|\\\(.*?\\\)|\\\[.*?\\\]", blank, line)
    line = re.sub(r"\\(?:cite\w*|ref|eqref|label|autoref|cref|Cref)\*?(?:\[[^\]]*\])*\{[^}]*\}", blank, line)
    line = re.sub(r"`[^`]*`", blank, line)
    return line


def prose_lines(lines, tex):
    """Yield (line_no, section, in_abstract, raw, cleaned) for prose lines only.

    Skipped: fenced code (``` or ~~~, any length), Markdown table rows that start with |,
    display math opened by a line starting $$ or \\[, LaTeX math, table, verbatim and
    bibliography environments, and everything under a References, Bibliography or
    Acknowledgements heading (subheadings included). Headings below an Abstract heading,
    and plain structured-abstract labels such as "Methods:", stay inside the abstract."""
    fence, env, sec, abstract_level, skip_level, display = None, None, "", None, None, None
    for no, raw in enumerate(lines, 1):
        s = raw.strip()
        if tex and s.startswith("%"):
            continue                                        # a LaTeX comment line
        if fence:
            if re.match(r"^%s+\s*$" % re.escape(fence[0]), s) and len(s.rstrip()) >= len(fence):
                fence = None
            continue
        m = re.match(r"^(`{3,}|~{3,})", s)
        if m:
            fence = m.group(1)
            continue
        if display:                                         # multi-line $$ ... $$ or \[ ... \]
            if display in s:
                display = None
            continue
        if s in ("$$", r"\[") or (s.startswith("$$") and s.count("$$") == 1) or \
                (s.startswith(r"\[") and r"\]" not in s):
            display = "$$" if s.startswith("$$") else r"\]"
            continue
        if env:
            if re.search(r"\\end\{%s\*?\}" % env, raw):
                env = None
            continue
        m = SKIP_ENV.search(raw)
        if m and not re.search(r"\\end\{%s\*?\}" % m.group(1), raw[m.end():]):
            env = m.group(1)
            continue
        if s.startswith("|") or re.match(r"^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$", s):
            continue                                        # Markdown table row or rule
        if re.match(r"\\bibliography\{|\\printbibliography", s):
            continue
        level, name = None, None
        m = MD_HEADING.match(raw)
        if m:
            level, name = len(m.group(1)), m.group(2)
        m = TEX_HEADING.match(raw)
        if m:
            level, name = TEX_LEVEL[m.group(1)], m.group(2)
        m = PLAIN_HEADING.match(raw)
        if m and level is None:
            level, name = 1, m.group(1)
            if abstract_level is not None and name.lower() in STRUCTURED:
                level = abstract_level + 1                  # "Methods:" label inside an abstract
        if s == r"\begin{abstract}":
            level, name = 1, "abstract"
        if s == r"\end{abstract}":
            abstract_level, sec = None, ""
            continue
        if level is not None:
            name = re.sub(r"^(?:[\dIVX]+[.)]?\s+|[\d.]+\s*)", "", name.strip()).strip("*_ :").lower()
            if skip_level is not None and level <= skip_level:
                skip_level = None
            if abstract_level is not None and level <= abstract_level:
                abstract_level = None
            if name.startswith(SKIP_SECTION):
                skip_level = level
            elif name == "abstract" or name == "summary" and abstract_level is None and not sec:
                abstract_level = level
            sec = name
            continue
        if skip_level is not None:
            continue
        yield no, sec, abstract_level is not None, raw, clean(raw, tex)


def paragraphs(body):
    """Join consecutive prose lines of one section into paragraphs. Yields
    (section, in_abstract, raw_text, text, starts): starts[i] is the line of character i."""
    buf, raw_buf, starts, key, prev = [], [], [], None, None
    for no, sec, in_abs, raw, text in body + [(None, None, None, "", "")]:
        if not raw.strip() or (sec, in_abs) != key or (prev is not None and no != prev + 1):
            if buf:
                yield key[0], key[1], " ".join(raw_buf), " ".join(buf), starts
            buf, raw_buf, starts = [], [], []
        if raw.strip():                                     # a math-only line still counts as text
            if buf:
                starts.append(starts[-1])                   # the joining space
            buf.append(text.strip() or " ")
            raw_buf.append(raw.strip())
            starts.extend([no] * len(text.strip() or " "))
        key, prev = (sec, in_abs), no


def expands(acronym, before):
    """Do the words just before '(ACR)' spell it? The first letter must start one of the
    last few words, the remaining letters must follow in order, and at least two letters
    must start words — so 'magnetic resonance imaging (MRI)' counts and
    'we accepted (ACT)' does not."""
    letters = [c.lower() for c in acronym if c.isalpha()]
    words = [w.lower() for w in re.findall(r"[A-Za-z]+", before)[-(len(letters) + 3):]]
    for i, w in enumerate(words):
        if w[0] != letters[0]:
            continue
        rest, pos = " ".join(words[i:])[1:], 0
        for c in letters[1:]:
            pos = rest.find(c, pos) + 1
            if pos == 0:
                break
        else:
            initials = {x[0] for x in words[i:]}
            if sum(c in initials for c in set(letters)) >= min(2, len(set(letters))):
                return True
    return False


def sentence_count(text):
    return len(re.findall(r"[.!?](?=\s+[A-Z(\"'$\\]|\s*$)", ABBREV.sub("", text)))


def scan(path):
    rows = []
    with open(path, encoding="utf-8") as fh:              # read only; the file is never written
        lines = fh.read().splitlines()
    body = list(prose_lines(lines, path.endswith((".tex", ".ltx"))))
    first_use, defined_at, uses = {}, {}, {}
    abstract_words, abstract_sentences, abstract_marker, abstract_line = 0, 0, False, None
    offset = 0                                              # character offset across the file
    for sec, in_abs, raw_text, text, starts in paragraphs(body):
        line_of = lambda i: starts[i]
        for rx, kind in ((CLUTTER_RE, "clutter"), (REDUNDANT_RE, "redundancy")) + \
                        (((ABSTRACT_RE, "clutter"),) if in_abs else ()):
            for m in rx.finditer(text):
                rows.append((line_of(m.start()), 1, kind, re.sub(r"\s+", " ", m.group(0)).lower()))
        for m in EMPTY_OPENER.finditer(text):
            rows.append((line_of(m.start(1)), 1, "empty-opener", m.group(1)[:60]))
        for m in NOMINALIZATION.finditer(text):
            rows.append((line_of(m.start()), 2, "smothered-verb", m.group(0)))
        for m in PASSIVE.finditer(text):
            rows.append((line_of(m.start()), 2, "passive" + ("-methods" if "method" in sec else ""), m.group(0)))
        for m in VAGUE_THIS.finditer(text):
            rows.append((line_of(m.start(1)), 3, "vague-this", m.group(1)))
        for m in DEFINITION.finditer(text):
            if expands(m.group(1), text[max(0, m.start() - 200):m.start()]):
                defined_at.setdefault((in_abs, m.group(1)), offset + m.start())
        for m in GLOSSARY.finditer(text):
            if expands(m.group(1), m.group(2)[:200]) or expands(m.group(1), " " + m.group(2)[:200]):
                defined_at.setdefault((in_abs, m.group(1)), offset + m.start())
        for m in ACRONYM.finditer(text):
            a = m.group(1)
            if a in COMMON:
                continue
            if a in US_STATES and re.search(r"[A-Z][a-z]+,\s*$", text[:m.start()]):
                continue                                    # "St. Louis, MO"
            first_use.setdefault((in_abs, a), (offset + m.start(), line_of(m.start())))
            uses[a] = uses.get(a, 0) + 1
        for m in SAMPLE.finditer(text):
            rows.append((line_of(m.start()), 5, "sample-size", m.group(0)))
        for m in RATIO.finditer(text):
            n, d, stated = number(m.group(1)), number(m.group(2)), m.group(4)
            at = line_of(m.start())
            if d == 0:
                rows.append((at, 5, "percent-arithmetic", f"{m.group(1)} of {m.group(2)}: denominator is zero"))
            elif n > d:
                rows.append((at, 5, "percent-arithmetic", f"{m.group(1)} of {m.group(2)}: part exceeds whole"))
            else:
                decimals = len(stated.partition(".")[2])
                exact = Fraction(100 * n, d)
                if abs(exact - Fraction(stated)) > Fraction(1, 2 * 10 ** decimals):
                    rows.append((at, 5, "percent-arithmetic",
                                 f"{m.group(1)} of {m.group(2)} is {float(exact):.{decimals + 1}f}%, text says {stated}%"))
        for m in PERCENT.finditer(text):
            rows.append((line_of(m.start()), 5, "percent", m.group(0).replace("\\", "")))
        if in_abs:
            abstract_line = abstract_line or starts[0]
            abstract_words += len(raw_text.split())
            abstract_sentences += sentence_count(raw_text)
            abstract_marker = abstract_marker or bool(RESULT_MARKER.search(text))
        offset += len(text) + 1
    for (in_abs, a), (pos, line) in sorted(first_use.items(), key=lambda kv: kv[1]):
        d = defined_at.get((in_abs, a))
        if d is None or d > pos:
            rows.append((line, 4, "acronym-undefined", f"{a} (first use in {'abstract' if in_abs else 'main text'})"))
    for a, n in sorted(uses.items()):
        if n == 1:
            pos_line = first_use.get((False, a)) or first_use.get((True, a))
            rows.append((pos_line[1], 4, "acronym-used-once", a))
    if abstract_line:
        rows.append((abstract_line, 0, "abstract-length",
                     f"{abstract_words} words, {abstract_sentences} sentences"))
        if not abstract_marker:
            rows.append((abstract_line, 0, "abstract-no-result-marker",
                         "no 'Here we show' / 'We found' style phrase"))
    return sorted(set(rows), key=lambda r: (r[0], r[1], r[2], r[3]))


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    for path in sys.argv[1:]:
        for no, pss, kind, text in scan(path):
            print(f"{path}:{no}\t{pss}\t{kind}\t{text}")
PRESCAN_EOF

python3 -I -B - <<'TESTS_EOF' || exit 1
import http.client, importlib.util, re, sys, textwrap, urllib.request, xml.etree.ElementTree as ET

sys.dont_write_bytecode = True

spec = importlib.util.spec_from_file_location("prescan", "sciwrite_prescan.py")
prescan = importlib.util.module_from_spec(spec)
spec.loader.exec_module(prescan)

# ---- Check 1: an invented passage with known problems planted, plus decoys that must stay quiet.
# The 45-of-48 (92%) error and the 39-of-44 (89%) decoy are reused from the upstream sciwrite
# test passages (CC BY 4.0).
DRAFT = textwrap.dedent("""\
    # Medium-chain triglycerides and hepatic FAO in CPT1A-deficient mice

    ## Abstract

    Fatty acid oxidation is the main source of energy in the fasting liver. This paper
    describes a study of hepatic FAO in mice lacking CPT1A. We fed 48 mice a
    medium-chain diet for 4 weeks and measured ketone bodies (e.g. beta-hydroxybutyrate)
    after an overnight fast. Ketone bodies were compared between genotypes.

    ## Methods

    We studied 46 mice ($n = 50$ were bred). Livers were collected after a 16-hour fast. In
    order to measure fatty acid oxidation (FAO), we performed an analysis of radiolabelled
    palmitate in liver homogenates. Mitochondrial DNA was quantified by qPCR, and SIRT3
    was measured by immunoblot. Imaging was performed (CT). There are several studies that
    have reported tubulin polymerization in hepatocytes; we did not measure it.

    | Group | n | in order to |
    |-------|---|-------------|
    | KO    | 44 | 92% |

    ## Results

    Due to the fact that knockout mice could not oxidise long-chain fatty acids, FAO was
    low in every knockout liver. Thirty-nine of the 44 knockout mice (89%) and 45 of
    the 48 controls (92%) survived the fast. This shows that the diet was tolerated. The
    difference in survival was not significant.

    ## References

    1. Smith A. In order to understand the liver. J Hepatol. 2020.
    """)
DRAFT_FILE = "sciwrite_tryit_draft.md"
open(DRAFT_FILE, "w").write(DRAFT)
rows = prescan.scan(DRAFT_FILE)
for r in rows:
    print(*r, sep="\t")
found = {(r[0], r[2], r[3]) for r in rows}
kinds = [(r[2], r[3]) for r in rows]

def has(line, kind, text):
    if not ((line, kind, text) in found): raise AssertionError(f"missing: line {line} {kind} {text!r}")

# Planted problems, each at the line it starts on.
has(5, "clutter", "this paper describes")                  # abstract only; split across lines 5-6
has(12, "clutter", "in order to")                          # split across lines 12-13
has(13, "smothered-verb", "performed an analysis of")
has(15, "empty-opener", "There are several studies that")   # split across lines 15-16
has(15, "acronym-undefined", "CT (first use in main text)") # bare brackets are not a definition
has(24, "clutter", "due to the fact that")
has(25, "percent-arithmetic", "45 of 48 is 93.8%, text says 92%")
has(26, "vague-this", "This shows")
has(6, "acronym-undefined", "FAO (first use in abstract)")  # defined only in Methods
has(14, "acronym-undefined", "qPCR (first use in main text)")
has(5, "abstract-no-result-marker", "no 'Here we show' / 'We found' style phrase")
has(12, "passive-methods", "were collected")
has(6, "sample-size", "48 mice")
has(12, "sample-size", "46 mice")

# Decoys: none of these may produce a row.
if not (not any(k == "percent-arithmetic" and t.startswith("Thirty-nine") for k, t in kinds)):
    raise AssertionError("39/44 = 88.6% rounds to 89%")
if not (not any("polymerization" in t for k, t in kinds)):
    raise AssertionError("a field term is not a smothered verb")
if not (not any(k == "acronym-undefined" and t.startswith(("FAO (first use in main", "DNA", "SIRT3", "CPT1A"))
               for k, t in kinds)):
    raise AssertionError("defined, common, or a symbol with digits")
if not (not any(t == "n = 50" for k, t in kinds)):
    raise AssertionError("inside $...$ math, which a review never touches")
if not (not any(18 <= line <= 20 for line, *_ in rows)): raise AssertionError("nothing from the table")
if not (not any(line >= 31 for line, *_ in rows)): raise AssertionError("nothing from the reference list")

# Exact counts, so a kind of row that stops firing (or starts firing on a decoy) fails here.
EXPECTED = {"abstract-length": 1, "abstract-no-result-marker": 1, "acronym-undefined": 3,
            "acronym-used-once": 2, "clutter": 3, "empty-opener": 1, "passive": 2,
            "passive-methods": 5, "percent": 2, "percent-arithmetic": 1, "sample-size": 3,
            "smothered-verb": 1, "vague-this": 1}
got = {}
for r in rows:
    got[r[2]] = got.get(r[2], 0) + 1
if not (got == EXPECTED): raise AssertionError(f"row counts by kind changed: {got}")
if not (len(rows) == 26): raise AssertionError(len(rows))

# Abstract length: words counted as written, and "e.g." does not end a sentence.
abstract = DRAFT.split("## Abstract")[1].split("## Methods")[0]
has(5, "abstract-length", f"{len(abstract.split())} words, 4 sentences")

# The abstract above states no result, and the row fires. A result with a marker clears it.
with_result = DRAFT.replace("Ketone bodies were compared between genotypes.",
                            "Here we show that ketone levels rose in knockout mice fed the diet.")
open(DRAFT_FILE, "w").write(with_result)
if not (not any(r[2] == "abstract-no-result-marker" for r in prescan.scan(DRAFT_FILE))): raise AssertionError
# The limit, asserted so nobody mistakes the row for more than it is: a marker with no result
# also clears it. The row detects a phrase, not a finding.
no_result = DRAFT.replace("Ketone bodies were compared between genotypes.", "Here we report the protocol.")
open(DRAFT_FILE, "w").write(no_result)
if not (not any(r[2] == "abstract-no-result-marker" for r in prescan.scan(DRAFT_FILE))): raise AssertionError
print(f"check 1: {len(rows)} candidate rows; all checks passed")

# ---- Check 2: a real CC BY article from Europe PMC. A failed fetch fails the block.
PMCID = "PMC11757131"
url = f"https://www.ebi.ac.uk/europepmc/webservices/rest/{PMCID}/fullTextXML"
try:
    with urllib.request.urlopen(url, timeout=120) as resp:
        root = ET.fromstring(resp.read())
    front_abstract = root.find(".//front//abstract")
    body = root.find(".//body")
    if front_abstract is None or body is None:
        raise ValueError("response has no <abstract> or no <body>")
except (OSError, http.client.HTTPException, ET.ParseError, ValueError) as exc:  # network, HTTP, truncated read, shape
    sys.exit(f"check 2 FAILED: could not get {PMCID} from Europe PMC: {exc}")
flat = lambda el: re.sub(r"\s+", " ", "".join(el.itertext())).strip()
abstract = " ".join(flat(p) for p in front_abstract.iter("p"))
lines = ["## Abstract", "", abstract, ""]
for sec in body.findall("sec"):
    title = sec.find("title")
    lines += [f"## {flat(title) if title is not None else 'Untitled'}", ""]
    for p in sec.iter("p"):
        lines += [flat(p), ""]
lines += ["## References", "", "1. In order to keep this line, a review must skip it.", ""]
ARTICLE_FILE = "sciwrite_tryit_article.md"
open(ARTICLE_FILE, "w").write("\n".join(lines))

# Independent of the scanner: the body is really there, and it is what the scanner reads.
body_text = " ".join(flat(p) for p in body.iter("p"))
body_words = len(body_text.split())
if not (body_words > 2000): raise AssertionError(f"check 2 FAILED: body has only {body_words} words")
scanned = " ".join(raw for _, _, _, raw, _ in prescan.prose_lines(lines, False))
for known in ("Dulbecco’s modified Eagle’s F12 Ham medium", "in terms of fatty acid oxidation"):
    if not (known in body_text):
        raise AssertionError(f"check 2 FAILED: known passage missing from the article body: {known!r}")
    if not (known not in abstract):
        raise AssertionError(f"check 2 FAILED: known passage is in the abstract, so it proves nothing about the body: {known!r}")
    if not (known in scanned): raise AssertionError(f"check 2 FAILED: known body text not scanned: {known!r}")
if not (len(scanned.split()) >= 0.95 * (body_words + len(abstract.split()))):
    raise AssertionError("scanner skipped body text")
if not ("In order to keep this line" not in scanned): raise AssertionError("the reference list was scanned")

rows = prescan.scan(ARTICLE_FILE)
clutter_line = next(i for i, l in enumerate(lines, 1) if "in terms of fatty acid oxidation" in l)
if not ((clutter_line, 1, "clutter", "in terms of") in {r for r in rows}):
    raise AssertionError("known phrase not reported on its line")
if not (any(r[2] == "abstract-length" and r[3].startswith(f"{len(abstract.split())} words") for r in rows)):
    raise AssertionError
counts = {}
for r in rows:
    counts[r[2]] = counts.get(r[2], 0) + 1
print(PMCID, dict(sorted(counts.items())))
print("check 2: all checks passed")
TESTS_EOF

echo "pre-scan ready: $d/sciwrite_prescan.py"
```

**Expect**

Invariants — true whatever the input, so a failure means the tool is wrong:

```text
check 1: 26 candidate rows; all checks passed
check 2: all checks passed
pre-scan ready: <the temporary directory>/sciwrite_prescan.py
```

Check 1 prints its 26 rows first and asserts the exact count of each kind, so a kind that
stops firing, or starts firing on a decoy, fails the block. The rows include "were bred" and
"was tolerated" — real passives, left for the reviewer. Note what the tool leaves to you: it lists "48 mice" in the abstract and
"46 mice" in the Methods and says nothing about them. They may be an error or two different
groups (mice fed versus mice studied); the review asks the author which, under Pass 5, and does
not guess.

Check 2 asserts, without relying on the scanner, that the article body has more than 2,000
words, and that two known passages — one in the Methods, one in the Discussion — are in the
body, are not in the abstract, and are in the text the scanner reads; that at least 95% of the article's words are scanned; and that
the reference list is not. It then asserts that the scanner reports the known phrase "in terms
of" on the line where an independent search finds it, and that the abstract's word count
matches an independent count.

Observed 2026-12-13, Python 3.14.6 — check 2's counts per kind. These move if Europe PMC
re-renders the article or the tool's patterns change, so a mismatch is drift to look at, not a
failure:

```text
PMC11757131 {'abstract-length': 1, 'abstract-no-result-marker': 1, 'acronym-undefined': 15, 'acronym-used-once': 8, 'clutter': 2, 'passive': 33, 'passive-methods': 40, 'percent': 10, 'sample-size': 2, 'smothered-verb': 1, 'vague-this': 6}
```

Two things in that line are worth reading. The article states its results plainly, yet
`abstract-no-result-marker` fires, because none of its sentences uses a marker phrase: the row
is a prompt to look, not a verdict. And the 15 `acronym-undefined` rows include protein names
the abstract uses without expansion (ACSL, CAD) alongside reagent names most readers know.
Judging which is which is the review.

## Reference files

- `references/sections.md` — what the Introduction, Methods, Results and Discussion must each
  do, and the tense conventions across them. Read in full and section mode.
