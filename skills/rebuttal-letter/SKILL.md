---
name: rebuttal-letter
description: Turn a decision letter and the author's own decisions into a point-by-point response to reviewers — every comment quoted verbatim and answered, with where each change sits and reasons for any disagreement.
category: communication
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [publishing, peer-review, manuscript]
covers: [rebuttal letter, response to reviewers, response to referees, point-by-point response, revision, revised manuscript, decision letter, major revision, minor revision, reviewer comments, referee report, resubmission, cover letter, transparent peer review]
datasets: []
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-13
  against: Python 3.14.6 and Python 3.9.6, standard library only
  executed: 4
  unverified: 0
---
# Writing the response to reviewers

After review, the revised manuscript goes back with a letter that answers every reviewer
comment. Editors read that letter before they read the revision, and reviewers often read
only the parts that answer them. A clear letter helps the case for acceptance. A letter that
skips a point, paraphrases a reviewer or argues with them makes acceptance less likely.

This skill does the bookkeeping and leaves the substance with the author:

1. Split the decision letter into numbered comments, each quoted verbatim.
2. Record the author's decision on each one: what changed and where, or why not.
3. Build the letter and a summary table from those decisions, and refuse to build while any
   answer lacks a location or a reason.

## What this skill will not do

**It does not decide how to answer a reviewer, and it does not invent work.** Every response
in the letter is the author's own wording, or a cross-reference to another answer. If the
author has not said what they did about a comment, that response is left blank and listed in
the summary. Do not fill it in. A rebuttal that claims an experiment that was never run, or a
change that is not in the manuscript, is a misrepresentation to the journal, and it will be
found when a reviewer checks the revision.

The agent's job is to ask, record and check:

- **Ask** the author about each comment in turn: did you change something, and where? If not,
  why not?
- **Record** the answer in the author's words. Tightening the grammar is fine. Adding facts is
  not.
- **Check** that every comment has an answer, that every change has a location, and that every
  refusal has a reason.

It also does not judge whether a reviewer is right. That decision stays with the author. If
the author thinks a reviewer is biased or has badly misread the work, the usual first step is
to contact the editor before writing the letter.

## Setup

Python 3.8 or later, standard library only. The decision letter has to be plain text. Copy it
from the journal's email or portal, or save a .docx as plain text. Check that nothing was
lost in the copy: some portals break a long report into several pages.

Write the helper into the project:

