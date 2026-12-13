---
name: rebuttal-letter
description: Turn a decision letter and the author's own decisions into a point-by-point response to reviewers — every comment quoted in full and answered, with where each change sits and reasons for any disagreement.
category: communication
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [publishing, peer-review, manuscript]
covers: [rebuttal letter, response to reviewers, response to referees, point-by-point response, revision, revised manuscript, decision letter, major revision, minor revision, reviewer comments, referee report, resubmission, essential revisions, transparent peer review, elife]
datasets: [https://raw.githubusercontent.com/elifesciences/elife-article-xml/master/articles/elife-61909-v3.xml]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-13
  against: Python 3.14.6 and Python 3.9.6, standard library only; pandoc round trip (markdown, commonmark, gfm); eLife article XML for 61909 as of 2026-12-13
  executed: 5
  unverified: 0
---
# Writing the response to reviewers

A revised manuscript goes back with a letter that answers every reviewer comment. This skill
splits the work this way:

- **The agent** reads the decision letter and splits it into comments.
- **The author** decides what to say about each comment.
- **A small helper** checks that nothing was lost and builds the letter.

The helper checks four things:

1. Every line of the decision letter sits in exactly one comment or in a list of lines set
   aside with a reason.
2. Each answer is still attached to the comment it was written for.
3. Every change has a location, and every refusal has a reason.
4. The finished letter and table quote every comment in full.

## What this skill will not do

**It does not decide how to answer a reviewer, and it does not invent work.** Every response
is the author's own text or a cross-reference to another of their answers. A comment the
author has not decided on stays blank and is named in the summary. A letter that describes an
experiment nobody ran, or a change that is not in the manuscript, misrepresents the work to
the journal.

Whether a reviewer is right is the author's call. If the author thinks a review is biased or
has badly misread the work, the usual first step is a note to the editor, before the letter.

## Setup

You need Python 3.8 or later, standard library only. Save the decision letter as UTF-8 plain
text in `decision.txt`. The helper names the problem and gives the conversion command if the
file is UTF-16 (a common Word export) or Windows cp1252.

```bash
cat > rebuttal.py <<'EOF'
"""Check that comments.json covers a decision letter line for line, then build a
point-by-point response from the author's own decisions. Standard library only."""
import csv, hashlib, io, json, os, re, shutil, sys, tempfile
from collections import Counter

ACTIONS = ('changed', 'clarified', 'disagree', 'cannot', 'see', 'noted')
EDIT_CLAIM = re.compile(r'\b(added|revised|rewrote|rewritten|expanded|amended|updated|changed|removed|'
                        r'deleted|moved|now (?:state|say|discuss|include|show|report)s?)\b', re.I)
OUTPUTS = ('letter.md', 'table.csv', 'summary.md')


def fail(msg):
    raise SystemExit(f'rebuttal.py: {msg}')


def read_text(path):
    raw = open(path, 'rb').read()
    if raw.startswith((b'\xff\xfe', b'\xfe\xff')) or b'\x00' in raw[:200]:
        fail(f'{path} looks like UTF-16. Re-save it as UTF-8: iconv -f UTF-16 -t UTF-8 {path} > utf8.txt')
    try:
        return raw.decode('utf-8-sig')
    except UnicodeDecodeError as e:
        fail(f'{path} is not UTF-8 (bad byte at offset {e.start}). Re-save it as UTF-8; a Windows export '
             f'is usually cp1252: iconv -f CP1252 -t UTF-8 {path} > utf8.txt')


def norm(s):
    return ' '.join(s.split())


def units(text):
    return [norm(l) for l in text.splitlines() if l.strip()]


def blank(v):
    return not isinstance(v, str) or not v.strip()


def digest(c):
    key = '\x00'.join([norm(c['reviewer']), norm(c.get('section') or ''), norm(c['text'])])
    return hashlib.sha256(key.encode('utf-8')).hexdigest()[:12]


def coverage(letter, data):
    """Every non-blank line of the letter must sit in exactly one comment or unassigned entry."""
    comments, unassigned, problems = data.get('comments'), data.get('unassigned', []), []
    if not isinstance(comments, list) or not comments:
        fail('comments.json has no "comments" list')
    for i, c in enumerate(comments):
        for k in ('id', 'reviewer', 'text'):
            if blank(c.get(k)):
                problems.append(f'comment #{i + 1}: "{k}" is blank')
    for i, u in enumerate(unassigned):
        if blank(u.get('text')) or blank(u.get('reason')):
            problems.append(f'unassigned #{i + 1}: needs both "text" and a "reason"')
    if problems:
        fail('comments.json:\n  ' + '\n  '.join(problems))
    dup_ids = [k for k, n in Counter(c['id'] for c in comments).items() if n > 1]
    dup_hash = [k for k, n in Counter(digest(c) for c in comments).items() if n > 1]
    if dup_ids:
        problems.append(f'duplicate ids: {dup_ids}')
    if dup_hash:
        problems.append('two comments have the same reviewer, section and text; make them distinguishable')
    want = Counter(units(letter))
    got = Counter(l for item in comments + unassigned for l in units(item['text']))
    for line, n in (want - got).items():
        problems.append(f'missing from comments.json ({n}x): {line[:90]!r}')
    for line, n in (got - want).items():
        problems.append(f'not in the letter, or assigned twice ({n}x extra): {line[:90]!r}')
    if problems:
        fail('coverage check failed:\n  ' + '\n  '.join(problems))
    return sum(want.values())


def esc(line):
    """Backslash-escape every ASCII punctuation mark and leading space, so Markdown and Pandoc
    render the line exactly as typed."""
    body = line.lstrip(' \t')
    lead = len(line) - len(body)
    return '\\ ' * lead + re.sub(r'([!-/:-@\[-`{-~])', r'\\\1', body.rstrip())


def unesc(md):
    return re.sub(r'\\(.)', r'\1', md)


def quote(text):
    lines, out = text.split('\n'), []
    for i, l in enumerate(lines):
        if not l.strip():
            out.append('>')
            continue
        more = i + 1 < len(lines) and lines[i + 1].strip()
        out.append('> ' + esc(l) + ('\\' if more else ''))
    return out


