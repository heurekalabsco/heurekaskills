---
name: rebuttal-letter
description: Turn a decision letter and the author's own decisions into a point-by-point response to reviewers — every comment quoted in full and answered, with where each change sits and reasons for any disagreement.
category: communication
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [publishing, peer-review, manuscript]
covers: [rebuttal letter, response to reviewers, response to referees, point-by-point response, revision, revised manuscript, decision letter, major revision, minor revision, reviewer comments, referee report, resubmission, essential revisions, transparent peer review, elife]
datasets: [https://api.elifesciences.org/articles/61909]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-13
  against: Python 3.14.6 and Python 3.9.6, standard library only; eLife API article 61909 as of 2026-12-13
  executed: 5
  unverified: 0
---
# Writing the response to reviewers

A revised manuscript goes back to the journal with a letter that answers each reviewer
comment. This skill does the bookkeeping for that letter and leaves the substance to the
author:

1. **Split.** Break the decision letter into comments, each quoted in full, and check that no
   line was lost.
2. **Record.** Capture the author's decision on each comment: what changed and where, or why
   nothing did.
3. **Build.** Produce the letter and a table from those decisions. The build refuses while any
   answer is missing a location or a reason, or is attached to the wrong comment.

## What this skill will not do

**It does not decide how to answer a reviewer, and it does not invent work.** Every response
is either the author's own text or a cross-reference to another of their answers. If the
author has not said what they did about a comment, that response stays blank and is named in
the summary. A letter that describes an experiment nobody ran, or a change that is not in the
manuscript, misrepresents the work to the journal.

The agent asks, records and checks:

- **Ask** the author about each comment in turn: what changed and where, or why it didn't.
- **Record** their answer in their words. Fixing grammar is fine; adding facts is not.
- **Check** that every comment has an answer, every change a location, and every refusal a
  reason.

Whether a reviewer is right is the author's call. If the author thinks a review is biased or
has seriously misread the work, the usual first step is to contact the editor, before writing
the letter.

## Setup

You need Python 3.8 or later; the helper uses only the standard library. The decision letter
must be a **UTF-8 plain-text file**. Copy it from the journal's email or portal. If you start
from a Word file, save it as plain text with UTF-8 encoding. The helper names the encoding
problem and gives the conversion command if the file is UTF-16 (a common Word export) or
Windows cp1252. Some portals split long reports across pages, so check that nothing was lost
in the copy.

Write the helper into the project:

```bash
cat > rebuttal.py <<'EOF'
"""Split a decision letter into reviewer comments without losing a line, then build a
point-by-point response from the author's own decisions. Standard library only."""
import csv, hashlib, io, json, os, re, sys, tempfile

REVIEWER = re.compile(r'^(?P<lead>[^\w]*)(?:reviewer|referee)(?:\s+#?\s*|\s*#\s*)'
                      r'(?P<id>[0-9]+|[A-Z])(?![A-Za-z0-9])(?P<tail>.*)$', re.I)
EDITOR = re.compile(r'^(?P<lead>[^\w]*)(?:(?:handling|associate|academic|reviewing|senior)\s+)?'
                    r'editor(?:[\'’]s|s[\'’]|ial)?'
                    r'(?:\s+(?:comments?|remarks?|requests?|notes?|summary))?(?![A-Za-z])(?P<tail>.*)$', re.I)
NUMBERED = re.compile(r'^(?P<ind>[ \t]*)(?:\(?\d{1,3}[.)](?=\s|$)|comment\s+\d{1,3}\s*[:.]'
                      r'|\d{1,3}\s*[-–—](?=\s))', re.I)
ACTIONS = ('changed', 'clarified', 'disagree', 'cannot', 'see', 'noted')
EDIT_CLAIM = re.compile(r'\b(added|revised|rewrote|rewritten|expanded|amended|updated|changed|'
                        r'removed|deleted|moved|now (?:state|say|discuss|include|show|report)s?)\b', re.I)
REVIEWER_ONLY = re.compile(r'reviewers?[ -]only|for (?:the )?reviewers? only|'
                           r'in (?:this|the) (?:rebuttal|response|letter) only|'
                           r'\bfigure r\d|not (?:shown|included) in the (?:paper|manuscript)', re.I)


def fail(msg):
    raise SystemExit(f'rebuttal.py: {msg}')


def read_text(path):
    raw = open(path, 'rb').read()
    if raw.startswith((b'\xff\xfe', b'\xfe\xff')) or b'\x00' in raw[:200]:
        fail(f'{path} looks like UTF-16. Re-save it as UTF-8, e.g. iconv -f UTF-16 -t UTF-8 {path} > decision-utf8.txt')
    try:
        return raw.decode('utf-8-sig')
    except UnicodeDecodeError as e:
        fail(f'{path} is not UTF-8 (bad byte at offset {e.start}). Re-save it as UTF-8; a Windows export is '
             f'usually cp1252: iconv -f CP1252 -t UTF-8 {path} > decision-utf8.txt')


def write_all(files):
    """Write every file to a temp name first, then rename, so a failure leaves old outputs intact."""
    temps = []
    try:
        for path, text in files:
            fd, tmp = tempfile.mkstemp(dir=os.path.dirname(os.path.abspath(path)), prefix='.rebuttal-')
            with os.fdopen(fd, 'w', encoding='utf-8', newline='') as f:
                f.write(text)
            temps.append((tmp, path))
    except BaseException:
        for tmp, _ in temps:
            os.unlink(tmp)
        raise
    for tmp, path in temps:
        os.replace(tmp, path)


def heading_tail(tail):
    """A heading ends after its label: nothing, a parenthetical, markup, or ':' plus inline text.
    Returns the index in `tail` where inline comment text starts, or None if this is prose."""
    m = re.match(r'^\s*(?:\([^)]*\)\s*)*(?P<sep>[*_\s]*:)?[*_]*', tail)
    end = m.end()
    if not tail[end:].strip():
        return len(tail)
    if m.group('sep'):
        return end
    return None


def section_heading(line):
    s = line.strip().rstrip('*_').rstrip()
    return (s.endswith(':') and len(s) <= 60 and len(s.split()) <= 7
            and not NUMBERED.match(line) and '. ' not in s)


def norm(text):
    return ' '.join(text.split())


def digest(text):
    return hashlib.sha256(norm(text).encode('utf-8')).hexdigest()[:10]


def split(text):
    lines = text.splitlines()
    pieces = {}                       # line number -> pieces it was cut into, in order
    blocks, current, unassigned, warnings = [], None, [], []

    def keep(no, piece):
        pieces.setdefault(no, []).append(piece)

    for no, line in enumerate(lines):
        m = REVIEWER.match(line) or EDITOR.match(line)
        cut = heading_tail(m.group('tail')) if m else None
        if m and cut is not None:
            prefix = f"R{m.group('id').upper()}" if 'id' in m.groupdict() else 'E'
            who = f"Reviewer {m.group('id').upper()}" if prefix != 'E' else 'Editor'
            start = m.start('tail') + cut
            while start < len(line) and line[start].isspace():
                start += 1
            keep(no, line[:start])
            current = next((b for b in blocks if b['prefix'] == prefix), None)
            if current is None:
                current = {'prefix': prefix, 'who': who, 'sections': []}
                blocks.append(current)
            current['sections'].append({'heading': None, 'lines': []})
            if line[start:].strip():
                current['sections'][-1]['lines'].append((no, line[start:]))
        elif section_heading(line) and (no == 0 or not lines[no - 1].strip()):
            keep(no, line)
            if current is None:       # e.g. "Essential revisions:" before any reviewer: the editor's part
                current = {'prefix': 'E', 'who': 'Editor', 'sections': []}
                blocks.append(current)
            current['sections'].append({'heading': line.strip(), 'lines': []})
        elif current is None:
            keep(no, line)
            if line.strip():
                unassigned.append(line)
        else:
            current['sections'][-1]['lines'].append((no, line))

    comments = []
    for b in blocks:
        seq = 0
        for sec in b['sections']:
            labels = []
            body = sec['lines']
            marks = [(no, l) for no, l in body if NUMBERED.match(l)]
            base = min((len(NUMBERED.match(l).group('ind').expandtabs(4)) for _, l in marks), default=None)
            items, item = [], None
            for no, l in body:
                m = NUMBERED.match(l)
                top = m is not None and len(m.group('ind').expandtabs(4)) == base
                if top:
                    item = {'lines': [(no, l)], 'numbered': True, 'gap': False, 'extra': False}
                    items.append(item)
                    labels.append(int(re.search(r'\d+', l).group()))
                elif not l.strip():
                    if base is None:
                        item = None
                    elif item is not None:
                        item['lines'].append((no, l))
                        item['gap'] = True
                else:
                    if item is None:
                        item = {'lines': [], 'numbered': False, 'gap': False, 'extra': False}
                        items.append(item)
                    elif item['numbered'] and item['gap'] and not m:
                        item['extra'] = True
                    item['lines'].append((no, l))
            for it in items:
                while it['lines'] and not it['lines'][-1][1].strip():
                    keep(it['lines'][-1][0], it['lines'].pop()[1])
                if not it['lines']:
                    continue
                seq += 1
                cid = f"{b['prefix']}.{seq}"
                for no, l in it['lines']:
                    keep(no, l)
                text = '\n'.join(l.rstrip() for _, l in it['lines'])
                comments.append({'id': cid, 'who': b['who'], 'section': sec['heading'],
                                 'text': text, 'hash': digest(text)})
                if it['extra']:
                    warnings.append(f'{cid} has unnumbered paragraph(s) after a blank line. If they are '
                                    'separate points, number them in the decision letter and split again.')
            if labels and labels != list(range(labels[0], labels[0] + len(labels))):
                where = f" under {sec['heading']!r}" if sec['heading'] else ''
                warnings.append(f"{b['who']} numbers points {labels}{where}; ids here are sequential, "
                                'so check that no number was misread.')

    # Loss check: every input line must come back once, whitespace aside, cut at most at a heading.
    for no, line in enumerate(lines):
        if norm(''.join(pieces.get(no, []))) != norm(line):
            fail(f'internal check failed: line {no + 1} was lost or duplicated ({line[:60]!r}). '
                 'Split this letter by hand.')
    if not comments:
        fail('no reviewer or editor heading was recognised, so no comments were found. Add a line such as '
             '"Reviewer 1:" or "Editor comments:" above each report and split again.')
    if unassigned:
        warnings.insert(0, f'{len(unassigned)} line(s) before the first heading belong to no comment. Read them: '
                           'if they contain editor requests, add an "Editor comments:" line above them and split again.')
    return comments, unassigned, warnings


def blank(v):
    return not (v or '').strip()


def check(data, notes):
    comments = data['comments']
    by_id = {c['id']: c for c in comments}
    resp = notes.get('responses', {})
    problems, outstanding = [], []
    for key in ('editor', 'title'):
        if blank(notes.get(key)):
            problems.append(f'notes.{key} is blank')
    for c in comments:
        if c['id'] not in resp or blank(resp[c['id']].get('action')):
            outstanding.append(c['id'])
    for cid, r in resp.items():
        a = (r.get('action') or '').strip()
        if cid not in by_id:
            problems.append(f'{cid}: no such comment in comments.json')
            continue
        if r.get('hash') != by_id[cid]['hash']:
            problems.append(f'{cid}: this answer was written for different comment text (hash mismatch). '
                            'The letter was split again or edited; check which comment it answers and copy the new hash.')
        if not a:
            if not all(blank(r.get(k)) for k in ('response', 'where', 'reason', 'see')):
                problems.append(f'{cid}: has text but no action')
            continue
        if a not in ACTIONS:
            problems.append(f'{cid}: action {a!r} is not one of {list(ACTIONS)}')
            continue
        if a in ('changed', 'clarified') and blank(r.get('where')):
            problems.append(f'{cid}: says {a} but gives no location (figure panel, page or line)')
        if a in ('disagree', 'cannot'):
            if blank(r.get('reason')):
                problems.append(f'{cid}: says {a} but gives no reason')
            if EDIT_CLAIM.search(f"{r.get('response', '')} {r.get('reason', '')}") and blank(r.get('where')):
                problems.append(f'{cid}: says the manuscript changed but gives no location (where)')
        if a == 'see':
            t = r.get('see')
            target = resp.get(t, {})
            if t not in by_id or blank(target.get('action')):
                problems.append(f'{cid}: refers to {t!r}, which has no answer of its own')
            elif target.get('action') == 'see':
                problems.append(f'{cid}: refers to {t}, which is itself a cross-reference')
        elif blank(r.get('response')):
            problems.append(f'{cid}: has an action but no response text from the author')
        if (r.get('reviewer_only_figure') or REVIEWER_ONLY.search(r.get('response', ''))) and blank(r.get('reason')):
            problems.append(f'{cid}: shows material to reviewers only without saying why it is not in the paper')
    return problems, outstanding


def esc_quote(line):
    """Escape a reviewer's line so Markdown/Pandoc renders it literally."""
    out = re.sub(r'([\\`*_\[\]<>&|~#])', r'\\\1', line)
    out = re.sub(r'^(\s*)([+\-=])', r'\1\\\2', out)
    out = re.sub(r'^(\s*\(?\d+)([.)])', r'\1\\\2', out)
    return out


def quote(text):
    """Block-quote a comment line by line, with hard line breaks so its line structure survives rendering."""
    lines = text.split('\n')
    out = []
    for i, l in enumerate(lines):
        if not l.strip():
            out.append('>')
            continue
        nxt = lines[i + 1] if i + 1 < len(lines) else ''
        out.append('> ' + esc_quote(l.rstrip()) + ('\\' if nxt.strip() else ''))
    return out


def esc_author(text):
    return re.sub(r'([\\<>&])', r'\\\1', text)


def response_text(r, comments, with_where=True):
    a, parts = r['action'].strip(), []
    if a == 'see':
        t = r['see']
        who = next(c['who'] for c in comments if c['id'] == t)
        parts.append(f'Please see our response to {who}, comment {t}.')
    for key in ('response', 'reason'):
        if not blank(r.get(key)):
            parts.append(r[key].strip())
    if with_where and not blank(r.get('where')):
        parts.append(f"Changed: {r['where'].strip().rstrip('.')}.")
    return ' '.join(parts)


def build(data, notes):
    problems, outstanding = check(data, notes)
    if problems:
        fail('fix these in the notes before building:\n  ' + '\n  '.join(problems))
    comments, resp = data['comments'], notes['responses']
    opening = (f"Thank you for the reviews of our manuscript “{esc_author(notes['title'].strip())}”. "
               'Our point-by-point responses follow, with each comment quoted in full.')
    if notes.get('changes_highlighted') is True:
        opening += ' New or changed text in the revised manuscript is highlighted.'
    out = [f"Dear {esc_author(notes['editor'].strip())},", '', opening, '']
    majors = [m for m in notes.get('major_changes', []) if not blank(m)]
    if majors:
        out += ['**Major changes**', ''] + [f'- {esc_author(m.strip())}' for m in majors] + ['']
    who = section = None
    for c in comments:
        if c['who'] != who:
            who, section = c['who'], None
            out += [f'## {who}', '']
        if c['section'] and c['section'] != section:
            section = c['section']
            out += [f'### {esc_quote(section)}', '']
        out += [f"**{c['id']}**", ''] + quote(c['text']) + ['']
        r = resp.get(c['id'])
        if r and not blank(r.get('action')):
            out += [esc_author(response_text(r, comments)), '']
    if not blank(notes.get('signed')):
        out += ['Sincerely,', '', esc_author(notes['signed'].strip())]
    letter = '\n'.join(out).rstrip() + '\n'

    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(['id', 'reviewer', 'section', 'comment', 'action', 'response', 'where changed'])
    for c in comments:
        r = resp.get(c['id']) or {}
        answered = not blank(r.get('action'))
        w.writerow([c['id'], c['who'], c['section'] or '', c['text'],
                    r.get('action', '').strip() if answered else '',
                    response_text(r, comments, with_where=False) if answered else '',
                    (r.get('where') or '').strip() if answered else ''])
    counts = {}
    for c in comments:
        r = resp.get(c['id'])
        if r and not blank(r.get('action')):
            counts[r['action'].strip()] = counts.get(r['action'].strip(), 0) + 1
    summ = [f"{len(comments)} comments; {len(comments) - len(outstanding)} answered, {len(outstanding)} left blank.",
            'Actions: ' + (', '.join(f'{k} {v}' for k, v in sorted(counts.items())) or 'none') + '.']
    if outstanding:
        summ.append('Blank, because the author gave no decision: ' + ', '.join(outstanding) + '.')
    summ += [f'Split warning: {x}' for x in data.get('warnings', [])]
    summ.append('Every response is the author’s own text. The helper wrote only the opening sentence, '
                'the cross-reference sentences and the “Changed:” location wording'
                + (', and the highlighting sentence because notes.changes_highlighted is true.'
                   if notes.get('changes_highlighted') is True else '.'))
    return letter, buf.getvalue(), '\n'.join(summ) + '\n'


USAGE = """usage: rebuttal.py split DECISION.txt -o comments.json
       rebuttal.py notes comments.json -o notes.json
       rebuttal.py build comments.json notes.json OUTSTEM
       rebuttal.py help"""

if __name__ == '__main__':
    a = sys.argv[1:]
    if a == ['help']:
        print(USAGE)
    elif len(a) == 4 and a[0] == 'split' and a[2] == '-o':
        comments, unassigned, warnings = split(read_text(a[1]))
        write_all([(a[3], json.dumps({'source': os.path.basename(a[1]), 'comments': comments,
                                      'unassigned': unassigned, 'warnings': warnings},
                                     indent=2, ensure_ascii=False) + '\n')])
        print(f'{len(comments)} comments written to {a[3]}', file=sys.stderr)
        for x in warnings:
            print('warning: ' + x, file=sys.stderr)
    elif len(a) == 4 and a[0] == 'notes' and a[2] == '-o':
        if os.path.exists(a[3]):
            fail(f'{a[3]} already exists; not overwriting the author’s notes')
        data = json.loads(read_text(a[1]))
        skel = {'editor': '', 'title': '', 'signed': '', 'changes_highlighted': False, 'major_changes': [],
                'responses': {c['id']: {'hash': c['hash'], 'action': '', 'response': '', 'where': '', 'reason': ''}
                              for c in data['comments']}}
        write_all([(a[3], json.dumps(skel, indent=2, ensure_ascii=False) + '\n')])
    elif len(a) == 4 and a[0] == 'build':
        letter, table, summary = build(json.loads(read_text(a[1])), json.loads(read_text(a[2])))
        write_all([(f'{a[3]}-letter.md', letter), (f'{a[3]}-table.csv', table), (f'{a[3]}-summary.md', summary)])
        print(summary, end='')
    else:
        fail('unrecognised arguments\n' + USAGE)
EOF
python3 rebuttal.py help > /dev/null && echo "rebuttal.py is ready"
```

## Step 1 — split the decision letter

```bash
python3 rebuttal.py split decision.txt -o comments.json
```

**How the helper splits.** It looks for three kinds of heading:

- **Reviewer headings:** `Reviewer #1`, `Referee B`, `Reviewer 2 (Remarks to the Author):`, or
  a heading followed by text on the same line, `Reviewer 2: The controls…`.
- **Editor headings:** `Editor comments:`, `Editor’s comments:`, `Editorial requests`,
  wherever they appear.
- **Section headings:** a short line ending in a colon, after a blank line. Examples are
  `Minor points:` and `Remarks on code availability:`. A section heading before any reviewer
  heading (eLife's `Essential revisions:`) starts the editor's part.

A reviewer heading must look like a heading. "Reviewer 2 also asks:" in the middle of a
paragraph stays in the paragraph. A second heading for the same reviewer continues that
reviewer's comments.

Within a section, the reviewer's own numbering marks the comments: `1.`, `1)`, `(1)`,
`Comment 1:`, `1 –`, or a number alone on its line. Numbered lines indented deeper than the
top level are sub-points and stay with their parent. A section with no numbering is split at
blank lines. Ids are sequential per reviewer (`R1.1`, `R1.2`, …, `E.1`). The reviewer's own
numbers are kept in the quoted text.

**The helper does not guess.** It reports what it could not decide, and refuses when it
cannot be sure:

- **Loss check.** Every input line must reappear exactly once, in a comment, in a heading, or
  in the list of unassigned lines. If not, the split stops instead of writing a letter with a
  hole in it.
- **No headings.** If it recognises no heading at all, it refuses rather than return zero
  comments.
- **Warnings** go to stderr and are saved in `comments.json`. They cover:
  - lines before the first heading, which belong to no comment;
  - a numbered comment followed by unnumbered paragraphs, which may be separate points;
  - numbering that skips or restarts.

Read every warning. Unassigned lines are usually the greeting, but if an editor's request is
there, add an `Editor comments:` line above it and split again. To split a comment
differently, edit the headings or numbers in `decision.txt`, never the comment text, and split
again. Then compare the comment count, and each comment's first and last words, with the
original.

## Step 2 — record the author's decisions

Make a notes file with one entry per comment:

```bash
python3 rebuttal.py notes comments.json -o notes.json
```

It will not overwrite an existing `notes.json`. Each entry carries a `hash` of its comment's
text. If the letter is split again and the text under an id changes, `build` refuses the old
answer, so an answer cannot quietly end up under a different comment. Leave the hash alone.

For each comment, ask the author and fill in:

| action | when | also needs |
|---|---|---|
| `changed` | the manuscript changed | `where`: figure panel, page and lines, or supplementary file |
| `clarified` | the text now explains something it already did | `where` |
| `disagree` | the author keeps the original | `reason`, plus `where` if the response says anything was edited |
| `cannot` | the work is not feasible, or would not improve the paper | `reason`, plus `where` as above |
| `see` | the same point was answered for another reviewer | `see`: that comment's id |
| `noted` | an acknowledgement, such as a reply to a reviewer's summary | nothing else |

Other fields:

- `response`: the author's answer, in their words.
- `editor`, `title`, `signed`: the letter's addressee, the manuscript title and the signature.
- `major_changes`: a short list for the top of the letter. Include everything the editor
  asked for.
- `changes_highlighted`: set it to `true` only if the revised manuscript really marks its
  changes. Only then does the letter say so.
- `reviewer_only_figure: true`: set this when material is shown to reviewers and not in the
  paper. It needs a `reason`. The helper also looks for phrases like "in this rebuttal only".

A `reason` given for any action is printed in the letter. Fields that contain only spaces
count as empty.

## Step 3 — what makes the answers work

These practices are drawn from several sources on writing responses to reviewers (see
Sources). The helper enforces the mechanical ones and the author handles the rest.

- **Completeness (enforced).** Every comment is quoted in full and answered, including the
  ones the author disagrees with. A skipped point reads as conceded or dismissed.
- **Traceability (enforced).** Each change gives a location the reader can check, such as
  "new Fig. 2d" or "p. 14, lines 301–318". Point to the changed text; don't paste it into the
  letter.
- **One answer per issue (enforced).** When two reviewers raise the same point, answer it once
  and cross-reference it from the second, with any extra detail the second reviewer needs.
- **Evidence for disagreement (partly enforced).** A `disagree` or `cannot` needs a reason. The
  author decides whether the reason is persuasive: data, a citation, or a practical limit
  stated plainly.
- **Directness (author).** Start each response with the answer, then give detail. Keep it
  short. One thank-you for the review as a whole is enough.
- **Respect (author).** Write as if to a colleague, even when the reviewer misread the work.
  If they did, say what was unclear and how the text now prevents the misreading.
- **Reviewer-only material (enforced).** Material that is not going into the paper needs a
  reason why.
- **Public review files (author).** Some journals, including eLife and the Nature journals,
  publish the decision letter and response with the paper. Quote every comment in full
  anyway. If something should not become public, ask the editor whether it can be redacted
  from the published review file. Link to and cite figures from published papers instead of
  pasting them.

## Step 4 — build

```bash
python3 rebuttal.py build comments.json notes.json rebuttal
```

The build stops with a list of problems if:

- `editor` or `title` is blank;
- an answer names an id that is not in the split, or its hash does not match;
- an entry has text but no action, or an action outside the table;
- a required `where` or `reason` is missing;
- a cross-reference points at a comment with no answer, or at another cross-reference;
- reviewer-only material has no reason.

Comments with no action are not an error: they come out blank and are listed. All three
outputs are written to temporary files and renamed together, so a failed build leaves the
previous outputs as they were:

- `rebuttal-letter.md`: the opening, major changes, then each comment as a block quote with
  the answer below it. Reviewer text is escaped so it renders literally. A `<BLANK>` or `*` in
  a review stays as typed, and line breaks are kept.
- `rebuttal-table.csv`: one row per comment, with the full comment and full response. Nothing
  is shortened. Use it for checking, or for a portal that wants a table.
- `rebuttal-summary.md`: counts, blank comments, split warnings, and the only text the helper
  wrote itself. That is the opening sentence, cross-reference sentences, "Changed:" location
  wording, and the highlighting sentence if `changes_highlighted` is true.

## What to hand back

1. `rebuttal-letter.md`, for the author to edit and submit.
2. `rebuttal-table.csv`.
3. A separate summary for the author, built from `rebuttal-summary.md`. It lists:
   - the blank comments and why each is blank;
   - every split warning and how it was resolved;
   - any headings or numbers added to `decision.txt` by hand;
   - every place the agent changed the author's wording beyond grammar.

   The author uses this summary to catch a misread comment before it reaches the editor.

## Limits

- **Splitting is heuristic.** It relies on headings and numbering, and the warnings mark
  where it is unsure. A report written as one undivided block needs a person to mark its
  points.
- **The checks are mechanical.** A `where` that points at the wrong page passes, and so does
  an unpersuasive reason. Only the author can confirm that the manuscript says what the letter
  claims.
- **The edit check is a word list.** It spots words like "added" and "revised" in
  disagreements. An edit described in other words is not caught.
- **The output is Markdown and CSV.** Converting the letter for a portal is a separate step. In
  a plain-text box the block quotes are lost, so put reviewer text in quotation marks there.
- **Related skills.** `journal-selection` and `reviewer-scouting` come before submission, and
  `paperpush` fills the submission portal. This skill comes after review.

## Try it

**Data.**

- **Synthetic fixture, written inline.** Two reviewers and an editor, eight comments. It
  covers:
  - a reviewer's summary;
  - indented sub-points;
  - a `Minor points:` section;
  - a literal `<BLANK>`;
  - an inline `Reviewer 2:` heading;
  - a point repeated by the second reviewer;
  - a declined request;
  - an editor request that comes after the reviews.
- **A real decision letter.** eLife article 61909, Kane et al. 2020, "Real-time, low-latency
  closed-loop feedback using markerless posture tracking", decision letter DOI
  10.7554/eLife.61909.sa1. It is CC-BY 4.0 and fetched from the open eLife API, with no
  account needed. It was reachable on 2026-12-13.

**Run.** The block is self-contained. It works in a new temporary directory and writes its own
copy of the helper, identical to the one in Setup. If you change one copy, change both.

```bash
set -e
d=$(mktemp -d) || exit 1
cd "$d" || exit 1
cat > rebuttal.py <<'EOF'
"""Split a decision letter into reviewer comments without losing a line, then build a
point-by-point response from the author's own decisions. Standard library only."""
import csv, hashlib, io, json, os, re, sys, tempfile

REVIEWER = re.compile(r'^(?P<lead>[^\w]*)(?:reviewer|referee)(?:\s+#?\s*|\s*#\s*)'
                      r'(?P<id>[0-9]+|[A-Z])(?![A-Za-z0-9])(?P<tail>.*)$', re.I)
EDITOR = re.compile(r'^(?P<lead>[^\w]*)(?:(?:handling|associate|academic|reviewing|senior)\s+)?'
                    r'editor(?:[\'’]s|s[\'’]|ial)?'
                    r'(?:\s+(?:comments?|remarks?|requests?|notes?|summary))?(?![A-Za-z])(?P<tail>.*)$', re.I)
NUMBERED = re.compile(r'^(?P<ind>[ \t]*)(?:\(?\d{1,3}[.)](?=\s|$)|comment\s+\d{1,3}\s*[:.]'
                      r'|\d{1,3}\s*[-–—](?=\s))', re.I)
ACTIONS = ('changed', 'clarified', 'disagree', 'cannot', 'see', 'noted')
EDIT_CLAIM = re.compile(r'\b(added|revised|rewrote|rewritten|expanded|amended|updated|changed|'
                        r'removed|deleted|moved|now (?:state|say|discuss|include|show|report)s?)\b', re.I)
REVIEWER_ONLY = re.compile(r'reviewers?[ -]only|for (?:the )?reviewers? only|'
                           r'in (?:this|the) (?:rebuttal|response|letter) only|'
                           r'\bfigure r\d|not (?:shown|included) in the (?:paper|manuscript)', re.I)


def fail(msg):
    raise SystemExit(f'rebuttal.py: {msg}')


def read_text(path):
    raw = open(path, 'rb').read()
    if raw.startswith((b'\xff\xfe', b'\xfe\xff')) or b'\x00' in raw[:200]:
        fail(f'{path} looks like UTF-16. Re-save it as UTF-8, e.g. iconv -f UTF-16 -t UTF-8 {path} > decision-utf8.txt')
    try:
        return raw.decode('utf-8-sig')
    except UnicodeDecodeError as e:
        fail(f'{path} is not UTF-8 (bad byte at offset {e.start}). Re-save it as UTF-8; a Windows export is '
             f'usually cp1252: iconv -f CP1252 -t UTF-8 {path} > decision-utf8.txt')


def write_all(files):
    """Write every file to a temp name first, then rename, so a failure leaves old outputs intact."""
    temps = []
    try:
        for path, text in files:
            fd, tmp = tempfile.mkstemp(dir=os.path.dirname(os.path.abspath(path)), prefix='.rebuttal-')
            with os.fdopen(fd, 'w', encoding='utf-8', newline='') as f:
                f.write(text)
            temps.append((tmp, path))
    except BaseException:
        for tmp, _ in temps:
            os.unlink(tmp)
        raise
    for tmp, path in temps:
        os.replace(tmp, path)


def heading_tail(tail):
    """A heading ends after its label: nothing, a parenthetical, markup, or ':' plus inline text.
    Returns the index in `tail` where inline comment text starts, or None if this is prose."""
    m = re.match(r'^\s*(?:\([^)]*\)\s*)*(?P<sep>[*_\s]*:)?[*_]*', tail)
    end = m.end()
    if not tail[end:].strip():
        return len(tail)
    if m.group('sep'):
        return end
    return None


def section_heading(line):
    s = line.strip().rstrip('*_').rstrip()
    return (s.endswith(':') and len(s) <= 60 and len(s.split()) <= 7
            and not NUMBERED.match(line) and '. ' not in s)


def norm(text):
    return ' '.join(text.split())


def digest(text):
    return hashlib.sha256(norm(text).encode('utf-8')).hexdigest()[:10]


def split(text):
    lines = text.splitlines()
    pieces = {}                       # line number -> pieces it was cut into, in order
    blocks, current, unassigned, warnings = [], None, [], []

    def keep(no, piece):
        pieces.setdefault(no, []).append(piece)

    for no, line in enumerate(lines):
        m = REVIEWER.match(line) or EDITOR.match(line)
        cut = heading_tail(m.group('tail')) if m else None
        if m and cut is not None:
            prefix = f"R{m.group('id').upper()}" if 'id' in m.groupdict() else 'E'
            who = f"Reviewer {m.group('id').upper()}" if prefix != 'E' else 'Editor'
            start = m.start('tail') + cut
            while start < len(line) and line[start].isspace():
                start += 1
            keep(no, line[:start])
            current = next((b for b in blocks if b['prefix'] == prefix), None)
            if current is None:
                current = {'prefix': prefix, 'who': who, 'sections': []}
                blocks.append(current)
            current['sections'].append({'heading': None, 'lines': []})
            if line[start:].strip():
                current['sections'][-1]['lines'].append((no, line[start:]))
        elif section_heading(line) and (no == 0 or not lines[no - 1].strip()):
            keep(no, line)
            if current is None:       # e.g. "Essential revisions:" before any reviewer: the editor's part
                current = {'prefix': 'E', 'who': 'Editor', 'sections': []}
                blocks.append(current)
            current['sections'].append({'heading': line.strip(), 'lines': []})
        elif current is None:
            keep(no, line)
            if line.strip():
                unassigned.append(line)
        else:
            current['sections'][-1]['lines'].append((no, line))

    comments = []
    for b in blocks:
        seq = 0
        for sec in b['sections']:
            labels = []
            body = sec['lines']
            marks = [(no, l) for no, l in body if NUMBERED.match(l)]
            base = min((len(NUMBERED.match(l).group('ind').expandtabs(4)) for _, l in marks), default=None)
            items, item = [], None
            for no, l in body:
                m = NUMBERED.match(l)
                top = m is not None and len(m.group('ind').expandtabs(4)) == base
                if top:
                    item = {'lines': [(no, l)], 'numbered': True, 'gap': False, 'extra': False}
                    items.append(item)
                    labels.append(int(re.search(r'\d+', l).group()))
                elif not l.strip():
                    if base is None:
                        item = None
                    elif item is not None:
                        item['lines'].append((no, l))
                        item['gap'] = True
                else:
                    if item is None:
                        item = {'lines': [], 'numbered': False, 'gap': False, 'extra': False}
                        items.append(item)
                    elif item['numbered'] and item['gap'] and not m:
                        item['extra'] = True
                    item['lines'].append((no, l))
            for it in items:
                while it['lines'] and not it['lines'][-1][1].strip():
                    keep(it['lines'][-1][0], it['lines'].pop()[1])
                if not it['lines']:
                    continue
                seq += 1
                cid = f"{b['prefix']}.{seq}"
                for no, l in it['lines']:
                    keep(no, l)
                text = '\n'.join(l.rstrip() for _, l in it['lines'])
                comments.append({'id': cid, 'who': b['who'], 'section': sec['heading'],
                                 'text': text, 'hash': digest(text)})
                if it['extra']:
                    warnings.append(f'{cid} has unnumbered paragraph(s) after a blank line. If they are '
                                    'separate points, number them in the decision letter and split again.')
            if labels and labels != list(range(labels[0], labels[0] + len(labels))):
                where = f" under {sec['heading']!r}" if sec['heading'] else ''
                warnings.append(f"{b['who']} numbers points {labels}{where}; ids here are sequential, "
                                'so check that no number was misread.')

    # Loss check: every input line must come back once, whitespace aside, cut at most at a heading.
    for no, line in enumerate(lines):
        if norm(''.join(pieces.get(no, []))) != norm(line):
            fail(f'internal check failed: line {no + 1} was lost or duplicated ({line[:60]!r}). '
                 'Split this letter by hand.')
    if not comments:
        fail('no reviewer or editor heading was recognised, so no comments were found. Add a line such as '
             '"Reviewer 1:" or "Editor comments:" above each report and split again.')
    if unassigned:
        warnings.insert(0, f'{len(unassigned)} line(s) before the first heading belong to no comment. Read them: '
                           'if they contain editor requests, add an "Editor comments:" line above them and split again.')
    return comments, unassigned, warnings


def blank(v):
    return not (v or '').strip()


def check(data, notes):
    comments = data['comments']
    by_id = {c['id']: c for c in comments}
    resp = notes.get('responses', {})
    problems, outstanding = [], []
    for key in ('editor', 'title'):
        if blank(notes.get(key)):
            problems.append(f'notes.{key} is blank')
    for c in comments:
        if c['id'] not in resp or blank(resp[c['id']].get('action')):
            outstanding.append(c['id'])
    for cid, r in resp.items():
        a = (r.get('action') or '').strip()
        if cid not in by_id:
            problems.append(f'{cid}: no such comment in comments.json')
            continue
        if r.get('hash') != by_id[cid]['hash']:
            problems.append(f'{cid}: this answer was written for different comment text (hash mismatch). '
                            'The letter was split again or edited; check which comment it answers and copy the new hash.')
        if not a:
            if not all(blank(r.get(k)) for k in ('response', 'where', 'reason', 'see')):
                problems.append(f'{cid}: has text but no action')
            continue
        if a not in ACTIONS:
            problems.append(f'{cid}: action {a!r} is not one of {list(ACTIONS)}')
            continue
        if a in ('changed', 'clarified') and blank(r.get('where')):
            problems.append(f'{cid}: says {a} but gives no location (figure panel, page or line)')
        if a in ('disagree', 'cannot'):
            if blank(r.get('reason')):
                problems.append(f'{cid}: says {a} but gives no reason')
            if EDIT_CLAIM.search(f"{r.get('response', '')} {r.get('reason', '')}") and blank(r.get('where')):
                problems.append(f'{cid}: says the manuscript changed but gives no location (where)')
        if a == 'see':
            t = r.get('see')
            target = resp.get(t, {})
            if t not in by_id or blank(target.get('action')):
                problems.append(f'{cid}: refers to {t!r}, which has no answer of its own')
            elif target.get('action') == 'see':
                problems.append(f'{cid}: refers to {t}, which is itself a cross-reference')
        elif blank(r.get('response')):
            problems.append(f'{cid}: has an action but no response text from the author')
        if (r.get('reviewer_only_figure') or REVIEWER_ONLY.search(r.get('response', ''))) and blank(r.get('reason')):
            problems.append(f'{cid}: shows material to reviewers only without saying why it is not in the paper')
    return problems, outstanding


def esc_quote(line):
    """Escape a reviewer's line so Markdown/Pandoc renders it literally."""
    out = re.sub(r'([\\`*_\[\]<>&|~#])', r'\\\1', line)
    out = re.sub(r'^(\s*)([+\-=])', r'\1\\\2', out)
    out = re.sub(r'^(\s*\(?\d+)([.)])', r'\1\\\2', out)
    return out


def quote(text):
    """Block-quote a comment line by line, with hard line breaks so its line structure survives rendering."""
    lines = text.split('\n')
    out = []
    for i, l in enumerate(lines):
        if not l.strip():
            out.append('>')
            continue
        nxt = lines[i + 1] if i + 1 < len(lines) else ''
        out.append('> ' + esc_quote(l.rstrip()) + ('\\' if nxt.strip() else ''))
    return out


def esc_author(text):
    return re.sub(r'([\\<>&])', r'\\\1', text)


def response_text(r, comments, with_where=True):
    a, parts = r['action'].strip(), []
    if a == 'see':
        t = r['see']
        who = next(c['who'] for c in comments if c['id'] == t)
        parts.append(f'Please see our response to {who}, comment {t}.')
    for key in ('response', 'reason'):
        if not blank(r.get(key)):
            parts.append(r[key].strip())
    if with_where and not blank(r.get('where')):
        parts.append(f"Changed: {r['where'].strip().rstrip('.')}.")
    return ' '.join(parts)


def build(data, notes):
    problems, outstanding = check(data, notes)
    if problems:
        fail('fix these in the notes before building:\n  ' + '\n  '.join(problems))
    comments, resp = data['comments'], notes['responses']
    opening = (f"Thank you for the reviews of our manuscript “{esc_author(notes['title'].strip())}”. "
               'Our point-by-point responses follow, with each comment quoted in full.')
    if notes.get('changes_highlighted') is True:
        opening += ' New or changed text in the revised manuscript is highlighted.'
    out = [f"Dear {esc_author(notes['editor'].strip())},", '', opening, '']
    majors = [m for m in notes.get('major_changes', []) if not blank(m)]
    if majors:
        out += ['**Major changes**', ''] + [f'- {esc_author(m.strip())}' for m in majors] + ['']
    who = section = None
    for c in comments:
        if c['who'] != who:
            who, section = c['who'], None
            out += [f'## {who}', '']
        if c['section'] and c['section'] != section:
            section = c['section']
            out += [f'### {esc_quote(section)}', '']
        out += [f"**{c['id']}**", ''] + quote(c['text']) + ['']
        r = resp.get(c['id'])
        if r and not blank(r.get('action')):
            out += [esc_author(response_text(r, comments)), '']
    if not blank(notes.get('signed')):
        out += ['Sincerely,', '', esc_author(notes['signed'].strip())]
    letter = '\n'.join(out).rstrip() + '\n'

    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(['id', 'reviewer', 'section', 'comment', 'action', 'response', 'where changed'])
    for c in comments:
        r = resp.get(c['id']) or {}
        answered = not blank(r.get('action'))
        w.writerow([c['id'], c['who'], c['section'] or '', c['text'],
                    r.get('action', '').strip() if answered else '',
                    response_text(r, comments, with_where=False) if answered else '',
                    (r.get('where') or '').strip() if answered else ''])
    counts = {}
    for c in comments:
        r = resp.get(c['id'])
        if r and not blank(r.get('action')):
            counts[r['action'].strip()] = counts.get(r['action'].strip(), 0) + 1
    summ = [f"{len(comments)} comments; {len(comments) - len(outstanding)} answered, {len(outstanding)} left blank.",
            'Actions: ' + (', '.join(f'{k} {v}' for k, v in sorted(counts.items())) or 'none') + '.']
    if outstanding:
        summ.append('Blank, because the author gave no decision: ' + ', '.join(outstanding) + '.')
    summ += [f'Split warning: {x}' for x in data.get('warnings', [])]
    summ.append('Every response is the author’s own text. The helper wrote only the opening sentence, '
                'the cross-reference sentences and the “Changed:” location wording'
                + (', and the highlighting sentence because notes.changes_highlighted is true.'
                   if notes.get('changes_highlighted') is True else '.'))
    return letter, buf.getvalue(), '\n'.join(summ) + '\n'


USAGE = """usage: rebuttal.py split DECISION.txt -o comments.json
       rebuttal.py notes comments.json -o notes.json
       rebuttal.py build comments.json notes.json OUTSTEM
       rebuttal.py help"""

if __name__ == '__main__':
    a = sys.argv[1:]
    if a == ['help']:
        print(USAGE)
    elif len(a) == 4 and a[0] == 'split' and a[2] == '-o':
        comments, unassigned, warnings = split(read_text(a[1]))
        write_all([(a[3], json.dumps({'source': os.path.basename(a[1]), 'comments': comments,
                                      'unassigned': unassigned, 'warnings': warnings},
                                     indent=2, ensure_ascii=False) + '\n')])
        print(f'{len(comments)} comments written to {a[3]}', file=sys.stderr)
        for x in warnings:
            print('warning: ' + x, file=sys.stderr)
    elif len(a) == 4 and a[0] == 'notes' and a[2] == '-o':
        if os.path.exists(a[3]):
            fail(f'{a[3]} already exists; not overwriting the author’s notes')
        data = json.loads(read_text(a[1]))
        skel = {'editor': '', 'title': '', 'signed': '', 'changes_highlighted': False, 'major_changes': [],
                'responses': {c['id']: {'hash': c['hash'], 'action': '', 'response': '', 'where': '', 'reason': ''}
                              for c in data['comments']}}
        write_all([(a[3], json.dumps(skel, indent=2, ensure_ascii=False) + '\n')])
    elif len(a) == 4 and a[0] == 'build':
        letter, table, summary = build(json.loads(read_text(a[1])), json.loads(read_text(a[2])))
        write_all([(f'{a[3]}-letter.md', letter), (f'{a[3]}-table.csv', table), (f'{a[3]}-summary.md', summary)])
        print(summary, end='')
    else:
        fail('unrecognised arguments\n' + USAGE)
EOF
cat > decision.txt <<'EOF'
Dear Dr. Rivera,

Thank you for submitting your manuscript. The reviewers' comments are below.

Reviewer #1 (Remarks to the Author):

The authors report that SIRT3 loss raises hepatic lysine acetylation in fasting mice.

1. The acetylation increase in Figure 2 rests on one antibody. Please confirm it by mass spectrometry.
   1. Which antibody lot was used?
   2. Please show the full blot.

2. The fasting duration (16 h) should be justified; 24 h is more common.
The authors should at least discuss this.

Minor points:

The y-axis label in Figure 4 reads <BLANK> instead of a unit.

Please define ROS at first use.

Reviewer 2: Like Reviewer 1, I am not convinced by the single-antibody western blots.

The authors should repeat the key experiment in a second mouse strain.

Editor’s comments:
Please add a data availability statement.
EOF
python3 rebuttal.py split decision.txt -o comments.json
python3 rebuttal.py notes comments.json -o notes.json
python3 - <<'PY'
# Stand-in for the author: fill the skeleton the way an author would, keeping each hash.
import json
n = json.load(open('notes.json'))
n.update(editor='Dr. Okafor', title='SIRT3 loss raises hepatic acetylation during fasting',
         signed='Ana Rivera, on behalf of all authors',
         major_changes=['Added mass-spectrometry confirmation of the acetylation increase (new Fig. 2d).'])
R = n['responses']
R['R1.1'].update(action='noted', response='We thank the reviewer for this summary.')
R['R1.2'].update(action='changed', where='new Fig. 2d; Supplementary Fig. 3',
                 response='We quantified acetyl-lysine peptides by LC-MS/MS in the same livers; the increase matches the blots.')
R['R1.3'].update(action='clarified', where='Methods, p. 13, lines 288-290',
                 response='We chose 16 h because longer fasts exceed our ethics weight-loss limit, and the Methods now say so.')
R['R1.4'].update(action='changed', where='Fig. 4b', response='The axis now shows its unit, mM.')
R['R1.5'].update(action='changed', where='p. 3, line 41', response='Defined at first use.')
R['R2.1'].update(action='see', see='R1.2')
R['R2.2'].update(action='disagree', response='We respectfully disagree that a second strain is needed for the central claim.',
                 reason='The SIRT3 knockout exists only on C57BL/6J, and backcrossing would take more than a year.')
R['E.1'].update(action='changed', where='p. 22', response='We added a data availability statement.')
json.dump(n, open('notes.json', 'w'), indent=2)
PY
python3 rebuttal.py build comments.json notes.json rebuttal
python3 - <<'PY'
import csv, html, json, re, subprocess, urllib.request
def run(*a):
    return subprocess.run(['python3', 'rebuttal.py', *a], capture_output=True, text=True)

data = json.load(open('comments.json'))
letter = open('rebuttal-letter.md').read()
assert [c['id'] for c in data['comments']] == ['R1.1', 'R1.2', 'R1.3', 'R1.4', 'R1.5', 'R2.1', 'R2.2', 'E.1']
assert data['unassigned'] == ['Dear Dr. Rivera,',
                              "Thank you for submitting your manuscript. The reviewers' comments are below."]

# Every line of the fixture's reviews, written out by hand, must be quoted in the letter.
EXPECTED = [
    r"> The authors report that SIRT3 loss raises hepatic lysine acetylation in fasting mice.",
    r"> 1\. The acetylation increase in Figure 2 rests on one antibody. Please confirm it by mass spectrometry.",
    r">    1\. Which antibody lot was used?",
    r">    2\. Please show the full blot.",
    r"> 2\. The fasting duration (16 h) should be justified; 24 h is more common.",
    r"> The authors should at least discuss this.",
    r"> The y-axis label in Figure 4 reads \<BLANK\> instead of a unit.",
    r"> Please define ROS at first use.",
    r"> Like Reviewer 1, I am not convinced by the single-antibody western blots.",
    r"> The authors should repeat the key experiment in a second mouse strain.",
    r"> Please add a data availability statement.",
]
missing = lambda text: [e for e in EXPECTED if e not in text]
assert not missing(letter), missing(letter)
assert missing(letter.replace(EXPECTED[5], '')) == [EXPECTED[5]]     # the check notices one lost sentence

assert 'Please see our response to Reviewer 1, comment R1.2.' in letter
assert 'exists only on C57BL/6J' in letter
assert 'highlighted' not in letter                                   # no claim the author did not make
rows = {r[0]: r for r in csv.reader(open('rebuttal-table.csv'))}
assert rows['R1.3'][3].endswith('The authors should at least discuss this.')   # full text, not truncated

notes = json.load(open('notes.json'))
bad = json.loads(json.dumps(notes)); bad['responses']['R2.2']['reason'] = '  '
json.dump(bad, open('bad.json', 'w'))
r = run('build', 'comments.json', 'bad.json', 'bad')
assert r.returncode != 0 and 'R2.2: says disagree but gives no reason' in r.stderr, r.stderr

swapped = json.loads(json.dumps(data))
c4, c5 = swapped['comments'][3], swapped['comments'][4]
c4['text'], c4['hash'], c5['text'], c5['hash'] = c5['text'], c5['hash'], c4['text'], c4['hash']
json.dump(swapped, open('swapped.json', 'w'))
r = run('build', 'swapped.json', 'notes.json', 'sw')
assert r.returncode != 0 and 'R1.4: this answer was written for different comment text' in r.stderr, r.stderr

part = json.loads(json.dumps(notes)); part['responses']['R2.2']['action'] = ''
part['responses']['R2.2'].update(response='', reason='')
json.dump(part, open('part.json', 'w'))
assert run('build', 'comments.json', 'part.json', 'part').returncode == 0
assert {r[0]: r for r in csv.reader(open('part-table.csv'))}['R2.2'][4:] == ['', '', '']
assert 'Blank, because the author gave no decision: R2.2.' in open('part-summary.md').read()

# A real, CC-BY decision letter: eLife 61909 (DOI 10.7554/eLife.61909.sa1).
req = urllib.request.Request('https://api.elifesciences.org/articles/61909',
                             headers={'Accept': 'application/vnd.elife.article-vor+json'})
art = json.load(urllib.request.urlopen(req, timeout=60))
assert art['copyright']['license'] == 'CC-BY-4.0'
paras = [html.unescape(re.sub(r'<[^>]+>', '', p['text']))
         for p in art['decisionLetter']['content'] if p['type'] == 'paragraph']
paras = paras[paras.index('Decision letter after peer review:') + 1:]
open('elife.txt', 'w', encoding='utf-8').write('\n\n'.join(paras) + '\n')
r = run('split', 'elife.txt', '-o', 'elife.json')
assert r.returncode == 0, r.stderr                                    # the loss check passed
el = json.load(open('elife.json'))
assert all(c['section'] == 'Essential revisions:' for c in el['comments'])
assert el['comments'][0]['text'].startswith('1) The fundamental trade-off')
assert any(w.startswith('E.4 has unnumbered paragraph') for w in el['warnings'])
print('eLife 61909:', len(el['comments']), 'comments,', len(el['unassigned']), 'unassigned lines')
print('all checks passed')
PY
```

**Expect.**

Invariants. A failure means the helper is wrong:

- The fixture splits into `R1.1`–`R1.5`, `R2.1`, `R2.2` and `E.1`, with the greeting and the
  first line as the only two unassigned lines.
- Each of the eleven fixture review lines is written out by hand in the test and must appear in
  the letter. The check is shown to catch one deleted sentence.
- `<BLANK>` is escaped so it renders literally. The CSV holds full comment text.
- The letter makes no highlighting claim, because the notes did not set
  `changes_highlighted`.
- A whitespace-only `reason` stops the build. Swapping two comments' text under unchanged notes
  stops the build with a hash mismatch. A comment with no decision comes out blank and is
  named in the summary.
- For eLife 61909, the loss check passes, and every comment sits under `Essential revisions:`
  starting with point 1. A warning flags `E.4` because the closing unnumbered paragraph was
  folded into it.

Observed on 2026-12-13, which can drift if eLife re-renders the article:

- `eLife 61909: 4 comments, 4 unassigned lines`. The four unassigned paragraphs are the
  editor's introduction before `Essential revisions:`, which is what the warning asks the
  author to read.
- The run ends with `all checks passed`.

## Sources

- Noble WS. Ten simple rules for writing a response to reviewers. *PLoS Comput Biol* 13,
  e1005730 (2017). https://doi.org/10.1371/journal.pcbi.1005730 (CC-BY 4.0)
- How to write a rebuttal letter. *Nature Methods* 23, 1919 (2026), editorial.
  https://doi.org/10.1038/s41592-026-03261-0
- eLife publishes decision letters and author responses with its articles. The real fixture is
  one of them: https://doi.org/10.7554/eLife.61909.sa1 (CC-BY 4.0).