```bash
cat > rebuttal.py <<'EOF'
"""Split a decision letter into numbered reviewer comments, then build a
point-by-point rebuttal from the author's own decisions. Standard library only."""
import json, re, sys

REVIEWER = re.compile(r'^\W*(?i:reviewer|referee)(?:\s+#?\s*|\s*#\s*)([0-9]+|[A-Z])(?![A-Za-z0-9])')
EDITOR = re.compile(r'^\W*(editor|editorial)(\'s)?\s*(comments?|remarks?|requests?)?\W*$', re.I)
NUMBERED = re.compile(r'^\s*(?:\(?(\d{1,3})[.)]\s+|comment\s+(\d{1,3})\s*[:.]\s*|(\d{1,3})\s*[-–—]\s+)', re.I)
ACTIONS = {'changed', 'clarified', 'disagree', 'cannot', 'see', 'noted'}


def split(text):
    """Return (comments, unassigned_lines). Comment text is kept verbatim."""
    blocks, current, unassigned = [], None, []
    for line in text.splitlines():
        m, e = REVIEWER.match(line), EDITOR.match(line)
        # a heading is short or ends like one; "Reviewer 2 raises..." inside a paragraph is not
        heading = line.rstrip().endswith((':', ')', '*')) or len(line.strip()) <= 20
        if (m or e) and heading:
            prefix = f'R{m.group(1)}' if m else 'E'
            # a second heading for the same reviewer (e.g. "Remarks on code availability") continues that block
            current = next((b for b in blocks if b['prefix'] == prefix), None)
            if current is None:
                current = {'who': f'Reviewer {m.group(1)}' if m else 'Editor', 'prefix': prefix, 'lines': []}
                blocks.append(current)
        elif current is None:
            if line.strip():
                unassigned.append(line)
        else:
            current['lines'].append(line)
    comments = []
    for b in blocks:
        items, item, numbered = [], None, any(NUMBERED.match(l) for l in b['lines'])
        for line in b['lines']:
            m = NUMBERED.match(line) if numbered else None
            if m:
                item = {'n': int(next(g for g in m.groups() if g)), 'lines': [line[m.end():]]}
                items.append(item)
            elif not line.strip():
                if not numbered:
                    item = None
                elif item is not None:
                    item['lines'].append('')
            else:
                if item is None:
                    # unnumbered paragraph: before the first number it is the reviewer's general remarks (n=0)
                    item = {'n': None if not numbered else 0, 'lines': []}
                    items.append(item)
                item['lines'].append(line)
        auto = 0
        for it in items:
            body = '\n'.join(it['lines']).strip()
            if not body:
                continue
            if it['n'] is None:
                auto += 1
                it['n'] = auto
            comments.append({'id': f"{b['prefix']}.{it['n']}", 'who': b['who'], 'text': body})
    ids = [c['id'] for c in comments]
    dupes = sorted({i for i in ids if ids.count(i) > 1})
    if dupes:
        raise ValueError(f'repeated comment numbers within one reviewer: {dupes}; renumber the source by hand')
    return comments, unassigned


def check(comments, notes):
    """Return (problems, outstanding). Nothing here writes response text."""
    by_id = {c['id']: c for c in comments}
    resp = notes.get('responses', {})
    problems, outstanding = [], [c['id'] for c in comments if c['id'] not in resp]
    for cid, r in resp.items():
        if cid not in by_id:
            problems.append(f'{cid}: no such comment in the decision letter')
            continue
        a = r.get('action')
        if a not in ACTIONS:
            problems.append(f'{cid}: action {a!r} is not one of {sorted(ACTIONS)}')
            continue
        if a in ('changed', 'clarified') and not r.get('where'):
            problems.append(f'{cid}: says {a} but gives no location (figure panel, page or line)')
        if a in ('disagree', 'cannot') and not r.get('reason'):
            problems.append(f'{cid}: says {a} but gives no reason')
        if a == 'see':
            t = r.get('see')
            if t not in resp or t not in by_id:
                problems.append(f'{cid}: refers to {t!r}, which has no response of its own')
            elif resp[t].get('action') == 'see':
                problems.append(f'{cid}: refers to {t}, which is itself a cross-reference')
        if a != 'see' and not (r.get('response') or '').strip():
            problems.append(f'{cid}: has an action but no response text from the author')
        if re.search(r'reviewers?[ -]only|for (the )?reviewers', r.get('response', ''), re.I) and not r.get('reason'):
            problems.append(f'{cid}: shows a figure to reviewers only without saying why it is not in the paper')
    return problems, outstanding


def response_text(cid, r, resp, comments, with_where=True):
    a = r['action']
    parts = []
    if a == 'see':
        t = r['see']
        who = next(c['who'] for c in comments if c['id'] == t)
        parts.append(f'Please see our response to {who}, point {t.split(".")[1]} ({t}).')
        if r.get('response'):
            parts.append(r['response'].strip())
    else:
        parts.append(r['response'].strip())
        if a in ('disagree', 'cannot'):
            parts.append(r['reason'].strip())
    if with_where and r.get('where'):
        parts.append(f'Changed: {r["where"].strip()}.')
    return ' '.join(parts)


def build(comments, notes):
    problems, outstanding = check(comments, notes)
    if problems:
        raise ValueError('fix these in the notes before building:\n  ' + '\n  '.join(problems))
    resp = notes.get('responses', {})
    out = [f"Dear {notes['editor']},", '',
           f"Thank you for the reviews of our manuscript “{notes['title']}”. "
           'Our point-by-point responses follow. Reviewer comments are quoted in italics; '
           'new or changed text in the revised manuscript is highlighted.', '']
    if notes.get('major_changes'):
        out += ['**Major changes**', ''] + [f'- {m}' for m in notes['major_changes']] + ['']
    who = None
    for c in comments:
        if c['who'] != who:
            who = c['who']
            out += [f'## {who}', '']
        out += [f"**{c['id']}**", ''] + ['> *' + l + '*' if l.strip() else '>' for l in c['text'].splitlines()] + ['']
        if c['id'] in resp:
            out += [response_text(c['id'], resp[c['id']], resp, comments), '']
        else:
            out += ['']
    if notes.get('signed'):
        out += ['Sincerely,', '', notes['signed']]
    letter = '\n'.join(out).rstrip() + '\n'

    def cell(s):
        return ' '.join(s.split()).replace('|', '\\|')
    rows = ['| ID | Reviewer comment | Response | Where it changed |', '|---|---|---|---|']
    for c in comments:
        r = resp.get(c['id'])
        short = cell(c['text'])
        short = short if len(short) <= 120 else short[:117] + '...'
        rows.append(f"| {c['id']} | {short} | {cell(response_text(c['id'], r, resp, comments, with_where=False)) if r else ''} | {cell(r.get('where', '')) if r else ''} |")
    table = '\n'.join(rows) + '\n'

    counts = {}
    for r in resp.values():
        counts[r['action']] = counts.get(r['action'], 0) + 1
    summ = [f"{len(comments)} reviewer comments split from the decision letter; {len(resp)} answered, {len(outstanding)} left blank.",
            'Actions: ' + ', '.join(f'{k} {v}' for k, v in sorted(counts.items())) + '.']
    if outstanding:
        summ.append('Blank, because the author gave no decision for them: ' + ', '.join(outstanding) + '.')
    summ.append('Every response is the author’s own text; the skill added only the cross-reference and “Changed:” wording.')
    return letter, table, '\n'.join(summ) + '\n'


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'split' and len(sys.argv) == 3:
        try:
            comments, unassigned = split(open(sys.argv[2], encoding='utf-8').read())
        except ValueError as err:
            sys.exit(str(err))
        json.dump(comments, sys.stdout, indent=2, ensure_ascii=False)
        print()
        print(f'{len(comments)} comments; {len(unassigned)} line(s) before the first reviewer or editor heading were not split '
              '(read them for editor requests)', file=sys.stderr)
    elif cmd == 'build' and len(sys.argv) == 5:
        comments = json.load(open(sys.argv[2], encoding='utf-8'))
        notes = json.load(open(sys.argv[3], encoding='utf-8'))
        try:
            letter, table, summary = build(comments, notes)
        except ValueError as err:
            sys.exit(str(err))
        stem = sys.argv[4]
        for suffix, text in (('letter', letter), ('table', table), ('summary', summary)):
            open(f'{stem}-{suffix}.md', 'w', encoding='utf-8').write(text)
        print(summary, end='')
    else:
        sys.exit('usage: rebuttal.py split DECISION.txt > comments.json\n'
                 '       rebuttal.py build comments.json notes.json OUTSTEM')
EOF
python3 rebuttal.py 2>&1 | head -1
```