def check_notes(comments, notes):
    by_id = {c['id']: c for c in comments}
    by_hash = {digest(c): c for c in comments}
    resp, problems = notes.get('responses', {}), []
    for k in ('editor', 'title'):
        if blank(notes.get(k)):
            problems.append(f'notes.{k} is blank')
    for cid, r in resp.items():
        a = (r.get('action') or '').strip()
        if cid not in by_id:
            problems.append(f'{cid}: no such comment')
            continue
        if r.get('hash') != digest(by_id[cid]):
            problems.append(f'{cid}: the comment changed since this answer was written (hash mismatch); '
                            'check what it answers, then copy the new hash from a fresh notes skeleton')
        if not a:
            if not all(blank(r.get(k)) for k in ('response', 'where', 'reason', 'see')):
                problems.append(f'{cid}: has text but no action')
            continue
        if a not in ACTIONS:
            problems.append(f'{cid}: action {a!r} is not one of {list(ACTIONS)}')
            continue
        if a in ('changed', 'clarified') and blank(r.get('where')):
            problems.append(f'{cid}: says {a} but gives no location (where)')
        if a in ('disagree', 'cannot'):
            if blank(r.get('reason')):
                problems.append(f'{cid}: says {a} but gives no reason')
            if EDIT_CLAIM.search(f"{r.get('response') or ''} {r.get('reason') or ''}") and blank(r.get('where')):
                problems.append(f'{cid}: says the manuscript changed but gives no location (where)')
        if a == 'see':
            t = by_hash.get(r.get('see'))
            tr = resp.get(t['id'], {}) if t else {}
            if not t:
                problems.append(f'{cid}: "see" must be the hash of a current comment')
            elif tr.get('hash') != r.get('see') or blank(tr.get('action')) or tr.get('action') == 'see':
                problems.append(f'{cid}: refers to {t["id"]}, which has no answer of its own')
        elif blank(r.get('response')):
            problems.append(f'{cid}: has an action but no response text')
    return problems


def answer(r, by_hash, with_where=True):
    parts = []
    if r['action'].strip() == 'see':
        t = by_hash[r['see']]
        parts.append(f"Please see our response to {t['reviewer']}, comment {t['id']}.")
    parts += [r[k].strip() for k in ('response', 'reason') if not blank(r.get(k))]
    if with_where and not blank(r.get('where')):
        parts.append(f"Changed: {r['where'].strip().rstrip('.')}.")
    return ' '.join(parts)


def render(comments, notes):
    resp = notes.get('responses', {})
    by_hash = {digest(c): c for c in comments}
    done = lambda c: c['id'] in resp and not blank(resp[c['id']].get('action'))
    opening = (f"Thank you for the reviews of our manuscript, {notes['title'].strip()}. "
               'Our point-by-point responses follow, with each comment quoted in full.')
    if notes.get('changes_highlighted') is True:
        opening += ' New or changed text in the revised manuscript is highlighted.'
    out = [esc(f"Dear {notes['editor'].strip()},"), '', esc(opening), '']
    majors = [m.strip() for m in notes.get('major_changes', []) if not blank(m)]
    if majors:
        out += ['**Major changes**', ''] + ['- ' + esc(m) for m in majors] + ['']
    who = section = None
    for c in comments:
        if c['reviewer'] != who:
            who, section = c['reviewer'], None
            out += ['## ' + esc(who), '']
        if (c.get('section') or None) != section:
            section = c.get('section') or None
            if section:
                out += ['### ' + esc(section), '']
        out += [f"**{esc(c['id'])}**", ''] + quote(c['text']) + ['']
        if done(c):
            out += [esc(answer(resp[c['id']], by_hash)), '']
    if not blank(notes.get('signed')):
        out += ['Sincerely,', '', esc(notes['signed'].strip())]
    letter = '\n'.join(out).rstrip() + '\n'

    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(['id', 'reviewer', 'section', 'comment', 'action', 'response', 'where changed'])
    for c in comments:
        r = resp.get(c['id'], {})
        w.writerow([c['id'], c['reviewer'], c.get('section') or '', c['text']] +
                   ([r['action'].strip(), answer(r, by_hash, False), (r.get('where') or '').strip()]
                    if done(c) else ['', '', '']))
    table = buf.getvalue()

    blanks = [c['id'] for c in comments if not done(c)]
    counts = Counter(resp[c['id']]['action'].strip() for c in comments if done(c))
    summary = '\n'.join(
        [f'{len(comments)} comments; {len(comments) - len(blanks)} answered, {len(blanks)} left blank.',
         'Actions: ' + (', '.join(f'{k} {v}' for k, v in sorted(counts.items())) or 'none') + '.']
        + (['Blank, because the author gave no decision: ' + ', '.join(blanks) + '.'] if blanks else [])
        + ['Every response is the author’s own text. The helper wrote only the opening, the '
           'cross-reference sentences and the “Changed:” wording'
           + (', including the highlighting sentence because changes_highlighted is true.'
              if notes.get('changes_highlighted') is True else '.')]) + '\n'
    return letter, table, summary


def verify_outputs(comments, letter, table):
    """Read the rendered letter and table back and require every comment line in each, once."""
    want = Counter(l for c in comments for l in units(c['text']))
    quoted = []
    for l in letter.splitlines():
        if l.startswith('> '):
            body = l[2:]
            if body.endswith('\\') and (len(body) - len(body.rstrip('\\'))) % 2 == 1:
                body = body[:-1]
            quoted.append(norm(unesc(body)))
    if Counter(quoted) != want:
        fail('internal check failed: the letter does not quote every comment line exactly once')
    rows = list(csv.reader(io.StringIO(table)))[1:]
    if [(r[0], r[3]) for r in rows] != [(c['id'], c['text']) for c in comments]:
        fail('internal check failed: the table does not carry every comment in full')