The last line prints the usage message, which confirms the file was written.

## Step 1 — split the decision letter

```bash
python3 rebuttal.py split decision.txt > comments.json
```

The helper reads two kinds of heading:

- **Reviewer headings:** `Reviewer #1`, `Reviewer 2`, `Referee A`, and portal headings such as
  `Reviewer #1 (Remarks to the Author):`.
- **Editor headings:** `Editor comments:`, `Editorial requests` and similar.

A line counts as a heading only when it is short or ends in a colon, parenthesis or asterisk.
"Reviewer 2 raises a related point" inside a paragraph is not a heading. A second heading
for the same reviewer, such as a separate code-availability section, continues that
reviewer's numbering.

Inside each block it splits on the reviewer's own numbering: `1.`, `1)`, `(1)`, `Comment 1:`
or `1 –`. Text before the first number becomes point 0, the reviewer's general remarks, and
it gets an answer too. When a reviewer uses no numbers at all, each paragraph becomes one
point, numbered in order. Comment text is kept exactly as written.

**Read the line count it prints on stderr.** Lines before the first heading are not split.
Usually that is just the greeting, but some editors put their own requests there. If they
did, add an `Editor comments:` heading above them and split again. An editor's request that
goes unanswered is the most expensive omission a rebuttal can make.