def publish(outdir, files):
    """Write into a fresh directory, then swap it in, so a failure leaves the old outputs whole."""
    outdir = os.path.abspath(outdir)
    if os.path.exists(outdir) and set(os.listdir(outdir)) - set(OUTPUTS):
        fail(f'{outdir} holds files this helper did not write; choose an empty or new directory')
    parent = os.path.dirname(outdir)
    tmp = tempfile.mkdtemp(dir=parent, prefix='.rebuttal-new-')
    old = None
    try:
        for name, text in files:
            with open(os.path.join(tmp, name), 'w', encoding='utf-8', newline='') as f:
                f.write(text)
        if os.path.exists(outdir):
            old = tempfile.mkdtemp(dir=parent, prefix='.rebuttal-old-')
            os.rmdir(old)
            os.rename(outdir, old)
        os.rename(tmp, outdir)
    except BaseException:
        if old and not os.path.exists(outdir):
            os.rename(old, outdir)
            old = None
        shutil.rmtree(tmp, ignore_errors=True)
        raise
    if old:
        shutil.rmtree(old, ignore_errors=True)


USAGE = """usage: rebuttal.py check DECISION.txt comments.json
       rebuttal.py notes comments.json notes.json
       rebuttal.py build DECISION.txt comments.json notes.json OUTDIR
       rebuttal.py help"""

if __name__ == '__main__':
    a = sys.argv[1:]
    if a == ['help']:
        print(USAGE)
    elif len(a) == 3 and a[0] == 'check':
        data = json.loads(read_text(a[2]))
        n = coverage(read_text(a[1]), data)
        print(f'covered: {n} lines in {len(data["comments"])} comments and {len(data.get("unassigned", []))} '
              'unassigned entries')
    elif len(a) == 3 and a[0] == 'notes':
        if os.path.exists(a[2]):
            fail(f'{a[2]} already exists; not overwriting the author’s notes')
        data = json.loads(read_text(a[1]))
        skel = {'editor': '', 'title': '', 'signed': '', 'changes_highlighted': False, 'major_changes': [],
                'responses': {c['id']: {'excerpt': norm(c['text'])[:80], 'hash': digest(c), 'action': '',
                                        'response': '', 'where': '', 'reason': '', 'see': ''}
                              for c in data['comments']}}
        with open(a[2], 'x', encoding='utf-8') as f:
            json.dump(skel, f, indent=2, ensure_ascii=False)
    elif len(a) == 5 and a[0] == 'build':
        data = json.loads(read_text(a[2]))
        coverage(read_text(a[1]), data)
        notes = json.loads(read_text(a[3]))
        problems = check_notes(data['comments'], notes)
        if problems:
            fail('fix these in the notes before building:\n  ' + '\n  '.join(problems))
        letter, table, summary = render(data['comments'], notes)
        verify_outputs(data['comments'], letter, table)
        publish(a[4], [('letter.md', letter), ('table.csv', table), ('summary.md', summary)])
        print(summary, end='')
    else:
        fail('unrecognised arguments\n' + USAGE)
EOF
python3 rebuttal.py help > /dev/null && echo "rebuttal.py is ready"
```

## Step 1 — split the letter into `comments.json`

Read `decision.txt` and write `comments.json` yourself. The helper does not split the letter,
because heading and numbering styles vary too much to split reliably. It only checks your
split.

```json
{
  "comments": [
    {"id": "R1.1", "reviewer": "Reviewer 1", "section": "", "text": "The authors report that SIRT3 loss raises hepatic acetylation in fasting mice."},
    {"id": "R1.2", "reviewer": "Reviewer 1", "section": "", "text": "1. The increase in Figure 2 rests on one antibody; confirm it by mass spectrometry.\n    (a) Which antibody lot was used?"},
    {"id": "R1.3", "reviewer": "Reviewer 1", "section": "", "text": "2. Report the fold change as 2^10^ or as $x$ = 1024, not both."},
    {"id": "R1.4", "reviewer": "Reviewer 1", "section": "Minor points", "text": "The y-axis in Figure 4 reads <BLANK> ~ no unit, and *bold* or _under_ [sic] # 3."},
    {"id": "R2.1", "reviewer": "Reviewer 2", "section": "", "text": "Like Reviewer 1, I doubt the single-antibody blots."},
    {"id": "R2.2", "reviewer": "Reviewer 2", "section": "", "text": "Please repeat the key experiment in a second strain."},
    {"id": "R2.3", "reviewer": "Reviewer 2", "section": "", "text": "Please provide the raw data:"},
    {"id": "E.1", "reviewer": "Editor", "section": "", "text": "Add a data availability statement."}
  ],
  "unassigned": [
    {"text": "Dear Dr. Rivera,", "reason": "greeting"},
    {"text": "Reviewer #1 (Remarks to the Author):", "reason": "heading"},
    {"text": "Minor points:", "reason": "heading"},
    {"text": "Reviewer II:", "reason": "heading"},
    {"text": "Editor's comments:", "reason": "heading"}
  ]
}
```

Rules for the split:

- **Copy text verbatim, in whole lines.** Every non-blank line of the letter goes into exactly
  one comment's `text` or one `unassigned` entry. Sub-points stay with their parent comment.
- **If a heading shares a line with comment text** (`Reviewer 2: The controls…`), add a line
  break after the heading in `decision.txt` first. Changing whitespace doesn't change the
  text.
- **Set lines aside only with a reason.** Headings, the greeting and sign-off go under
  `unassigned`, each with a `reason`. An editor's request is a comment (`reviewer: "Editor"`),
  never an unassigned line.
- **Name reviewers consistently.** Use one `reviewer` name per reviewer (here, "Reviewer II"
  becomes `Reviewer 2`). Ids must be unique. `section` is optional (`Minor points`).
- **Unclear cases are the author's call.** If you can't tell whether a paragraph is one point
  or two, ask the author. Don't guess.

Then check the split:

```bash
python3 rebuttal.py check decision.txt comments.json
```

It compares the two files line by line, ignoring whitespace. It fails, and lists the lines,
if any line of the letter is missing, assigned twice, or not in the letter at all, or if an
id is duplicated. Fix `comments.json` until it prints `covered`.

## Step 2 — record the author's decisions

```bash
python3 rebuttal.py notes comments.json notes.json
```

This writes a skeleton with one entry per comment and never overwrites an existing file.
Each entry carries:

- `excerpt`: the start of the comment, as a reminder.
- `hash`: a hash of the comment's reviewer, section and text. Leave it alone. `build`
  recomputes the hash from the current `comments.json` and refuses an answer whose comment
  has changed since it was written.

Ask the author about each comment and fill in:

| action | when | also needs |
|---|---|---|
| `changed` | the manuscript changed | `where`: figure panel, page and lines |
| `clarified` | the text now explains something it already did | `where` |
| `disagree` | the author keeps the original | `reason`, and `where` if the response mentions an edit |
| `cannot` | the request is not feasible | `reason`, and `where` if the response mentions an edit |
| `see` | the point was already answered for another reviewer | `see`: that comment's **hash** |
| `noted` | an acknowledgement, such as a reply to a summary | nothing else |

Also fill in:

- `response`: the author's answer, in their words.
- `editor`, `title`, `signed`: the addressee, the manuscript title and the signature.
- `major_changes`: an optional summary list for the top of the letter.
- `changes_highlighted`: set it to `true` only if the revised manuscript really marks its
  changes. Only then does the letter say so.

A `reason` is printed whatever the action. Fields that contain only spaces count as empty.

## Step 3 — what makes the answers work

This is general practice, taken mainly from Noble's ten rules (2017, CC-BY). The *Nature
Methods* editorial on rebuttal letters makes several of the same points.

- **Quote everything and answer everything.** Answer the points the author disagrees with as
  carefully as the rest. The structure of the letter and the helper enforce this.
- **Open with a short overview.** Before the point-by-point section, list the main changes so
  the editor sees the scope.
- **Lead with the answer.** Start each response with a direct yes, no or done, then the
  detail.
- **Do what was asked where you can.** A modest experiment or edit often settles a point
  faster than an argument.
- **Say exactly what changed.** Give a location the reader can check. The `where` field
  enforces this.
- **Make the letter self-contained.** A reviewer should be able to judge the response without
  opening the revised manuscript.
- **Stay courteous, and take responsibility for unclear writing.** If a reviewer misread
  something, say how the text now prevents that, not that they read it wrong.
- **Expect publication.** eLife and several other journals publish the decision letter and
  the response with the paper, so write the letter on the assumption that readers will see
  it.

## Step 4 — build

```bash
python3 rebuttal.py build decision.txt comments.json notes.json rebuttal
```

`build` runs in four stages:

1. **Coverage.** It repeats the coverage check.
2. **Answers.** It checks every answer against the table above, recomputes each hash, and
   resolves each `see` hash to the current id. Comments with no action are not an error:
   they come out blank.
3. **Read-back.** It renders the outputs, then reads the letter and table back and requires
   every comment line to appear in each exactly once.
4. **Swap.** It writes the files into a new directory and swaps that directory in for
   `rebuttal/`. A failed build leaves the previous outputs untouched. It refuses to use a
   directory holding files it did not write.

It writes three files:

- `rebuttal/letter.md`: the letter, with each comment as a block quote and the answer below
  it. Every punctuation mark and leading space in the text is backslash-escaped, so Pandoc and
  other Markdown tools show `$x$`, `2^10^`, `<BLANK>` and `*` exactly as typed.
- `rebuttal/table.csv`: one row per comment, with the full comment and full answer.
- `rebuttal/summary.md`: counts, blank comments, and the only wording the helper added: the
  opening, the cross-reference sentences and the "Changed:" wording.

## What to hand back

1. `rebuttal/letter.md`, for the author to edit and submit.
2. `rebuttal/table.csv`.
3. A separate summary for the author. It covers:
   - each blank comment and why it is blank;
   - every `unassigned` line and its reason;
   - any line breaks added to `decision.txt`;
   - any split decision the author should confirm.

## Limits

- **The split is only as good as the agent's reading.** The coverage check proves nothing was
  lost or duplicated. It cannot prove that a paragraph was attributed to the right reviewer,
  or that two points were not merged into one. The author confirms that.
- **The other checks are mechanical too.** A wrong page number passes. The edit-claim check in
  disagreements is a word list.
- **Converting the letter for a portal is a separate step.** In a plain-text box the block
  quotes are lost, so put the reviewer text in quotation marks there.
- **Related skills.** `journal-selection` and `reviewer-scouting` come before submission, and
  `paperpush` fills the submission portal. This skill comes after review.

## Try it

**Data.**

- **A synthetic letter, written inline.** It has two reviewers and an editor. It includes
  text that Markdown would otherwise alter: `2^10^`, `$x$`, `<BLANK>`, `~`, `*bold*`,
  `_under_`, `[sic]`, `#` and an indented sub-point. It also has a `Reviewer II:` heading and a
  standalone request just before the editor's part.
- **A real decision letter.** eLife article 61909 (Kane et al. 2020), decision letter DOI
  10.7554/eLife.61909.sa1, read from eLife's published article XML. It is CC-BY 4.0, needs no
  account, and was reachable on 2026-12-13.

The Python heredoc in the block stands in for the agent and the author. It writes
`comments.json` and the decisions, which in real use come from reading the letter and asking
the author.

**Run.** The block is self-contained. It works in a new temporary directory and writes its own
copy of the helper, identical to the one in Setup. If you change one copy, change both.