**Then check the split against the letter.** Count the reviewers and their points, and
compare the first and last words of each comment with the original. If a reviewer restarts
their numbering partway through (a "minor points" list that starts again at 1), the helper
stops with "repeated comment numbers". Renumber those points in `decision.txt`, for example
to 101, 102, and note this in the summary. Do not let it guess.

## Step 2 — record the author's decisions

For each comment, ask the author what they did. Write the answers to `notes.json`:

```json
{
  "editor": "Dr. Okafor",
  "title": "SIRT3 loss raises hepatic acetylation during fasting",
  "signed": "Ana Rivera, on behalf of all authors",
  "major_changes": ["Added mass-spectrometry confirmation of the acetylation increase (new Fig. 2d)."],
  "responses": {
    "R1.0": {"action": "noted", "response": "We thank the reviewer for the summary."},
    "R1.1": {"action": "changed", "response": "We quantified acetyl-lysine peptides by LC-MS/MS in the same liver samples; the increase matches the western blots.", "where": "new Fig. 2d; Methods, p. 14, lines 301-318"},
    "R1.2": {"action": "clarified", "response": "We chose 16 h because longer fasts cause weight loss above our ethics limit, and now say so.", "where": "Methods, p. 13, lines 288-290"},
    "R2.1": {"action": "see", "see": "R1.1"},
    "R2.2": {"action": "disagree", "response": "We respectfully disagree that a second strain is needed for the central claim.", "reason": "The SIRT3 knockout is only available on C57BL/6J, and backcrossing to a second strain would take over a year; we added this to the limitations paragraph."}
  }
}
```

Each response takes one action:

| action | means | also needs |
|---|---|---|
| `changed` | the manuscript changed in response | `where`: a figure panel, page and line numbers, or a supplementary file |
| `clarified` | the text now explains something it already did | `where` |
| `disagree` | the author keeps the original and explains why | `reason` |
| `cannot` | the suggested work is not feasible, or would not improve the paper | `reason` |
| `see` | the same point was answered for another reviewer | `see`: that comment's id |
| `noted` | an acknowledgement, usually for a reviewer's summary | nothing else |

`major_changes` is a short list for the top of the letter, so the editor can see the scope of
the revision before the detail. It must include anything the editor asked for.

Some practical points:

- **When a reviewer's meaning is unclear, say so** in the response, give the interpretation
  the author answered, and answer that.
- **Give locations instead of pasted text.** "New Fig. 2d; p. 14, lines 301–318" is enough,
  because the revised manuscript highlights its changes. Pasting whole changed paragraphs
  makes the letter long and adds nothing.
- **Figures for reviewers only** need a reason: why the figure is not at least supplementary
  (unpublished collaborator data, data held for another paper). The helper refuses a
  response that mentions one without a `reason`.
- **Do not paste figures from published papers.** Cite them and link to them instead. Some
  journals publish the rebuttal with the paper, and a reproduced figure can be a copyright
  problem.

## Step 3 — group repeated points

When two reviewers raise the same issue, answer it once in full and point the second at the
first: `{"action": "see", "see": "R1.1"}`. The letter then says "Please see our response to
Reviewer 1, point 1". A short `response` alongside the cross-reference is allowed when the
second reviewer added something of their own. A cross-reference must point at a full answer,
not at another cross-reference, and the helper refuses chains.

## Step 4 — build and check

```bash
python3 rebuttal.py build comments.json notes.json rebuttal
```

The helper stops with a list of problems if any response:

- names a comment that is not in the decision letter;
- uses an action outside the table above;
- says `changed` or `clarified` without a `where`;
- says `disagree` or `cannot` without a `reason`;
- cross-references a comment that has no full answer;
- has an action but no response text;
- mentions a reviewers-only figure without a reason.

Fix the notes, with the author, and build again. Comments with no entry at all are not an
error. They come out blank and are listed in the summary, so a partly finished letter can be
reviewed while the remaining decisions are made.

It writes three files:

- `rebuttal-letter.md`: the letter. Opening, major changes, then each reviewer's comments
  quoted in italics with the response under each.