```bash
set -e
d=$(mktemp -d) || exit 1
cd "$d" || exit 1
cat > rebuttal.py <<'EOF'
"""Check that comments.json covers a decision letter line for line, then build a
point-by-point response from the author's own decisions. Standard library only."""
import csv, hashlib, io, json, os, re, shutil, sys, tempfile
from collections import Counter

ACTIONS = ('changed', 'clarified', 'disagree', 'cannot', 'see', 'noted')
EDIT_CLAIM = re.compile(r'\b(added|revised|rewrote|rewritten|expanded|amended|updated|changed|removed|'
                        r'deleted|moved|now (?:state|say|discuss|include|show|report)s?)\b', re.I)
OUTPUTS = ('letter.md', 'table.csv', 'summary.md')


def fail(msg):
    raise SystemExit(f'rebuttal.py: {msg}')


def read_text(path):
    raw = open(path, 'rb').read()
    if raw.startswith((b'\xff\xfe', b'\xfe\xff')) or b'\x00' in raw[:200]:
        fail(f'{path} looks like UTF-16. Re-save it as UTF-8: iconv -f UTF-16 -t UTF-8 {path} > utf8.txt')
    try:
        return raw.decode('utf-8-sig')
    except UnicodeDecodeError as e:
        fail(f'{path} is not UTF-8 (bad byte at offset {e.start}). Re-save it as UTF-8; a Windows export '
             f'is usually cp1252: iconv -f CP1252 -t UTF-8 {path} > utf8.txt')


def norm(s):
    return ' '.join(s.split())


def units(text):
    return [norm(l) for l in text.splitlines() if l.strip()]


def blank(v):
    return not isinstance(v, str) or not v.strip()


def digest(c):
    key = '\x00'.join([norm(c['reviewer']), norm(c.get('section') or ''), norm(c['text'])])
    return hashlib.sha256(key.encode('utf-8')).hexdigest()[:12]


def coverage(letter, data):
    """Every non-blank line of the letter must sit in exactly one comment or unassigned entry."""
    comments, unassigned, problems = data.get('comments'), data.get('unassigned', []), []
    if not isinstance(comments, list) or not comments:
        fail('comments.json has no "comments" list')
    for i, c in enumerate(comments):
        for k in ('id', 'reviewer', 'text'):
            if blank(c.get(k)):
                problems.append(f'comment #{i + 1}: "{k}" is blank')
    for i, u in enumerate(unassigned):
        if blank(u.get('text')) or blank(u.get('reason')):
            problems.append(f'unassigned #{i + 1}: needs both "text" and a "reason"')
    if problems:
        fail('comments.json:\n  ' + '\n  '.join(problems))
    dup_ids = [k for k, n in Counter(c['id'] for c in comments).items() if n > 1]
    dup_hash = [k for k, n in Counter(digest(c) for c in comments).items() if n > 1]
    if dup_ids:
        problems.append(f'duplicate ids: {dup_ids}')
    if dup_hash:
        problems.append('two comments have the same reviewer, section and text; make them distinguishable')
    want = Counter(units(letter))
    got = Counter(l for item in comments + unassigned for l in units(item['text']))
    for line, n in (want - got).items():
        problems.append(f'missing from comments.json ({n}x): {line[:90]!r}')
    for line, n in (got - want).items():
        problems.append(f'not in the letter, or assigned twice ({n}x extra): {line[:90]!r}')
    if problems:
        fail('coverage check failed:\n  ' + '\n  '.join(problems))
    return sum(want.values())


def esc(line):
    """Backslash-escape every ASCII punctuation mark and leading space, so Markdown and Pandoc
    render the line exactly as typed."""
    body = line.lstrip(' \t')
    lead = len(line) - len(body)
    return '\\ ' * lead + re.sub(r'([!-/:-@\[-`{-~])', r'\\\1', body.rstrip())


def unesc(md):
    return re.sub(r'\\(.)', r'\1', md)


def quote(text):
    lines, out = text.split('\n'), []
    for i, l in enumerate(lines):
        if not l.strip():
            out.append('>')
            continue
        more = i + 1 < len(lines) and lines[i + 1].strip()
        out.append('> ' + esc(l) + ('\\' if more else ''))
    return out


def check_notes(comments, notes):
    by_id = {c['id']: c for c in comments}
    by_hash = {digest(c): c for c in comments}
    resp, problems = notes.get('responses', {}), []
    for k in ('editor', 'title'):
        if blank(notes.get(k)):
            problems.append(f'notes.{k} is blank')
    for cid, r in resp.items():
        a = (r.get('action') or '').strip()
        if cid not in by_id:
            problems.append(f'{cid}: no such comment')
            continue
        if r.get('hash') != digest(by_id[cid]):
            problems.append(f'{cid}: the comment changed since this answer was written (hash mismatch); '
                            'check what it answers, then copy the new hash from a fresh notes skeleton')
        if not a:
            if not all(blank(r.get(k)) for k in ('response', 'where', 'reason', 'see')):
                problems.append(f'{cid}: has text but no action')
            continue
        if a not in ACTIONS:
            problems.append(f'{cid}: action {a!r} is not one of {list(ACTIONS)}')
            continue
        if a in ('changed', 'clarified') and blank(r.get('where')):
            problems.append(f'{cid}: says {a} but gives no location (where)')
        if a in ('disagree', 'cannot'):
            if blank(r.get('reason')):
                problems.append(f'{cid}: says {a} but gives no reason')
            if EDIT_CLAIM.search(f"{r.get('response') or ''} {r.get('reason') or ''}") and blank(r.get('where')):
                problems.append(f'{cid}: says the manuscript changed but gives no location (where)')
        if a == 'see':
            t = by_hash.get(r.get('see'))
            tr = resp.get(t['id'], {}) if t else {}
            if not t:
                problems.append(f'{cid}: "see" must be the hash of a current comment')
            elif tr.get('hash') != r.get('see') or blank(tr.get('action')) or tr.get('action') == 'see':
                problems.append(f'{cid}: refers to {t["id"]}, which has no answer of its own')
        elif blank(r.get('response')):
            problems.append(f'{cid}: has an action but no response text')
    return problems


def answer(r, by_hash, with_where=True):
    parts = []
    if r['action'].strip() == 'see':
        t = by_hash[r['see']]
        parts.append(f"Please see our response to {t['reviewer']}, comment {t['id']}.")
    parts += [r[k].strip() for k in ('response', 'reason') if not blank(r.get(k))]
    if with_where and not blank(r.get('where')):
        parts.append(f"Changed: {r['where'].strip().rstrip('.')}.")
    return ' '.join(parts)


def render(comments, notes):
    resp = notes.get('responses', {})
    by_hash = {digest(c): c for c in comments}
    done = lambda c: c['id'] in resp and not blank(resp[c['id']].get('action'))
    opening = (f"Thank you for the reviews of our manuscript, {notes['title'].strip()}. "
               'Our point-by-point responses follow, with each comment quoted in full.')
    if notes.get('changes_highlighted') is True:
        opening += ' New or changed text in the revised manuscript is highlighted.'
    out = [esc(f"Dear {notes['editor'].strip()},"), '', esc(opening), '']
    majors = [m.strip() for m in notes.get('major_changes', []) if not blank(m)]
    if majors:
        out += ['**Major changes**', ''] + ['- ' + esc(m) for m in majors] + ['']
    who = section = None
    for c in comments:
        if c['reviewer'] != who:
            who, section = c['reviewer'], None
            out += ['## ' + esc(who), '']
        if (c.get('section') or None) != section:
            section = c.get('section') or None
            if section:
                out += ['### ' + esc(section), '']
        out += [f"**{esc(c['id'])}**", ''] + quote(c['text']) + ['']
        if done(c):
            out += [esc(answer(resp[c['id']], by_hash)), '']
    if not blank(notes.get('signed')):
        out += ['Sincerely,', '', esc(notes['signed'].strip())]
    letter = '\n'.join(out).rstrip() + '\n'

    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(['id', 'reviewer', 'section', 'comment', 'action', 'response', 'where changed'])
    for c in comments:
        r = resp.get(c['id'], {})
        w.writerow([c['id'], c['reviewer'], c.get('section') or '', c['text']] +
                   ([r['action'].strip(), answer(r, by_hash, False), (r.get('where') or '').strip()]
                    if done(c) else ['', '', '']))
    table = buf.getvalue()

    blanks = [c['id'] for c in comments if not done(c)]
    counts = Counter(resp[c['id']]['action'].strip() for c in comments if done(c))
    summary = '\n'.join(
        [f'{len(comments)} comments; {len(comments) - len(blanks)} answered, {len(blanks)} left blank.',
         'Actions: ' + (', '.join(f'{k} {v}' for k, v in sorted(counts.items())) or 'none') + '.']
        + (['Blank, because the author gave no decision: ' + ', '.join(blanks) + '.'] if blanks else [])
        + ['Every response is the author’s own text. The helper wrote only the opening, the '
           'cross-reference sentences and the “Changed:” wording'
           + (', including the highlighting sentence because changes_highlighted is true.'
              if notes.get('changes_highlighted') is True else '.')]) + '\n'
    return letter, table, summary


def verify_outputs(comments, letter, table):
    """Read the rendered letter and table back and require every comment line in each, once."""
    want = Counter(l for c in comments for l in units(c['text']))
    quoted = []
    for l in letter.splitlines():
        if l.startswith('> '):
            body = l[2:]
            if body.endswith('\\') and (len(body) - len(body.rstrip('\\'))) % 2 == 1:
                body = body[:-1]
            quoted.append(norm(unesc(body)))
    if Counter(quoted) != want:
        fail('internal check failed: the letter does not quote every comment line exactly once')
    rows = list(csv.reader(io.StringIO(table)))[1:]
    if [(r[0], r[3]) for r in rows] != [(c['id'], c['text']) for c in comments]:
        fail('internal check failed: the table does not carry every comment in full')


def publish(outdir, files):
    """Write into a fresh directory, then swap it in, so a failure leaves the old outputs whole."""
    outdir = os.path.abspath(outdir)
    if os.path.exists(outdir) and set(os.listdir(outdir)) - set(OUTPUTS):
        fail(f'{outdir} holds files this helper did not write; choose an empty or new directory')
    parent = os.path.dirname(outdir)
    tmp = tempfile.mkdtemp(dir=parent, prefix='.rebuttal-new-')
    old = None
    try:
        for name, text in files:
            with open(os.path.join(tmp, name), 'w', encoding='utf-8', newline='') as f:
                f.write(text)
        if os.path.exists(outdir):
            old = tempfile.mkdtemp(dir=parent, prefix='.rebuttal-old-')
            os.rmdir(old)
            os.rename(outdir, old)
        os.rename(tmp, outdir)
    except BaseException:
        if old and not os.path.exists(outdir):
            os.rename(old, outdir)
            old = None
        shutil.rmtree(tmp, ignore_errors=True)
        raise
    if old:
        shutil.rmtree(old, ignore_errors=True)


USAGE = """usage: rebuttal.py check DECISION.txt comments.json
       rebuttal.py notes comments.json notes.json
       rebuttal.py build DECISION.txt comments.json notes.json OUTDIR
       rebuttal.py help"""

if __name__ == '__main__':
    a = sys.argv[1:]
    if a == ['help']:
        print(USAGE)
    elif len(a) == 3 and a[0] == 'check':
        data = json.loads(read_text(a[2]))
        n = coverage(read_text(a[1]), data)
        print(f'covered: {n} lines in {len(data["comments"])} comments and {len(data.get("unassigned", []))} '
              'unassigned entries')
    elif len(a) == 3 and a[0] == 'notes':
        if os.path.exists(a[2]):
            fail(f'{a[2]} already exists; not overwriting the author’s notes')
        data = json.loads(read_text(a[1]))
        skel = {'editor': '', 'title': '', 'signed': '', 'changes_highlighted': False, 'major_changes': [],
                'responses': {c['id']: {'excerpt': norm(c['text'])[:80], 'hash': digest(c), 'action': '',
                                        'response': '', 'where': '', 'reason': '', 'see': ''}
                              for c in data['comments']}}
        with open(a[2], 'x', encoding='utf-8') as f:
            json.dump(skel, f, indent=2, ensure_ascii=False)
    elif len(a) == 5 and a[0] == 'build':
        data = json.loads(read_text(a[2]))
        coverage(read_text(a[1]), data)
        notes = json.loads(read_text(a[3]))
        problems = check_notes(data['comments'], notes)
        if problems:
            fail('fix these in the notes before building:\n  ' + '\n  '.join(problems))
        letter, table, summary = render(data['comments'], notes)
        verify_outputs(data['comments'], letter, table)
        publish(a[4], [('letter.md', letter), ('table.csv', table), ('summary.md', summary)])
        print(summary, end='')
    else:
        fail('unrecognised arguments\n' + USAGE)
EOF
cat > decision.txt <<'EOF'
Dear Dr. Rivera,