- `rebuttal-table.md`: one row per comment, with columns for comment, response and where it
  changed. Use it for checking, or for journals that want a table.
- `rebuttal-summary.md`: counts, the blank comments, and what the helper wrote itself (only
  the cross-reference sentences and the "Changed:" location wording).

## Step 5 — read it before it goes

The helper checks completeness, not tone. Read the letter as the reviewer will:

- **Be polite, and never sarcastic.** Nothing makes a reviewer less willing to accept a paper
  than feeling their knowledge was insulted. That includes a reviewer who has misunderstood
  the work. Say what was unclear and how the text now prevents it.
- **Answer every point, especially the ones the author disagrees with.** A point that is
  ignored reads as conceded or dismissed. The `disagree` and `cannot` rows are where the
  explanation has to be strongest.
- **Be brief.** Explain the change and where it is, then stop. A short thank-you for the
  review as a whole is enough; thanking every comment is not needed.
- **Keep the reviewer's words.** Don't summarise or reword the comment. The helper quotes it
  verbatim, so keep it that way when editing.
- **Assume the letter may be published.** Some journals publish the review file with the
  paper. Leave out anything that should not be public, or ask the editor about redaction.

The portal may limit length or formatting. If so, paste the table or a plain version of the
letter, and say in the summary what was dropped.

## What to hand back

1. `rebuttal-letter.md`, ready for the author to edit and submit.
2. `rebuttal-table.md`.
3. A separate summary for the author, built from `rebuttal-summary.md`. It covers:
   - **Blank comments:** every comment left blank, and why.
   - **Unsplit text:** any lines before the first heading, and whether they held editor
     requests.
   - **Renumbering:** anything renumbered by hand in Step 1.
   - **Edits:** every place the agent edited the author's wording beyond grammar.

   The author reads this summary to catch a misread comment before it reaches the editor.

## Limits

- The split relies on headings and numbering. A report with no headings, or with comments
  run together in one paragraph, needs a person to split it. Mark the reviewers and numbers
  in `decision.txt` by hand and run Step 1 again.
- The checks are mechanical. A `where` that points to the wrong page, or a reason that does not
  hold up, passes. Only the author can check that the manuscript says what the letter claims.
- The helper writes Markdown. Converting it to the journal's format (Word, a portal text box)
  is a separate step, and the italic quoting can be lost in a plain-text box. If it is, put
  the reviewer's text in quotation marks instead.
- Related skills: `journal-selection` and `reviewer-scouting` come before submission, and
  `paperpush` fills the submission portal. This skill comes after review.

## Try it

**Data.** A synthetic decision letter, generated inline. Real decision letters are
confidential correspondence and are rarely published as plain text, so there is no public
one to test against. It has two reviewers and five points: a general summary, a request for a
second method, a request for justification, a point repeated by the second reviewer, and a
request the authors decline. Nothing is fetched (`datasets: []`).

**Run.** The block is self-contained. It works in a fresh temporary directory and writes its
own copy of the helper, which is the same file as in Setup. If you change the helper, change
both copies.