Reviewer #1 (Remarks to the Author):

The authors report that SIRT3 loss raises hepatic acetylation in fasting mice.

1. The increase in Figure 2 rests on one antibody; confirm it by mass spectrometry.
    (a) Which antibody lot was used?

2. Report the fold change as 2^10^ or as $x$ = 1024, not both.

Minor points:

The y-axis in Figure 4 reads <BLANK> ~ no unit, and *bold* or _under_ [sic] # 3.

Reviewer II:

Like Reviewer 1, I doubt the single-antibody blots.

Please repeat the key experiment in a second strain.

Please provide the raw data:

Editor's comments:
Add a data availability statement.
EOF
cat > comments.json <<'EOF'
{
  "comments": [
    {"id": "R1.1", "reviewer": "Reviewer 1", "section": "", "text": "The authors report that SIRT3 loss raises hepatic acetylation in fasting mice."},
    {"id": "R1.2", "reviewer": "Reviewer 1", "section": "", "text": "1. The increase in Figure 2 rests on one antibody; confirm it by mass spectrometry.\n    (a) Which antibody lot was used?"},
    {"id": "R1.3", "reviewer": "Reviewer 1", "section": "", "text": "2. Report the fold change as 2^10^ or as $x$ = 1024, not both."},
    {"id": "R1.4", "reviewer": "Reviewer 1", "section": "Minor points", "text": "The y-axis in Figure 4 reads <BLANK> ~ no unit, and *bold* or _under_ [sic] # 3."},
    {"id": "R2.1", "reviewer": "Reviewer 2", "section": "", "text": "Like Reviewer 1, I doubt the single-antibody blots."},
    {"id": "R2.2", "reviewer": "Reviewer 2", "section": "", "text": "Please repeat the key experiment in a second strain."},
    {"id": "R2.3", "reviewer": "Reviewer 2", "section": "", "text": "Please provide the raw data:"},
    {"id": "E.1", "reviewer": "Editor", "section": "", "text": "Add a data availability statement."}
  ],
  "unassigned": [
    {"text": "Dear Dr. Rivera,", "reason": "greeting"},
    {"text": "Reviewer #1 (Remarks to the Author):", "reason": "heading"},
    {"text": "Minor points:", "reason": "heading"},
    {"text": "Reviewer II:", "reason": "heading"},
    {"text": "Editor's comments:", "reason": "heading"}
  ]
}
EOF
python3 rebuttal.py check decision.txt comments.json
python3 rebuttal.py notes comments.json notes.json
python3 - <<'PY'
# Stand-in for the author: fill the skeleton, keeping each hash.
import json
n = json.load(open('notes.json'))
n.update(editor='Dr. Okafor', title='SIRT3 loss raises hepatic acetylation during fasting',
         signed='Ana Rivera, on behalf of all authors',
         major_changes=['Added mass-spectrometry confirmation of the acetylation increase (new Fig. 2d).'])
R = n['responses']
R['R1.1'].update(action='noted', response='We thank the reviewer for this summary.')
R['R1.2'].update(action='changed', where='new Fig. 2d; Supplementary Fig. 3',
                 response='We quantified acetyl-lysine peptides by LC-MS/MS in the same livers; the increase matches the blots.')
R['R1.3'].update(action='changed', where='Results, p. 6, line 120', response='We now report the fold change once, as 1024.')
R['R1.4'].update(action='changed', where='Fig. 4b', response='The axis now shows its unit, mM.')
R['R2.1'].update(action='see', see=R['R1.2']['hash'])
R['R2.2'].update(action='disagree', response='We respectfully disagree that a second strain is needed for the central claim.',
                 reason='The SIRT3 knockout exists only on C57BL/6J, and backcrossing would take more than a year.')
R['R2.3'].update(action='changed', where='Data availability, p. 22', response='Raw data are deposited at Zenodo.')
R['E.1'].update(action='changed', where='p. 22', response='We added a data availability statement.')
json.dump(n, open('notes.json', 'w'), indent=2)
PY
python3 rebuttal.py build decision.txt comments.json notes.json out
python3 - <<'PY'
import copy, csv, json, os, re, shutil, subprocess, urllib.request
import xml.etree.ElementTree as ET
def run(*a):
    return subprocess.run(['python3', 'rebuttal.py', *a], capture_output=True, text=True)
def dump(obj, name):
    json.dump(obj, open(name, 'w')); return name
def flat(s):
    return ' '.join(s.split())
data, notes = json.load(open('comments.json')), json.load(open('notes.json'))

# 1. Coverage: dropping, duplicating or inventing a line fails the check.
for label, mutate, msg in [
        ('drop', lambda d: d['comments'].pop(6), 'missing from comments.json'),
        ('duplicate', lambda d: d['comments'].append(dict(d['comments'][0], id='R1.9')), 'assigned twice'),
        ('edit', lambda d: d['comments'][2].update(text='2. Report the fold change once.'), 'missing from comments.json')]:
    d = copy.deepcopy(data); mutate(d)
    r = run('check', 'decision.txt', dump(d, 'mut.json'))
    assert r.returncode != 0 and msg in r.stderr, (label, r.stderr)

# 2. Every fixture line, written out by hand, survives into the letter, the CSV and (if present) Pandoc.
EXPECTED = ['The authors report that SIRT3 loss raises hepatic acetylation in fasting mice.',
            '1. The increase in Figure 2 rests on one antibody; confirm it by mass spectrometry.',
            '(a) Which antibody lot was used?',
            '2. Report the fold change as 2^10^ or as $x$ = 1024, not both.',
            'The y-axis in Figure 4 reads <BLANK> ~ no unit, and *bold* or _under_ [sic] # 3.',
            'Like Reviewer 1, I doubt the single-antibody blots.',
            'Please repeat the key experiment in a second strain.',
            'Please provide the raw data:',
            'Add a data availability statement.']
quoted = [flat(re.sub(r'\\(.)', r'\1', l[2:].rstrip('\\'))) for l in open('out/letter.md').read().splitlines()
          if l.startswith('> ')]
assert sorted(quoted) == sorted(EXPECTED), quoted
table = ' '.join(r[3] for r in csv.reader(open('out/table.csv')))
assert all(e in flat(table) for e in EXPECTED)
if shutil.which('pandoc'):
    for fmt in ('markdown', 'commonmark', 'gfm'):
        plain = flat(subprocess.run(['pandoc', '-f', fmt, '-t', 'plain', 'out/letter.md'],
                                    capture_output=True, text=True, check=True).stdout)
        assert all(e in plain for e in EXPECTED), fmt
    print('pandoc round trip: all fixture lines intact in markdown, commonmark and gfm')
letter = open('out/letter.md').read()
assert 'highlighted' not in letter
assert 'comment R1\\.2\\.' in letter                     # R2.1's cross-reference, resolved by hash

# 3. Binding: a changed comment, a moved section, a duplicate id or a stale "see" is refused.
before = {f: open(f'out/{f}').read() for f in os.listdir('out')}
for label, mutate, msg in [
        ('text', lambda d, n: d['comments'][3].update(text=d['comments'][3]['text'] + ' x'), 'hash mismatch'),
        ('section', lambda d, n: d['comments'][3].update(section='Major points'), 'hash mismatch'),
        ('dup id', lambda d, n: d['comments'][5].update(id='R2.1'), 'duplicate ids'),
        ('see', lambda d, n: n['responses']['R2.1'].update(see='0' * 12), 'must be the hash of a current comment'),
        ('reason', lambda d, n: n['responses']['R2.2'].update(reason='  '), 'R2.2: says disagree but gives no reason')]:
    d, n = copy.deepcopy(data), copy.deepcopy(notes); mutate(d, n)
    if label == 'text':        # keep the letter consistent so only the binding can fail
        open('dec2.txt', 'w').write(open('decision.txt').read().replace('# 3.', '# 3. x'))
    r = run('build', 'dec2.txt' if label == 'text' else 'decision.txt', dump(d, 'm.json'), dump(n, 'n.json'), 'out')
    assert r.returncode != 0 and msg in r.stderr, (label, r.stderr)
assert {f: open(f'out/{f}').read() for f in os.listdir('out')} == before   # failed builds left out/ alone

# 4. A comment with no decision is left blank and named.
n = copy.deepcopy(notes); n['responses']['R2.2'].update(action='', response='', reason='')
assert run('build', 'decision.txt', 'comments.json', dump(n, 'n.json'), 'part').returncode == 0
assert {r[0]: r for r in csv.reader(open('part/table.csv'))}['R2.2'][4:] == ['', '', '']
assert 'Blank, because the author gave no decision: R2.2.' in open('part/summary.md').read()

# 5. A real CC-BY decision letter: eLife 61909, every block of the published decision letter.
xml = urllib.request.urlopen('https://raw.githubusercontent.com/elifesciences/elife-article-xml/'
                             'master/articles/elife-61909-v3.xml', timeout=60).read()
root = ET.fromstring(xml)
assert root.find('.//license').get('{http://www.w3.org/1999/xlink}href').endswith('/by/4.0/')
body = next(s for s in root.iter('sub-article') if s.get('article-type') == 'decision-letter').find('body')
blocks = [flat(''.join(b.itertext())) for b in body]
open('elife.txt', 'w', encoding='utf-8').write('\n\n'.join(blocks) + '\n')
# Stand-in for the agent: numbered paragraphs are the requests; everything else is set aside, with a reason.
el = {'comments': [], 'unassigned': []}
for b in blocks:
    if re.match(r'\d+\) ', b):
        el['comments'].append({'id': f'E.{len(el["comments"]) + 1}', 'reviewer': 'Editor',
                               'section': 'Essential revisions', 'text': b})
    else:
        el['unassigned'].append({'text': b, 'reason': 'not a revision request'})
r = run('check', 'elife.txt', dump(el, 'elife.json'))
assert r.returncode == 0, r.stderr
print('eLife 61909:', r.stdout.strip())
assert [c['text'][:3] for c in el['comments']] == ['1) ', '2) ', '3) ', '4) ']
gone = copy.deepcopy(el); gone['comments'].pop(1)
assert run('check', 'elife.txt', dump(gone, 'g.json')).returncode != 0          # a lost request is caught
open('elife-edited.txt', 'w').write(open('elife.txt').read().replace(blocks[10], 'placeholder'))
assert run('check', 'elife-edited.txt', 'elife.json').returncode != 0          # so is a changed source
print('all checks passed')
PY
```

**Expect.** These are invariants, so a failure means the helper is wrong.

- `check` prints `covered: 14 lines in 8 comments and 5 unassigned entries`. Dropping,
  duplicating or editing a line makes it fail.
- The nine fixture lines, written out by hand in the test, are each quoted exactly once in the
  letter and appear in full in the CSV. When `pandoc` is installed, they also come through
  Pandoc's markdown, commonmark and gfm readers unchanged.
- `R2.1`'s cross-reference resolves to `R1.2` through its hash. The letter makes no
  highlighting claim.
- The build refuses each of these, and every refusal leaves `out/` byte-for-byte unchanged:
  - a changed comment text;
  - a changed section;
  - a duplicate id;
  - a `see` that points at no comment;
  - a whitespace-only reason.
- A comment with no decision is blank in the CSV and named in the summary.
- For eLife 61909, every block of the published decision letter is covered. Removing a
  request, or changing the source text, makes the check fail.

Observed on 2026-12-13, which can drift if eLife revises the article:

- `eLife 61909: covered: 14 lines in 4 comments and 10 unassigned entries`. The run ends with
  `all checks passed`.

## Sources

- Noble WS. Ten simple rules for writing a response to reviewers. *PLoS Comput Biol* 13,
  e1005730 (2017). https://doi.org/10.1371/journal.pcbi.1005730 (CC-BY 4.0)
- How to write a rebuttal letter. *Nature Methods* 23, 1919 (2026), editorial.
  https://doi.org/10.1038/s41592-026-03261-0
- eLife publishes decision letters and author responses with its articles. The real fixture is
  https://doi.org/10.7554/eLife.61909.sa1 (CC-BY 4.0).