```bash
set -e
cd "$(mktemp -d)"
cat > rebuttal.py <<'EOF'
"""Split a decision letter into numbered reviewer comments, then build a
point-by-point rebuttal from the author's own decisions. Standard library only."""
import json, re, sys

REVIEWER = re.compile(r'^\W*(?i:reviewer|referee)(?:\s+#?\s*|\s*#\s*)([0-9]+|[A-Z])(?![A-Za-z0-9])')
EDITOR = re.compile(r'^\W*(editor|editorial)(\'s)?\s*(comments?|remarks?|requests?)?\W*$', re.I)
NUMBERED = re.compile(r'^\s*(?:\(?(\d{1,3})[.)]\s+|comment\s+(\d{1,3})\s*[:.]\s*|(\d{1,3})\s*[-–—]\s+)', re.I)
ACTIONS = {'changed', 'clarified', 'disagree', 'cannot', 'see', 'noted'}


def split(text):
    """Return (comments, unassigned_lines). Comment text is kept verbatim."""
    blocks, current, unassigned = [], None, []
    for line in text.splitlines():
        m, e = REVIEWER.match(line), EDITOR.match(line)
        # a heading is short or ends like one; "Reviewer 2 raises..." inside a paragraph is not
        heading = line.rstrip().endswith((':', ')', '*')) or len(line.strip()) <= 20
        if (m or e) and heading:
            prefix = f'R{m.group(1)}' if m else 'E'
            # a second heading for the same reviewer (e.g. "Remarks on code availability") continues that block
            current = next((b for b in blocks if b['prefix'] == prefix), None)
            if current is None:
                current = {'who': f'Reviewer {m.group(1)}' if m else 'Editor', 'prefix': prefix, 'lines': []}
                blocks.append(current)
        elif current is None:
            if line.strip():
                unassigned.append(line)
        else:
            current['lines'].append(line)
    comments = []
    for b in blocks:
        items, item, numbered = [], None, any(NUMBERED.match(l) for l in b['lines'])
        for line in b['lines']:
            m = NUMBERED.match(line) if numbered else None
            if m:
                item = {'n': int(next(g for g in m.groups() if g)), 'lines': [line[m.end():]]}
                items.append(item)
            elif not line.strip():
                if not numbered:
                    item = None
                elif item is not None:
                    item['lines'].append('')
            else:
                if item is None:
                    # unnumbered paragraph: before the first number it is the reviewer's general remarks (n=0)
                    item = {'n': None if not numbered else 0, 'lines': []}
                    items.append(item)
                item['lines'].append(line)
        auto = 0
        for it in items:
            body = '\n'.join(it['lines']).strip()
            if not body:
                continue
            if it['n'] is None:
                auto += 1
                it['n'] = auto
            comments.append({'id': f"{b['prefix']}.{it['n']}", 'who': b['who'], 'text': body})
    ids = [c['id'] for c in comments]
    dupes = sorted({i for i in ids if ids.count(i) > 1})
    if dupes:
        raise ValueError(f'repeated comment numbers within one reviewer: {dupes}; renumber the source by hand')
    return comments, unassigned


def check(comments, notes):
    """Return (problems, outstanding). Nothing here writes response text."""
    by_id = {c['id']: c for c in comments}
    resp = notes.get('responses', {})
    problems, outstanding = [], [c['id'] for c in comments if c['id'] not in resp]
    for cid, r in resp.items():
        if cid not in by_id:
            problems.append(f'{cid}: no such comment in the decision letter')
            continue
        a = r.get('action')
        if a not in ACTIONS:
            problems.append(f'{cid}: action {a!r} is not one of {sorted(ACTIONS)}')
            continue
        if a in ('changed', 'clarified') and not r.get('where'):
            problems.append(f'{cid}: says {a} but gives no location (figure panel, page or line)')
        if a in ('disagree', 'cannot') and not r.get('reason'):
            problems.append(f'{cid}: says {a} but gives no reason')
        if a == 'see':
            t = r.get('see')
            if t not in resp or t not in by_id:
                problems.append(f'{cid}: refers to {t!r}, which has no response of its own')
            elif resp[t].get('action') == 'see':
                problems.append(f'{cid}: refers to {t}, which is itself a cross-reference')
        if a != 'see' and not (r.get('response') or '').strip():
            problems.append(f'{cid}: has an action but no response text from the author')
        if re.search(r'reviewers?[ -]only|for (the )?reviewers', r.get('response', ''), re.I) and not r.get('reason'):
            problems.append(f'{cid}: shows a figure to reviewers only without saying why it is not in the paper')
    return problems, outstanding


def response_text(cid, r, resp, comments, with_where=True):
    a = r['action']
    parts = []
    if a == 'see':
        t = r['see']
        who = next(c['who'] for c in comments if c['id'] == t)
        parts.append(f'Please see our response to {who}, point {t.split(".")[1]} ({t}).')
        if r.get('response'):
            parts.append(r['response'].strip())
    else:
        parts.append(r['response'].strip())
        if a in ('disagree', 'cannot'):
            parts.append(r['reason'].strip())
    if with_where and r.get('where'):
        parts.append(f'Changed: {r["where"].strip()}.')
    return ' '.join(parts)


def build(comments, notes):
    problems, outstanding = check(comments, notes)
    if problems:
        raise ValueError('fix these in the notes before building:\n  ' + '\n  '.join(problems))
    resp = notes.get('responses', {})
    out = [f"Dear {notes['editor']},", '',
           f"Thank you for the reviews of our manuscript “{notes['title']}”. "
           'Our point-by-point responses follow. Reviewer comments are quoted in italics; '
           'new or changed text in the revised manuscript is highlighted.', '']
    if notes.get('major_changes'):
        out += ['**Major changes**', ''] + [f'- {m}' for m in notes['major_changes']] + ['']
    who = None
    for c in comments:
        if c['who'] != who:
            who = c['who']
            out += [f'## {who}', '']
        out += [f"**{c['id']}**", ''] + ['> *' + l + '*' if l.strip() else '>' for l in c['text'].splitlines()] + ['']
        if c['id'] in resp:
            out += [response_text(c['id'], resp[c['id']], resp, comments), '']
        else:
            out += ['']
    if notes.get('signed'):
        out += ['Sincerely,', '', notes['signed']]
    letter = '\n'.join(out).rstrip() + '\n'

    def cell(s):
        return ' '.join(s.split()).replace('|', '\\|')
    rows = ['| ID | Reviewer comment | Response | Where it changed |', '|---|---|---|---|']
    for c in comments:
        r = resp.get(c['id'])
        short = cell(c['text'])
        short = short if len(short) <= 120 else short[:117] + '...'
        rows.append(f"| {c['id']} | {short} | {cell(response_text(c['id'], r, resp, comments, with_where=False)) if r else ''} | {cell(r.get('where', '')) if r else ''} |")
    table = '\n'.join(rows) + '\n'

    counts = {}
    for r in resp.values():
        counts[r['action']] = counts.get(r['action'], 0) + 1
    summ = [f"{len(comments)} reviewer comments split from the decision letter; {len(resp)} answered, {len(outstanding)} left blank.",
            'Actions: ' + ', '.join(f'{k} {v}' for k, v in sorted(counts.items())) + '.']
    if outstanding:
        summ.append('Blank, because the author gave no decision for them: ' + ', '.join(outstanding) + '.')
    summ.append('Every response is the author’s own text; the skill added only the cross-reference and “Changed:” wording.')
    return letter, table, '\n'.join(summ) + '\n'


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'split' and len(sys.argv) == 3:
        try:
            comments, unassigned = split(open(sys.argv[2], encoding='utf-8').read())
        except ValueError as err:
            sys.exit(str(err))
        json.dump(comments, sys.stdout, indent=2, ensure_ascii=False)
        print()
        print(f'{len(comments)} comments; {len(unassigned)} line(s) before the first reviewer or editor heading were not split '
              '(read them for editor requests)', file=sys.stderr)
    elif cmd == 'build' and len(sys.argv) == 5:
        comments = json.load(open(sys.argv[2], encoding='utf-8'))
        notes = json.load(open(sys.argv[3], encoding='utf-8'))
        try:
            letter, table, summary = build(comments, notes)
        except ValueError as err:
            sys.exit(str(err))
        stem = sys.argv[4]
        for suffix, text in (('letter', letter), ('table', table), ('summary', summary)):
            open(f'{stem}-{suffix}.md', 'w', encoding='utf-8').write(text)
        print(summary, end='')
    else:
        sys.exit('usage: rebuttal.py split DECISION.txt > comments.json\n'
                 '       rebuttal.py build comments.json notes.json OUTSTEM')
EOF
cat > decision.txt <<'EOF'
Dear Dr. Rivera,

Thank you for submitting your manuscript. The reviewers' comments are below.

Reviewer #1 (Remarks to the Author):

The authors report that SIRT3 loss raises hepatic lysine acetylation in fasting mice.

1. The acetylation increase in Figure 2 rests on one antibody. Please confirm with a second antibody or by mass spectrometry.

2. The fasting duration (16 h) should be justified; 24 h is more common.
The authors should at least discuss this.

Reviewer #2 (Remarks to the Author):

1) Like Reviewer 1, I am not convinced by the single-antibody western blots.
2) The authors should repeat the key experiment in a second mouse strain.
EOF
cat > notes.json <<'EOF'
{
  "editor": "Dr. Okafor",
  "title": "SIRT3 loss raises hepatic acetylation during fasting",
  "signed": "Ana Rivera, on behalf of all authors",
  "major_changes": ["Added mass-spectrometry confirmation of the acetylation increase (new Fig. 2d)."],
  "responses": {
    "R1.0": {"action": "noted", "response": "We thank the reviewer for the summary."},
    "R1.1": {"action": "changed", "response": "We quantified acetyl-lysine peptides by LC-MS/MS in the same liver samples; the increase matches the western blots.", "where": "new Fig. 2d; Methods, p. 14, lines 301-318"},
    "R1.2": {"action": "clarified", "response": "We chose 16 h because longer fasts cause weight loss above our ethics limit, and now say so.", "where": "Methods, p. 13, lines 288-290"},
    "R2.1": {"action": "see", "see": "R1.1"},
    "R2.2": {"action": "disagree", "response": "We respectfully disagree that a second strain is needed for the central claim.", "reason": "The SIRT3 knockout is only available on C57BL/6J, and backcrossing to a second strain would take over a year; we added this to the limitations paragraph."}
  }
}
EOF
python3 rebuttal.py split decision.txt > comments.json
python3 rebuttal.py build comments.json notes.json rebuttal
python3 - <<'PY'
import json, subprocess
comments = json.load(open('comments.json'))
letter = open('rebuttal-letter.md').read()
ids = [c['id'] for c in comments]
assert ids == ['R1.0', 'R1.1', 'R1.2', 'R2.1', 'R2.2'], ids
for c in comments:  # every comment is quoted verbatim, line by line
    for line in c['text'].splitlines():
        assert ('> *' + line + '*') in letter, line
assert 'Please see our response to Reviewer 1, point 1 (R1.1).' in letter
assert 'only available on C57BL/6J' in letter            # the disagreement carries its reason
notes = json.load(open('notes.json'))
del notes['responses']['R2.2']['reason']               # a refusal without a reason must not build
json.dump(notes, open('bad.json', 'w'))
bad = subprocess.run(['python3', 'rebuttal.py', 'build', 'comments.json', 'bad.json', 'bad'],
                     capture_output=True, text=True)
assert bad.returncode != 0 and 'R2.2: says disagree but gives no reason' in bad.stderr, bad.stderr
del notes['responses']['R2.2']                         # no decision at all: blank, and named
json.dump(notes, open('part.json', 'w'))
subprocess.run(['python3', 'rebuttal.py', 'build', 'comments.json', 'part.json', 'part'],
               check=True, capture_output=True)
row = [l for l in open('part-table.md') if l.startswith('| R2.2 ')][0]
assert row.rstrip().endswith('|  |  |'), row
assert 'Blank, because the author gave no decision for them: R2.2.' in open('part-summary.md').read()
print('all checks passed')
PY
```

**Expect.** These are invariants. Nothing here depends on an external service, so a failure
means the helper is wrong.

- `split` reports 5 comments, and 2 lines before the first heading (the greeting).
- The ids are `R1.0`, `R1.1`, `R1.2`, `R2.1`, `R2.2`. Reviewer 1's unnumbered summary becomes
  point 0, and Reviewer 2's `1)` numbering is read like Reviewer 1's `1.`.
- Every line of every comment appears in the letter verbatim, in italics.
- `R2.1` is answered by cross-reference to `R1.1`, and `R2.2` carries the authors' reason.
- Removing the reason from `R2.2` stops the build with `R2.2: says disagree but gives no
  reason`.
- Removing `R2.2` entirely builds a letter with that row blank, and the summary names it.
- The run ends with `all checks passed`.

## Sources

- How to write a rebuttal letter. *Nature Methods* 23, 1919 (2026), editorial.
  https://doi.org/10.1038/s41592-026-03261-0. The editors' advice on structure, verbatim
  quoting, cross-references, locations instead of pasted text, reviewers-only figures,
  transparent peer review and tone, in our own words.
