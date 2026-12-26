---
name: rebuttal-letter
description: Turn a decision letter and the author's own decisions into a point-by-point response to reviewers — every comment quoted in full and answered, with where each change sits and reasons for any disagreement.
category: communication
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.1
tags: [publishing, peer-review, manuscript]
covers: [rebuttal letter, response to reviewers, response to referees, point-by-point response, revision, revised manuscript, decision letter, major revision, minor revision, reviewer comments, referee report, resubmission, essential revisions, transparent peer review, elife]
datasets: [https://raw.githubusercontent.com/elifesciences/elife-article-xml/master/articles/elife-61909-v3.xml]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-13
  against: Python 3.14.6 and Python 3.9.6, standard library only; macOS iconv for the cp1252 hint; eLife article XML for 61909 as of 2026-12-13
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
   aside. The text is matched verbatim and in order, and each set-aside line carries a reason
   from a fixed list.
2. Each answer is still attached to the comment it was written for.
3. Every change has a location, and every refusal has a reason.
4. The finished letter and table quote every comment in full, under its own reviewer and
   section.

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
text in `decision.txt`. A UTF-16 file with a byte-order mark, a common Word export, is read as it
is. Any other file that is not UTF-8 is refused, with advice to re-export it as UTF-8 text. For
Windows cp1252 the message also gives an `iconv` command, which writes a new file next to the
input and refuses to overwrite anything.

```bash
(set -o noclobber; cat > rebuttal.py <<'EOF'
"""Check that comments.json covers a decision letter exactly, then build a plain-text
point-by-point response from the author's own decisions. Standard library only."""
import csv, hashlib, io, json, os, re, sys, time

ACTIONS = ('changed', 'clarified', 'disagree', 'cannot', 'see', 'noted')
REASONS = ('salutation', 'sign-off', 'heading', 'editor boilerplate', 'other')
EDIT_CLAIM = re.compile(r'\b(added|revised|rewrote|rewritten|expanded|amended|updated|changed|removed|'
                        r'deleted|moved|now (?:state|say|discuss|include|show|report)s?)\b', re.I)
HEADER = ['id', 'reviewer', 'section', 'comment', 'action', 'response', 'where changed']


def fail(msg):
    raise SystemExit(f'rebuttal.py: {msg}')


def read_text(path):
    raw = open(path, 'rb').read()
    if raw.startswith((b'\xff\xfe', b'\xfe\xff')):
        return raw.decode('utf-16')
    try:
        if b'\x00' in raw:
            raise UnicodeDecodeError('utf-8', raw, raw.index(b'\x00'), raw.index(b'\x00') + 1, 'NUL byte')
        return raw.decode('utf-8-sig')
    except UnicodeDecodeError as e:
        hint = ('Re-export the letter as UTF-8 text.' if b'\x00' in raw else
                'Re-export the letter as UTF-8 text, or if it came from Windows (cp1252), convert it to a new '
                f'file and use that: (set -o noclobber; iconv -f CP1252 -t UTF-8 {path} > {path}.utf8.txt)')
        fail(f'{path} is not UTF-8 (bad byte at offset {e.start}). {hint}')


def split_lines(text):
    return text.replace('\r\n', '\n').replace('\r', '\n').split('\n')


def lines_of(text):
    """Split on line endings only (\\n, \\r\\n, \\r), so form feeds, tabs and other characters stay
    in the text; only trailing spaces are dropped; a line is blank only if empty."""
    out = [l.rstrip(' ') for l in split_lines(text)]
    while out and not out[0]:
        out.pop(0)
    while out and not out[-1]:
        out.pop()
    return out


def blank(v):
    return not isinstance(v, str) or not v.strip()


def digest(c):
    key = json.dumps([c['reviewer'], c.get('section') or '', '\n'.join(lines_of(c['text']))], ensure_ascii=False)
    return hashlib.sha256(key.encode('utf-8')).hexdigest()[:12]


def coverage(letter, data):
    """Each comment and unassigned entry names its first line in the letter ("line", counting from 1).
    Its text must match the letter verbatim from there; comments must be in letter order; together
    the entries cover every non-empty line exactly once. Returns id -> identity ("L<line>:<hash>")."""
    comments, unassigned, problems = data.get('comments'), data.get('unassigned', []), []
    if not isinstance(comments, list) or not comments:
        fail('comments.json has no "comments" list')
    for i, c in enumerate(comments):
        problems += [f'comment #{i + 1}: "{k}" is blank' for k in ('id', 'reviewer', 'text') if blank(c.get(k))]
    for i, u in enumerate(unassigned):
        if blank(u.get('text')):
            problems.append(f'unassigned #{i + 1}: "text" is blank')
        if u.get('reason') not in REASONS:
            problems.append(f'unassigned #{i + 1}: reason must be one of {list(REASONS)}')
        elif u['reason'] == 'other' and blank(u.get('explanation')):
            problems.append(f'unassigned #{i + 1}: reason "other" needs an "explanation"')
    for i, x in enumerate(comments + unassigned):
        if not isinstance(x.get('line'), int) or isinstance(x.get('line'), bool) or x['line'] < 1:
            problems.append(f'entry #{i + 1}: "line" must be its first line number in the letter')
    ids = [c.get('id') for c in comments]
    problems += [f'duplicate id: {i}' for i in sorted({i for i in ids if ids.count(i) > 1})]
    if problems:
        fail('comments.json:\n  ' + '\n  '.join(problems))
    L = [l.rstrip(' ') for l in split_lines(letter)]
    used = [False] * len(L)
    for name, x in [(f"comment {c['id']}", c) for c in comments] + \
                   [(f'unassigned #{i + 1}', u) for i, u in enumerate(unassigned)]:
        seg, s = lines_of(x['text']), x['line'] - 1
        if L[s:s + len(seg)] != seg:
            problems.append(f'{name}: its text is not in the letter verbatim at line {x["line"]}')
        elif any(used[s:s + len(seg)]):
            problems.append(f'{name}: lines {x["line"]}-{x["line"] + len(seg) - 1} are already used by another entry')
        else:
            used[s:s + len(seg)] = [True] * len(seg)
    if [c['line'] for c in comments] != sorted(c['line'] for c in comments):
        problems.append('comments are not listed in letter order')
    problems += [f'line {k + 1} is in no comment or unassigned entry: {l[:80]!r}'
                 for k, l in enumerate(L) if l and not used[k]]
    if problems:
        fail('coverage check failed:\n  ' + '\n  '.join(problems))
    return {c['id']: f"L{c['line']}:{digest(c)}" for c in comments}


def check_notes(comments, notes, idents):
    """idents maps id -> identity (start line in the letter + hash). Returns (responses, problems)."""
    by_id = {c['id']: c for c in comments}
    by_ident = {v: k for k, v in idents.items()}
    resp, problems = {}, [f'notes.{k} is blank' for k in ('editor', 'title') if blank(notes.get(k))]
    for cid, r in notes.get('responses', {}).items():
        resp[cid] = r = dict(r, action=(r.get('action') or '').strip().lower())
        a = r['action']
        if cid not in by_id:
            problems.append(f'{cid}: no such comment')
        elif r.get('identity') != idents[cid]:
            problems.append(f'{cid}: this answer was written for a different comment, or the comment changed '
                            f'(identity {r.get("identity")!r}, now {idents[cid]!r})')
        elif not a:
            if not all(blank(r.get(k)) for k in ('response', 'where', 'reason', 'see')):
                problems.append(f'{cid}: has text but no action')
        elif a not in ACTIONS:
            problems.append(f'{cid}: action {a!r} is not one of {list(ACTIONS)}')
        else:
            edit = a in ('changed', 'clarified')
            if edit and blank(r.get('where')):
                problems.append(f'{cid}: says {a} but gives no location (where)')
            if not edit and not blank(r.get('where')):
                problems.append(f'{cid}: gives a location, but only changed or clarified answers report an edit')
            if not edit and EDIT_CLAIM.search(f"{r.get('response') or ''} {r.get('reason') or ''}"):
                problems.append(f'{cid}: reports an edit, so its action must be changed or clarified, with a location')
            if a in ('disagree', 'cannot') and blank(r.get('reason')):
                problems.append(f'{cid}: says {a} but gives no reason')
            if a != 'see' and blank(r.get('response')):
                problems.append(f'{cid}: has an action but no response text')
    for cid, r in resp.items():
        seen, cur = [cid], r
        while cur.get('action') == 'see' and cid in by_id:
            t = by_ident.get((cur.get('see') or '').strip())
            nxt = resp.get(t)
            if t in seen:
                problems.append(f'{cid}: "see" references go round in a circle')
            elif not t or not nxt or nxt.get('identity') != idents[t] or not nxt['action']:
                problems.append(f'{cid}: "see" must be the identity of a current comment that has its own answer')
            else:
                seen.append(t)
                cur = nxt
                continue
            break
        else:
            if len(seen) > 1:
                r['_target'] = by_id[seen[-1]]
    return resp, problems


def answer(r, with_where=True):
    parts = []
    if r['action'] == 'see':
        t = r['_target']
        parts.append(f"Please see our response to {t['reviewer']}, comment {t['id']}.")
    parts += [r[k].strip() for k in ('response', 'reason') if not blank(r.get(k))]
    if with_where and r['action'] in ('changed', 'clarified'):
        parts.append(f"Changed: {r['where'].strip().rstrip('.')}.")
    return ' '.join(parts)


def label(c):
    return f"{c['id']} ({c['reviewer']}" + (f" · {c['section']}" if not blank(c.get('section')) else '') + ')'


def block(c, resp):
    out = [label(c)] + [('> ' + l) if l else '>' for l in lines_of(c['text'])] + ['']
    r = resp.get(c['id'])
    return out + ([answer(r), ''] if r and r['action'] else [])


def render(comments, unassigned, notes, resp):
    opening = (f"Thank you for the reviews of our manuscript, {notes['title'].strip()}. "
               'Our point-by-point responses follow, with each comment quoted in full.')
    if notes.get('changes_highlighted') is True:
        opening += ' New or changed text in the revised manuscript is highlighted.'
    out = [f"Dear {notes['editor'].strip()},", '', opening, '']
    majors = [m.strip() for m in notes.get('major_changes', []) if not blank(m)]
    if majors:
        out += ['Major changes:'] + ['- ' + m for m in majors] + ['']
    for c in comments:
        out += block(c, resp)
    if not blank(notes.get('signed')):
        out += ['Sincerely,', notes['signed'].strip()]
    letter = '\n'.join(out).rstrip('\n') + '\n'
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator='\n')
    w.writerow(HEADER)
    for row in table_rows(comments, resp):
        w.writerow(row)
    done = [c for c in comments if c['id'] in resp and resp[c['id']]['action']]
    blanks = [c['id'] for c in comments if c not in done]
    counts = {}
    for c in done:
        counts[resp[c['id']]['action']] = counts.get(resp[c['id']]['action'], 0) + 1
    summ = [f'{len(comments)} comments; {len(done)} answered, {len(blanks)} left blank.',
            'Actions: ' + (', '.join(f'{k} {v}' for k, v in sorted(counts.items())) or 'none') + '.']
    if blanks:
        summ.append('Blank, because the author gave no decision: ' + ', '.join(blanks) + '.')
    summ += ['', 'Lines set aside as not needing an answer. Confirm none of them is a request:']
    for u in unassigned:
        why = u['reason'] + (f": {u['explanation'].strip()}" if u['reason'] == 'other' else '')
        summ += [f'[{why}]'] + ['    ' + l for l in lines_of(u['text'])]
    summ += ['', 'Every response is the author’s own text. The helper wrote only the opening, the '
                 'cross-reference sentences and the “Changed:” wording'
             + (', including the highlighting sentence (changes_highlighted is true).'
                if notes.get('changes_highlighted') is True else '.')]
    return letter, buf.getvalue(), '\n'.join(summ) + '\n'


def table_rows(comments, resp):
    for c in comments:
        r = resp.get(c['id'])
        ans = [r['action'], answer(r, False), (r.get('where') or '').strip()] if r and r['action'] else ['', '', '']
        yield [c['id'], c['reviewer'], c.get('section') or '', '\n'.join(lines_of(c['text']))] + ans


def verify(comments, resp, letter, table):
    """Read both outputs back: every comment block, in order, and every table cell."""
    lines, pos = letter.split('\n'), 0
    for c in comments:
        want = block(c, resp)
        try:
            pos = lines.index(want[0], pos)
        except ValueError:
            fail(f"internal check failed: {c['id']} is missing from the letter")
        if lines[pos:pos + len(want)] != want:
            fail(f"internal check failed: {c['id']} is not quoted exactly in the letter")
        pos += len(want)
    rows = list(csv.reader(io.StringIO(table)))
    if rows[0] != HEADER or rows[1:] != list(table_rows(comments, resp)):
        fail('internal check failed: the table does not match the inputs')


def publish(outdir, files):
    """Make a new directory (os.mkdir fails if anything is there) and write into it; on failure,
    remove only what this call created."""
    os.mkdir(outdir)
    written = []
    try:
        for name, text in files:
            path = os.path.join(outdir, name)
            with open(path, 'x', encoding='utf-8', newline='') as f:
                written.append(path)
                f.write(text)
    except BaseException:
        for p in written:
            os.unlink(p)
        os.rmdir(outdir)
        raise
    return os.path.abspath(outdir)


USAGE = """usage: rebuttal.py check DECISION.txt comments.json
       rebuttal.py notes comments.json DECISION.txt notes.json
       rebuttal.py build DECISION.txt comments.json notes.json [NEW_OUTDIR]
       rebuttal.py help"""

if __name__ == '__main__':
    a = sys.argv[1:]
    if a == ['help']:
        print(USAGE)
    elif len(a) == 3 and a[0] == 'check':
        data, letter = json.loads(read_text(a[2])), read_text(a[1])
        coverage(letter, data)
        n = sum(1 for l in lines_of(letter) if l)
        print(f'covered: {n} lines in {len(data["comments"])} comments and {len(data.get("unassigned", []))} '
              'unassigned entries')
    elif len(a) == 4 and a[0] == 'notes':
        data = json.loads(read_text(a[1]))
        idents = coverage(read_text(a[2]), data)
        skel = {'letter_sha256': hashlib.sha256(read_text(a[2]).encode('utf-8')).hexdigest(), 'editor': '', 'title': '', 'signed': '', 'changes_highlighted': False, 'major_changes': [],
                'responses': {c['id']: {'excerpt': ' '.join(c['text'].split())[:80], 'identity': idents[c['id']],
                                        'action': '', 'response': '', 'where': '', 'reason': '', 'see': ''}
                              for c in data['comments']}}
        try:
            with open(a[3], 'x', encoding='utf-8') as f:
                json.dump(skel, f, indent=2, ensure_ascii=False)
        except FileExistsError:
            fail(f'{a[3]} already exists; not overwriting the author\u2019s notes')
    elif len(a) in (4, 5) and a[0] == 'build':
        data = json.loads(read_text(a[2]))
        idents = coverage(read_text(a[1]), data)
        notes = json.loads(read_text(a[3]))
        if notes.get('letter_sha256') != hashlib.sha256(read_text(a[1]).encode('utf-8')).hexdigest():
            fail('the decision letter changed since notes were written; regenerate notes and carry the answers over')
        resp, problems = check_notes(data['comments'], notes, idents)
        if problems:
            fail('fix these in the notes before building:\n  ' + '\n  '.join(problems))
        letter, table, summary = render(data['comments'], data.get('unassigned', []), notes, resp)
        verify(data['comments'], resp, letter, table)
        out = a[4] if len(a) == 5 else time.strftime('rebuttal-%Y%m%dT%H%M%SZ', time.gmtime())
        try:
            where = publish(out, [('letter.txt', letter), ('table.csv', table), ('summary.txt', summary)])
        except FileExistsError:
            fail(f'{out} already exists; build writes only to a new directory')
        print(summary, end='')
        print(f'written to {where}')
    else:
        fail('unrecognised arguments\n' + USAGE)
EOF
) && python3 rebuttal.py help > /dev/null && echo "rebuttal.py is ready"
```

`noclobber` makes the shell refuse to replace an existing `rebuttal.py`. If one is already
there, the shell stops the block with an error ("cannot overwrite existing file" in bash, "file
exists" in zsh) and leaves the file alone.

## Step 1 — split the letter into `comments.json`

Read `decision.txt` and write `comments.json` yourself. The helper does not split the letter,
because heading and numbering styles vary too much to split reliably. It only checks your
split.

```json
{
  "comments": [
    {
      "id": "R1.1",
      "line": 5,
      "reviewer": "Reviewer 1",
      "section": "",
      "text": "The authors report that SIRT3 loss raises hepatic acetylation in fasting mice."
    },
    {
      "id": "R1.2",
      "line": 7,
      "reviewer": "Reviewer 1",
      "section": "",
      "text": "1. The increase in Figure 2 rests on one antibody; confirm it by mass spectrometry.\n    (a) Which antibody lot was used?"
    },
    {
      "id": "R1.3",
      "line": 10,
      "reviewer": "Reviewer 1",
      "section": "",
      "text": "2. Report the fold change as 2^10^ or as $x$ = 1024, not both."
    },
    {
      "id": "R1.4",
      "line": 14,
      "reviewer": "Reviewer 1",
      "section": "Minor points",
      "text": "The y-axis in Figure 4 reads <BLANK> ~ no unit, and *bold* or _under_ [sic] # 3."
    },
    {
      "id": "R2.1",
      "line": 18,
      "reviewer": "Reviewer 2",
      "section": "",
      "text": "Like Reviewer 1, I doubt the single-antibody blots."
    },
    {
      "id": "R2.2",
      "line": 20,
      "reviewer": "Reviewer 2",
      "section": "",
      "text": "Please repeat the key experiment in a second strain."
    },
    {
      "id": "R2.3",
      "line": 22,
      "reviewer": "Reviewer 2",
      "section": "",
      "text": "Please provide the raw data:"
    },
    {
      "id": "E.1",
      "line": 25,
      "reviewer": "Editor",
      "section": "",
      "text": "Add a data availability statement."
    }
  ],
  "unassigned": [
    {
      "line": 1,
      "text": "Dear Dr. Rivera,",
      "reason": "salutation"
    },
    {
      "line": 3,
      "text": "Reviewer #1 (Remarks to the Author):",
      "reason": "heading"
    },
    {
      "line": 12,
      "text": "Minor points:",
      "reason": "heading"
    },
    {
      "line": 16,
      "text": "Reviewer II:",
      "reason": "heading"
    },
    {
      "line": 24,
      "text": "Editor's comments:",
      "reason": "heading"
    }
  ]
}
```

Rules for the split:

- **Copy text verbatim, in whole lines, with the line it starts on.** Every non-empty line of
  the letter goes into exactly one comment's `text` or one `unassigned` entry, as one unbroken
  run of lines. `line` is the entry's first line number in `decision.txt`, counting from 1. List
  the comments in letter order. Internal spaces, no-break spaces and form feeds count, so copy
  them as they are. Sub-points stay with their parent comment.
- **If a heading shares a line with comment text** (`Reviewer 2: The controls…`), add a line
  break after the heading in `decision.txt` first. Changing whitespace doesn't change the
  text.
- **Set lines aside only with a reason from a fixed list.** The `reason` must be one of
  `salutation`, `sign-off`, `heading` or `editor boilerplate`. Anything else is `other`, with an
  `explanation`. Requests are never set aside, including an editor's request, which is a
  comment with `reviewer: "Editor"`. `build` prints every set-aside line in the summary for the
  author to confirm.
- **Name reviewers consistently.** Use one `reviewer` name per reviewer (here, "Reviewer II"
  becomes `Reviewer 2`). Ids must be unique. `section` is optional (`Minor points`). Two
  identical comments are fine, as long as the letter really contains the text twice.
- **Unclear cases are the author's call.** If you can't tell whether a paragraph is one point
  or two, ask the author. Don't guess.

Then check the split:

```bash
python3 rebuttal.py check decision.txt comments.json
```

It ignores only line endings and trailing spaces. Lines are split on line endings alone, so a
form feed or tab inside a comment, including a trailing tab, stays in the text. Each entry must match the letter verbatim from
its `line`, and together the entries must cover every non-empty line exactly once. The check
fails and lists the problems if:

- an entry's text is not at its stated line;
- two entries claim the same line;
- a line is left over;
- comments are out of letter order;
- an id is duplicated;
- a reason is not on the list.

Fix `comments.json` until it prints `covered`.

## Step 2 — record the author's decisions

```bash
python3 rebuttal.py notes comments.json decision.txt notes.json
```

This writes a skeleton with one entry per comment and never overwrites an existing file.
Each entry carries:

- `excerpt`: the start of the comment, as a reminder.
- `letter_sha256`: a fingerprint of `decision.txt`. If the letter is edited after the notes
  are written, `build` stops and asks for the notes to be regenerated, with the answers carried
  over.
- `identity`: the comment's first line in the letter plus a hash of its reviewer, section and
  text, for example `L7:4a1361887121`. Leave it alone. `build` recomputes every identity and
  refuses an answer whose comment has changed or moved. Because the line number is part of the
  identity, an answer can't slide onto an identically worded comment elsewhere in the letter.

Ask the author about each comment and fill in:

| action | when | also needs |
|---|---|---|
| `changed` | the manuscript changed | `where`: figure panel, page and lines |
| `clarified` | the text now explains something it already did | `where` |
| `disagree` | the author keeps the original | `reason` |
| `cannot` | the request is not feasible | `reason` |
| `see` | the point was already answered for another reviewer | `see`: that comment's **identity** (a chain is fine if it ends at a real answer, but a loop is refused) |
| `noted` | an acknowledgement, such as a reply to a summary | nothing else |

Also fill in:

- `response`: the author's answer, in their words.
- `editor`, `title`, `signed`: the addressee, the manuscript title and the signature.
- `major_changes`: an optional summary list for the top of the letter.
- `changes_highlighted`: set it to `true` only if the revised manuscript really marks its
  changes. Only then does the letter say so.

Actions are read case-insensitively. A `reason` is printed whatever the action. Fields that
contain only spaces count as empty.

Only `changed` and `clarified` report an edit. A `where` on any other action is refused, so a
stale location can't turn into an edit claim. A response under another action that says the
manuscript changed ("added", "revised", "now states"…) is also refused: the author should
change the action to `changed` and give the location.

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
python3 rebuttal.py build decision.txt comments.json notes.json
```

`build` runs in four stages:

1. **Coverage.** It repeats the coverage check.
2. **Answers.** It checks every answer against the table above. It recomputes each identity,
   and follows each `see` to the comment that holds the real answer, checking that comment's
   identity too. Comments with no action are not an error: they come out blank.
3. **Read-back.** It reads both outputs back. Every comment's block must appear in the letter,
   in order and exactly as built: its label, its quoted lines and its answer. The table's header
   and every cell must match the inputs.
4. **New directory.** It creates a directory that must not exist yet: by default
   `rebuttal-<UTC time>/`, or a new path given as a fifth argument. The directory is made with
   `os.mkdir`, which fails if anything is already there. If writing fails, it removes only the
   files it wrote and the directory it just made. Nothing that existed before is replaced or
   deleted, so each revision round gets its own directory.

The outputs are **plain text**. Journal portals and word processors each want their own
formatting, so the author pastes and formats the letter themselves:

- `letter.txt`: the opening and the major changes, then one block per comment. Each block is a
  label such as `R1.4 (Reviewer 1 · Minor points)`, the comment verbatim with `> ` at the start
  of every line, and then the answer.
- `table.csv`: one row per comment, with the full comment and full answer.
- `summary.txt`: counts and blank comments, every set-aside line with its reason for the author
  to confirm, and the only wording the helper added (the opening, the cross-reference sentences
  and the "Changed:" wording).

## What to hand back

1. `letter.txt` from the new directory, for the author to paste, format and submit.
2. `table.csv`.
3. A separate summary for the author, starting from `summary.txt`. It covers:
   - each blank comment and why it is blank;
   - every set-aside line, which the author confirms is not a request;
   - any line breaks added to `decision.txt`;
   - any split decision the author should confirm.

## Limits

- **The split is only as good as the agent's reading.** The coverage check proves nothing was
  lost, altered or duplicated. It cannot prove that a paragraph was attributed to the right
  reviewer, that two points were not merged into one, or that a line marked `heading` really
  is one. That is why the summary lists every set-aside line for the author.
- **The other checks are mechanical too.** A wrong page number passes. The edit-claim check in
  disagreements is a word list.
- **Formatting is the author's job.** The letter is plain text. Styling it, for example
  italic reviewer comments in a word processor, is done when pasting.
- **Related skills.** `journal-selection` and `reviewer-scouting` come before submission, and
  `paperpush` fills the submission portal. This skill comes after review.

## Try it

**Data.**

- **A synthetic letter, written inline.** It has two reviewers and an editor, an indented
  sub-point, characters that formatting tools often alter (`2^10^`, `$x$`, `<BLANK>`, `*bold*`),
  a `Reviewer II:` heading, and a standalone request just before the editor's part.
- **A real decision letter.** eLife article 61909 (Kane et al. 2020), decision letter DOI
  10.7554/eLife.61909.sa1, read from eLife's published article XML. It is CC-BY 4.0, needs no
  account, and was reachable on 2026-12-13.

The fixture `comments.json`, the eLife `SPLIT` table and the Python that fills in the notes
stand in for the agent and the author. In real use, those come from reading the letter and
asking the author.

**Run.** The block is self-contained. It works in a new temporary directory and writes its own
copy of the helper, identical to the one in Setup. If you change one copy, change both.

```bash
set -e
d=$(mktemp -d) || exit 1
cd "$d" || exit 1
cat > rebuttal.py <<'EOF'
"""Check that comments.json covers a decision letter exactly, then build a plain-text
point-by-point response from the author's own decisions. Standard library only."""
import csv, hashlib, io, json, os, re, sys, time

ACTIONS = ('changed', 'clarified', 'disagree', 'cannot', 'see', 'noted')
REASONS = ('salutation', 'sign-off', 'heading', 'editor boilerplate', 'other')
EDIT_CLAIM = re.compile(r'\b(added|revised|rewrote|rewritten|expanded|amended|updated|changed|removed|'
                        r'deleted|moved|now (?:state|say|discuss|include|show|report)s?)\b', re.I)
HEADER = ['id', 'reviewer', 'section', 'comment', 'action', 'response', 'where changed']


def fail(msg):
    raise SystemExit(f'rebuttal.py: {msg}')


def read_text(path):
    raw = open(path, 'rb').read()
    if raw.startswith((b'\xff\xfe', b'\xfe\xff')):
        return raw.decode('utf-16')
    try:
        if b'\x00' in raw:
            raise UnicodeDecodeError('utf-8', raw, raw.index(b'\x00'), raw.index(b'\x00') + 1, 'NUL byte')
        return raw.decode('utf-8-sig')
    except UnicodeDecodeError as e:
        hint = ('Re-export the letter as UTF-8 text.' if b'\x00' in raw else
                'Re-export the letter as UTF-8 text, or if it came from Windows (cp1252), convert it to a new '
                f'file and use that: (set -o noclobber; iconv -f CP1252 -t UTF-8 {path} > {path}.utf8.txt)')
        fail(f'{path} is not UTF-8 (bad byte at offset {e.start}). {hint}')


def split_lines(text):
    return text.replace('\r\n', '\n').replace('\r', '\n').split('\n')


def lines_of(text):
    """Split on line endings only (\\n, \\r\\n, \\r), so form feeds, tabs and other characters stay
    in the text; only trailing spaces are dropped; a line is blank only if empty."""
    out = [l.rstrip(' ') for l in split_lines(text)]
    while out and not out[0]:
        out.pop(0)
    while out and not out[-1]:
        out.pop()
    return out


def blank(v):
    return not isinstance(v, str) or not v.strip()


def digest(c):
    key = json.dumps([c['reviewer'], c.get('section') or '', '\n'.join(lines_of(c['text']))], ensure_ascii=False)
    return hashlib.sha256(key.encode('utf-8')).hexdigest()[:12]


def coverage(letter, data):
    """Each comment and unassigned entry names its first line in the letter ("line", counting from 1).
    Its text must match the letter verbatim from there; comments must be in letter order; together
    the entries cover every non-empty line exactly once. Returns id -> identity ("L<line>:<hash>")."""
    comments, unassigned, problems = data.get('comments'), data.get('unassigned', []), []
    if not isinstance(comments, list) or not comments:
        fail('comments.json has no "comments" list')
    for i, c in enumerate(comments):
        problems += [f'comment #{i + 1}: "{k}" is blank' for k in ('id', 'reviewer', 'text') if blank(c.get(k))]
    for i, u in enumerate(unassigned):
        if blank(u.get('text')):
            problems.append(f'unassigned #{i + 1}: "text" is blank')
        if u.get('reason') not in REASONS:
            problems.append(f'unassigned #{i + 1}: reason must be one of {list(REASONS)}')
        elif u['reason'] == 'other' and blank(u.get('explanation')):
            problems.append(f'unassigned #{i + 1}: reason "other" needs an "explanation"')
    for i, x in enumerate(comments + unassigned):
        if not isinstance(x.get('line'), int) or isinstance(x.get('line'), bool) or x['line'] < 1:
            problems.append(f'entry #{i + 1}: "line" must be its first line number in the letter')
    ids = [c.get('id') for c in comments]
    problems += [f'duplicate id: {i}' for i in sorted({i for i in ids if ids.count(i) > 1})]
    if problems:
        fail('comments.json:\n  ' + '\n  '.join(problems))
    L = [l.rstrip(' ') for l in split_lines(letter)]
    used = [False] * len(L)
    for name, x in [(f"comment {c['id']}", c) for c in comments] + \
                   [(f'unassigned #{i + 1}', u) for i, u in enumerate(unassigned)]:
        seg, s = lines_of(x['text']), x['line'] - 1
        if L[s:s + len(seg)] != seg:
            problems.append(f'{name}: its text is not in the letter verbatim at line {x["line"]}')
        elif any(used[s:s + len(seg)]):
            problems.append(f'{name}: lines {x["line"]}-{x["line"] + len(seg) - 1} are already used by another entry')
        else:
            used[s:s + len(seg)] = [True] * len(seg)
    if [c['line'] for c in comments] != sorted(c['line'] for c in comments):
        problems.append('comments are not listed in letter order')
    problems += [f'line {k + 1} is in no comment or unassigned entry: {l[:80]!r}'
                 for k, l in enumerate(L) if l and not used[k]]
    if problems:
        fail('coverage check failed:\n  ' + '\n  '.join(problems))
    return {c['id']: f"L{c['line']}:{digest(c)}" for c in comments}


def check_notes(comments, notes, idents):
    """idents maps id -> identity (start line in the letter + hash). Returns (responses, problems)."""
    by_id = {c['id']: c for c in comments}
    by_ident = {v: k for k, v in idents.items()}
    resp, problems = {}, [f'notes.{k} is blank' for k in ('editor', 'title') if blank(notes.get(k))]
    for cid, r in notes.get('responses', {}).items():
        resp[cid] = r = dict(r, action=(r.get('action') or '').strip().lower())
        a = r['action']
        if cid not in by_id:
            problems.append(f'{cid}: no such comment')
        elif r.get('identity') != idents[cid]:
            problems.append(f'{cid}: this answer was written for a different comment, or the comment changed '
                            f'(identity {r.get("identity")!r}, now {idents[cid]!r})')
        elif not a:
            if not all(blank(r.get(k)) for k in ('response', 'where', 'reason', 'see')):
                problems.append(f'{cid}: has text but no action')
        elif a not in ACTIONS:
            problems.append(f'{cid}: action {a!r} is not one of {list(ACTIONS)}')
        else:
            edit = a in ('changed', 'clarified')
            if edit and blank(r.get('where')):
                problems.append(f'{cid}: says {a} but gives no location (where)')
            if not edit and not blank(r.get('where')):
                problems.append(f'{cid}: gives a location, but only changed or clarified answers report an edit')
            if not edit and EDIT_CLAIM.search(f"{r.get('response') or ''} {r.get('reason') or ''}"):
                problems.append(f'{cid}: reports an edit, so its action must be changed or clarified, with a location')
            if a in ('disagree', 'cannot') and blank(r.get('reason')):
                problems.append(f'{cid}: says {a} but gives no reason')
            if a != 'see' and blank(r.get('response')):
                problems.append(f'{cid}: has an action but no response text')
    for cid, r in resp.items():
        seen, cur = [cid], r
        while cur.get('action') == 'see' and cid in by_id:
            t = by_ident.get((cur.get('see') or '').strip())
            nxt = resp.get(t)
            if t in seen:
                problems.append(f'{cid}: "see" references go round in a circle')
            elif not t or not nxt or nxt.get('identity') != idents[t] or not nxt['action']:
                problems.append(f'{cid}: "see" must be the identity of a current comment that has its own answer')
            else:
                seen.append(t)
                cur = nxt
                continue
            break
        else:
            if len(seen) > 1:
                r['_target'] = by_id[seen[-1]]
    return resp, problems


def answer(r, with_where=True):
    parts = []
    if r['action'] == 'see':
        t = r['_target']
        parts.append(f"Please see our response to {t['reviewer']}, comment {t['id']}.")
    parts += [r[k].strip() for k in ('response', 'reason') if not blank(r.get(k))]
    if with_where and r['action'] in ('changed', 'clarified'):
        parts.append(f"Changed: {r['where'].strip().rstrip('.')}.")
    return ' '.join(parts)


def label(c):
    return f"{c['id']} ({c['reviewer']}" + (f" · {c['section']}" if not blank(c.get('section')) else '') + ')'


def block(c, resp):
    out = [label(c)] + [('> ' + l) if l else '>' for l in lines_of(c['text'])] + ['']
    r = resp.get(c['id'])
    return out + ([answer(r), ''] if r and r['action'] else [])


def render(comments, unassigned, notes, resp):
    opening = (f"Thank you for the reviews of our manuscript, {notes['title'].strip()}. "
               'Our point-by-point responses follow, with each comment quoted in full.')
    if notes.get('changes_highlighted') is True:
        opening += ' New or changed text in the revised manuscript is highlighted.'
    out = [f"Dear {notes['editor'].strip()},", '', opening, '']
    majors = [m.strip() for m in notes.get('major_changes', []) if not blank(m)]
    if majors:
        out += ['Major changes:'] + ['- ' + m for m in majors] + ['']
    for c in comments:
        out += block(c, resp)
    if not blank(notes.get('signed')):
        out += ['Sincerely,', notes['signed'].strip()]
    letter = '\n'.join(out).rstrip('\n') + '\n'
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator='\n')
    w.writerow(HEADER)
    for row in table_rows(comments, resp):
        w.writerow(row)
    done = [c for c in comments if c['id'] in resp and resp[c['id']]['action']]
    blanks = [c['id'] for c in comments if c not in done]
    counts = {}
    for c in done:
        counts[resp[c['id']]['action']] = counts.get(resp[c['id']]['action'], 0) + 1
    summ = [f'{len(comments)} comments; {len(done)} answered, {len(blanks)} left blank.',
            'Actions: ' + (', '.join(f'{k} {v}' for k, v in sorted(counts.items())) or 'none') + '.']
    if blanks:
        summ.append('Blank, because the author gave no decision: ' + ', '.join(blanks) + '.')
    summ += ['', 'Lines set aside as not needing an answer. Confirm none of them is a request:']
    for u in unassigned:
        why = u['reason'] + (f": {u['explanation'].strip()}" if u['reason'] == 'other' else '')
        summ += [f'[{why}]'] + ['    ' + l for l in lines_of(u['text'])]
    summ += ['', 'Every response is the author’s own text. The helper wrote only the opening, the '
                 'cross-reference sentences and the “Changed:” wording'
             + (', including the highlighting sentence (changes_highlighted is true).'
                if notes.get('changes_highlighted') is True else '.')]
    return letter, buf.getvalue(), '\n'.join(summ) + '\n'


def table_rows(comments, resp):
    for c in comments:
        r = resp.get(c['id'])
        ans = [r['action'], answer(r, False), (r.get('where') or '').strip()] if r and r['action'] else ['', '', '']
        yield [c['id'], c['reviewer'], c.get('section') or '', '\n'.join(lines_of(c['text']))] + ans


def verify(comments, resp, letter, table):
    """Read both outputs back: every comment block, in order, and every table cell."""
    lines, pos = letter.split('\n'), 0
    for c in comments:
        want = block(c, resp)
        try:
            pos = lines.index(want[0], pos)
        except ValueError:
            fail(f"internal check failed: {c['id']} is missing from the letter")
        if lines[pos:pos + len(want)] != want:
            fail(f"internal check failed: {c['id']} is not quoted exactly in the letter")
        pos += len(want)
    rows = list(csv.reader(io.StringIO(table)))
    if rows[0] != HEADER or rows[1:] != list(table_rows(comments, resp)):
        fail('internal check failed: the table does not match the inputs')


def publish(outdir, files):
    """Make a new directory (os.mkdir fails if anything is there) and write into it; on failure,
    remove only what this call created."""
    os.mkdir(outdir)
    written = []
    try:
        for name, text in files:
            path = os.path.join(outdir, name)
            with open(path, 'x', encoding='utf-8', newline='') as f:
                written.append(path)
                f.write(text)
    except BaseException:
        for p in written:
            os.unlink(p)
        os.rmdir(outdir)
        raise
    return os.path.abspath(outdir)


USAGE = """usage: rebuttal.py check DECISION.txt comments.json
       rebuttal.py notes comments.json DECISION.txt notes.json
       rebuttal.py build DECISION.txt comments.json notes.json [NEW_OUTDIR]
       rebuttal.py help"""

if __name__ == '__main__':
    a = sys.argv[1:]
    if a == ['help']:
        print(USAGE)
    elif len(a) == 3 and a[0] == 'check':
        data, letter = json.loads(read_text(a[2])), read_text(a[1])
        coverage(letter, data)
        n = sum(1 for l in lines_of(letter) if l)
        print(f'covered: {n} lines in {len(data["comments"])} comments and {len(data.get("unassigned", []))} '
              'unassigned entries')
    elif len(a) == 4 and a[0] == 'notes':
        data = json.loads(read_text(a[1]))
        idents = coverage(read_text(a[2]), data)
        skel = {'letter_sha256': hashlib.sha256(read_text(a[2]).encode('utf-8')).hexdigest(), 'editor': '', 'title': '', 'signed': '', 'changes_highlighted': False, 'major_changes': [],
                'responses': {c['id']: {'excerpt': ' '.join(c['text'].split())[:80], 'identity': idents[c['id']],
                                        'action': '', 'response': '', 'where': '', 'reason': '', 'see': ''}
                              for c in data['comments']}}
        try:
            with open(a[3], 'x', encoding='utf-8') as f:
                json.dump(skel, f, indent=2, ensure_ascii=False)
        except FileExistsError:
            fail(f'{a[3]} already exists; not overwriting the author\u2019s notes')
    elif len(a) in (4, 5) and a[0] == 'build':
        data = json.loads(read_text(a[2]))
        idents = coverage(read_text(a[1]), data)
        notes = json.loads(read_text(a[3]))
        if notes.get('letter_sha256') != hashlib.sha256(read_text(a[1]).encode('utf-8')).hexdigest():
            fail('the decision letter changed since notes were written; regenerate notes and carry the answers over')
        resp, problems = check_notes(data['comments'], notes, idents)
        if problems:
            fail('fix these in the notes before building:\n  ' + '\n  '.join(problems))
        letter, table, summary = render(data['comments'], data.get('unassigned', []), notes, resp)
        verify(data['comments'], resp, letter, table)
        out = a[4] if len(a) == 5 else time.strftime('rebuttal-%Y%m%dT%H%M%SZ', time.gmtime())
        try:
            where = publish(out, [('letter.txt', letter), ('table.csv', table), ('summary.txt', summary)])
        except FileExistsError:
            fail(f'{out} already exists; build writes only to a new directory')
        print(summary, end='')
        print(f'written to {where}')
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
    {
      "id": "R1.1",
      "line": 5,
      "reviewer": "Reviewer 1",
      "section": "",
      "text": "The authors report that SIRT3 loss raises hepatic acetylation in fasting mice."
    },
    {
      "id": "R1.2",
      "line": 7,
      "reviewer": "Reviewer 1",
      "section": "",
      "text": "1. The increase in Figure 2 rests on one antibody; confirm it by mass spectrometry.\n    (a) Which antibody lot was used?"
    },
    {
      "id": "R1.3",
      "line": 10,
      "reviewer": "Reviewer 1",
      "section": "",
      "text": "2. Report the fold change as 2^10^ or as $x$ = 1024, not both."
    },
    {
      "id": "R1.4",
      "line": 14,
      "reviewer": "Reviewer 1",
      "section": "Minor points",
      "text": "The y-axis in Figure 4 reads <BLANK> ~ no unit, and *bold* or _under_ [sic] # 3."
    },
    {
      "id": "R2.1",
      "line": 18,
      "reviewer": "Reviewer 2",
      "section": "",
      "text": "Like Reviewer 1, I doubt the single-antibody blots."
    },
    {
      "id": "R2.2",
      "line": 20,
      "reviewer": "Reviewer 2",
      "section": "",
      "text": "Please repeat the key experiment in a second strain."
    },
    {
      "id": "R2.3",
      "line": 22,
      "reviewer": "Reviewer 2",
      "section": "",
      "text": "Please provide the raw data:"
    },
    {
      "id": "E.1",
      "line": 25,
      "reviewer": "Editor",
      "section": "",
      "text": "Add a data availability statement."
    }
  ],
  "unassigned": [
    {
      "line": 1,
      "text": "Dear Dr. Rivera,",
      "reason": "salutation"
    },
    {
      "line": 3,
      "text": "Reviewer #1 (Remarks to the Author):",
      "reason": "heading"
    },
    {
      "line": 12,
      "text": "Minor points:",
      "reason": "heading"
    },
    {
      "line": 16,
      "text": "Reviewer II:",
      "reason": "heading"
    },
    {
      "line": 24,
      "text": "Editor's comments:",
      "reason": "heading"
    }
  ]
}
EOF
python3 rebuttal.py check decision.txt comments.json
python3 rebuttal.py notes comments.json decision.txt notes.json
python3 - <<'PY'
# Stand-in for the author: fill the skeleton, keeping each identity.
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
R['R2.1'].update(action='see', see=R['R1.2']['identity'])
R['R2.2'].update(action='Disagree ', response='We respectfully disagree that a second strain is needed for the central claim.',
                 reason='The SIRT3 knockout exists only on C57BL/6J, and backcrossing would take more than a year.')
R['R2.3'].update(action='changed', where='Data availability, p. 22', response='Raw data are deposited at Zenodo.')
R['E.1'].update(action='changed', where='p. 22', response='We added a data availability statement.')
json.dump(n, open('notes.json', 'w'), indent=2)
PY
python3 rebuttal.py build decision.txt comments.json notes.json out
cat > expected-letter.txt <<'EOF'
Dear Dr. Okafor,

Thank you for the reviews of our manuscript, SIRT3 loss raises hepatic acetylation during fasting. Our point-by-point responses follow, with each comment quoted in full.

Major changes:
- Added mass-spectrometry confirmation of the acetylation increase (new Fig. 2d).

R1.1 (Reviewer 1)
> The authors report that SIRT3 loss raises hepatic acetylation in fasting mice.

We thank the reviewer for this summary.

R1.2 (Reviewer 1)
> 1. The increase in Figure 2 rests on one antibody; confirm it by mass spectrometry.
>     (a) Which antibody lot was used?

We quantified acetyl-lysine peptides by LC-MS/MS in the same livers; the increase matches the blots. Changed: new Fig. 2d; Supplementary Fig. 3.

R1.3 (Reviewer 1)
> 2. Report the fold change as 2^10^ or as $x$ = 1024, not both.

We now report the fold change once, as 1024. Changed: Results, p. 6, line 120.

R1.4 (Reviewer 1 · Minor points)
> The y-axis in Figure 4 reads <BLANK> ~ no unit, and *bold* or _under_ [sic] # 3.

The axis now shows its unit, mM. Changed: Fig. 4b.

R2.1 (Reviewer 2)
> Like Reviewer 1, I doubt the single-antibody blots.

Please see our response to Reviewer 1, comment R1.2.

R2.2 (Reviewer 2)
> Please repeat the key experiment in a second strain.

We respectfully disagree that a second strain is needed for the central claim. The SIRT3 knockout exists only on C57BL/6J, and backcrossing would take more than a year.

R2.3 (Reviewer 2)
> Please provide the raw data:

Raw data are deposited at Zenodo. Changed: Data availability, p. 22.

E.1 (Editor)
> Add a data availability statement.

We added a data availability statement. Changed: p. 22.

Sincerely,
Ana Rivera, on behalf of all authors
EOF
cmp out/letter.txt expected-letter.txt && echo "letter.txt matches the expected letter byte for byte"
python3 - <<'PY'
import copy, csv, hashlib, json, os, subprocess, urllib.request
import xml.etree.ElementTree as ET
def run(*a):
    return subprocess.run(['python3', 'rebuttal.py', *a], capture_output=True, text=True)
def dump(obj, name):
    json.dump(obj, open(name, 'w'), ensure_ascii=False); return name
data, notes = json.load(open('comments.json')), json.load(open('notes.json'))

# 1. Coverage is exact and in letter order.
for label, mutate in [
        ('drop', lambda d: d['comments'].pop(6)),
        ('duplicate', lambda d: d['comments'].append(dict(d['comments'][-1], id='E.2'))),
        ('wrong line', lambda d: d['comments'][0].update(line=6)),
        ('one space', lambda d: d['comments'][2].update(text=d['comments'][2]['text'].replace('as $x$', 'as  $x$'))),
        ('lines reordered', lambda d: d['comments'][1].update(text='\n'.join(reversed(d['comments'][1]['text'].split('\n'))))),
        ('comments reordered', lambda d: d['comments'].insert(0, d['comments'].pop(1))),
        ('bad reason', lambda d: d['unassigned'][0].update(reason='not a request')),
        ('other, unexplained', lambda d: d['unassigned'].append({'text': d['comments'].pop(5)['text'], 'reason': 'other'}))]:
    d = copy.deepcopy(data); mutate(d)
    if not (run('check', 'decision.txt', dump(d, 'mut.json')).returncode != 0): raise AssertionError(label)
open('abc.txt', 'w').write('Reviewer 1\nA\nB\nC\nD\nA\nB\nC\n')
abc = {'comments': [{'id': f'R1.{i}', 'line': n, 'reviewer': 'Reviewer 1', 'text': t} for i, (n, t) in
                    enumerate([(2, 'A\nB'), (4, 'C\nD'), (6, 'A\nB\nC')], 1)],
       'unassigned': [{'line': 1, 'text': 'Reviewer 1', 'reason': 'heading'}]}
if not (run('check', 'abc.txt', dump(abc, 'abc.json')).returncode == 0): raise AssertionError       # repeated text, matched in order

# Identity is the start line plus the hash, so an answer cannot slide onto an identically worded comment.
open('typo.txt', 'w').write('Reviewer 1\nTypo.\n\nTypo.\n')
ty = {'comments': [{'id': 'R1.1', 'line': 2, 'reviewer': 'Reviewer 1', 'text': 'Typo.'},
                   {'id': 'R1.2', 'line': 4, 'reviewer': 'Reviewer 1', 'text': 'Typo.'}],
      'unassigned': [{'line': 1, 'text': 'Reviewer 1', 'reason': 'heading'}]}
if not (run('notes', dump(ty, 'ty.json'), 'typo.txt', 'ty-notes.json').returncode == 0): raise AssertionError
tn = json.load(open('ty-notes.json'))
if not ([v['identity'][:3] for v in tn['responses'].values()] == ['L2:', 'L4:']): raise AssertionError
tn.update(editor='Dr. Okafor', title='T')
tn['responses']['R1.1'].update(action='noted', response='Thanks.')
ty2 = {'comments': [{'id': 'R1.1', 'line': 4, 'reviewer': 'Reviewer 1', 'text': 'Typo.'}],   # now the second one
       'unassigned': [{'line': 1, 'text': 'Reviewer 1', 'reason': 'heading'},
                      {'line': 2, 'text': 'Typo.', 'reason': 'other', 'explanation': 'duplicate of line 4'}]}
tn['responses'].pop('R1.2')
r = run('build', 'typo.txt', dump(ty2, 'ty2.json'), dump(tn, 'tn.json'), 'never')
if not (r.returncode != 0 and 'different comment' in r.stderr): raise AssertionError(r.stderr)

# A form feed and trailing tabs inside a comment are kept; a UTF-16 letter with a BOM is read.
FF = 'See page 3\x0cand page 4.\tn\t12\t'
open('ff.txt', 'w', encoding='utf-16').write('Reviewer 1\n' + FF + '\n')
ff = {'comments': [{'id': 'R1.1', 'line': 2, 'reviewer': 'Reviewer 1', 'text': FF}],
      'unassigned': [{'line': 1, 'text': 'Reviewer 1', 'reason': 'heading'}]}
if not (run('notes', dump(ff, 'ff.json'), 'ff.txt', 'ff-notes.json').returncode == 0): raise AssertionError
fn = json.load(open('ff-notes.json')); fn.update(editor='Dr. Okafor', title='T')
fn['responses']['R1.1'].update(action='noted', response='Thanks.')
if not (run('build', 'ff.txt', 'ff.json', dump(fn, 'fn.json'), 'ffout').returncode == 0): raise AssertionError
if not ('> ' + FF + '\n' in open('ffout/letter.txt', newline='').read()): raise AssertionError
if not (list(csv.reader(open('ffout/table.csv', newline='')))[1][3] == FF): raise AssertionError

# Editing the decision letter after the notes were written stops the build.
open('dec-edited.txt', 'w').write(open('decision.txt').read() + '\nP.S. One more thing.\n')
d = copy.deepcopy(data)
d['unassigned'].append({'line': 27, 'text': 'P.S. One more thing.', 'reason': 'other', 'explanation': 'test'})
r = run('build', 'dec-edited.txt', dump(d, 'm.json'), 'notes.json', 'never')
if not (r.returncode != 0 and 'decision letter changed' in r.stderr and not os.path.exists('never')):
    raise AssertionError(r.stderr)

# 2. The table, cell by cell (two rows written out by hand, the rest by id, reviewer and section).
rows = list(csv.reader(open('out/table.csv')))
if not (rows[0] == ['id', 'reviewer', 'section', 'comment', 'action', 'response', 'where changed']):
    raise AssertionError
if not (rows[2] == ['R1.2', 'Reviewer 1', '', '1. The increase in Figure 2 rests on one antibody; confirm it by mass '
                   'spectrometry.\n    (a) Which antibody lot was used?', 'changed', 'We quantified acetyl-lysine '
                   'peptides by LC-MS/MS in the same livers; the increase matches the blots.',
                   'new Fig. 2d; Supplementary Fig. 3']):
    raise AssertionError
if not (rows[5] == ['R2.1', 'Reviewer 2', '', 'Like Reviewer 1, I doubt the single-antibody blots.', 'see',
                   'Please see our response to Reviewer 1, comment R1.2.', '']):
    raise AssertionError
if not ([r[:3] for r in rows[1:]] == [['R1.1', 'Reviewer 1', ''], ['R1.2', 'Reviewer 1', ''], ['R1.3', 'Reviewer 1', ''],
    ['R1.4', 'Reviewer 1', 'Minor points'], ['R2.1', 'Reviewer 2', ''], ['R2.2', 'Reviewer 2', ''],
    ['R2.3', 'Reviewer 2', ''], ['E.1', 'Editor', '']]):
    raise AssertionError
summary = open('out/summary.txt').read()
if not ('[heading]\n    Reviewer II:' in summary and '[salutation]\n    Dear Dr. Rivera,' in summary):
    raise AssertionError

# 3. An existing output directory is refused and left alone.
before = {f: open(f'out/{f}').read() for f in os.listdir('out')}
r = run('build', 'decision.txt', 'comments.json', 'notes.json', 'out')
if not (r.returncode != 0 and 'already exists' in r.stderr): raise AssertionError(r.stderr)
if not ({f: open(f'out/{f}').read() for f in os.listdir('out')} == before): raise AssertionError

# 4. Binding and answers: each of these is refused, and no output directory appears.
for label, mutate, msg in [
        ('section', lambda d, n: d['comments'][3].update(section='Major points'), 'different comment'),
        ('fields', lambda d, n: d['comments'][3].update(reviewer='Reviewer 1\u0000', section='\u0000Minor points'), 'different comment'),
        ('dup id', lambda d, n: d['comments'][5].update(id='R2.1'), 'duplicate id'),
        ('see loop', lambda d, n: n['responses']['R1.2'].update(action=' see', see=n['responses']['R2.1']['identity']), 'circle'),
        ('see by bare id', lambda d, n: n['responses']['R2.1'].update(see='R1.2'), 'identity of a current comment'),
        ('edit claim', lambda d, n: n['responses']['R1.1'].update(response='We added the requested control.'), 'reports an edit'),
        ('stale where', lambda d, n: n['responses']['R1.1'].update(where='p. 2'), 'only changed or clarified'),
        ('reason', lambda d, n: n['responses']['R2.2'].update(reason='  '), 'R2.2: says disagree but gives no reason')]:
    d, n = copy.deepcopy(data), copy.deepcopy(notes); mutate(d, n)
    r = run('build', 'decision.txt', dump(d, 'm.json'), dump(n, 'n.json'), 'never')
    if not (r.returncode != 0 and msg in r.stderr and not os.path.exists('never')):
        raise AssertionError((label, r.stderr))

# 5. A comment with no decision is left blank and named.
n = copy.deepcopy(notes); n['responses']['R2.2'].update(action='', response='', reason='')
if not (run('build', 'decision.txt', 'comments.json', dump(n, 'n.json'), 'part').returncode == 0):
    raise AssertionError
if not ({r[0]: r for r in csv.reader(open('part/table.csv'))}['R2.2'][4:] == ['', '', '']):
    raise AssertionError
if not ('Blank, because the author gave no decision: R2.2.' in open('part/summary.txt').read()):
    raise AssertionError

# 6. A real CC-BY decision letter: eLife 61909, every block, fingerprinted on its exact text.
xml = urllib.request.urlopen('https://raw.githubusercontent.com/elifesciences/elife-article-xml/'
                             'master/articles/elife-61909-v3.xml', timeout=60).read()
root = ET.fromstring(xml)
if not (root.find('.//license').get('{http://www.w3.org/1999/xlink}href').endswith('/by/4.0/')):
    raise AssertionError
body = next(s for s in root.iter('sub-article') if s.get('article-type') == 'decision-letter').find('body')
blocks = [''.join(b.itertext()) for b in body]
# Stand-in for the agent's reading: each block's role, pinned to its exact text.
SPLIT = [('editor boilerplate', '4be68e91a3b9'), ('heading', 'e7e0210741f7'),
         ('other: eLife acceptance summary, written after acceptance', 'ee6c259e7a1e'), ('heading', 'dcf0b43f13e9'),
         ('editor boilerplate', 'cbcb0a2b9929'), ('editor boilerplate', '24a1cadc7e77'),
         ('other: the editor summarises the submission', '095a7d7a58bf'),
         ('other: introduces the essential revisions below', 'b1e49a634ff2'), ('heading', '7854aadbf87b'),
         ('E.1', '196ae019783e'), ('E.2', '15c63be9ead1'), ('E.3', '0fb4dbaab0c4'), ('E.4', '13e2728a4089'),
         ('other: closing remark with no request', '83e09c815636')]
if not ([hashlib.sha256(b.encode()).hexdigest()[:12] for b in blocks] == [h for _, h in SPLIT]):
    raise AssertionError('the published decision letter changed; re-read it and update SPLIT')
open('elife.txt', 'w', encoding='utf-8').write('\n\n'.join(blocks) + '\n')
el = {'comments': [], 'unassigned': []}
for k, ((role, _), b) in enumerate(zip(SPLIT, blocks)):
    line = 1 + 2 * k                       # one block per line, separated by blank lines
    if role.startswith('E.'):
        el['comments'].append({'id': role, 'line': line, 'reviewer': 'Editor', 'section': 'Essential revisions',
                               'text': b})
    else:
        reason, _, why = role.partition(': ')
        el['unassigned'].append(dict({'line': line, 'text': b, 'reason': reason},
                                     **({'explanation': why} if why else {})))
r = run('check', 'elife.txt', dump(el, 'elife.json'))
if not (r.returncode == 0): raise AssertionError(r.stderr)
print('eLife 61909:', r.stdout.strip())
gone = copy.deepcopy(el); gone['comments'].pop(1)
if not (run('check', 'elife.txt', dump(gone, 'g.json')).returncode != 0): raise AssertionError
print('all checks passed')
PY
```

**Expect.** These are invariants, so a failure means the helper is wrong.

- `check` prints `covered: 14 lines in 8 comments and 5 unassigned entries`. It fails for
  each of these:
  - a dropped comment, or a duplicated one;
  - a comment given the wrong line;
  - one changed space;
  - two reordered lines, or two reordered comments;
  - a reason not on the list;
  - an unexplained `other`.
- A split in which the same text appears twice (`A/B | C/D | A/B/C`) passes.
- When the letter says `Typo.` twice and an answer was written for the first, re-splitting so
  that `R1.1` becomes the second `Typo.` is refused: its identity moved from `L2` to `L4`.
- A form feed and trailing tabs inside a comment survive into `letter.txt` and the CSV. That
  letter is saved as UTF-16 with a byte-order mark, and is read correctly.
- Editing `decision.txt` after the notes were written stops the build with `the decision letter
  changed`.
- `letter.txt` matches the expected letter, written out in full in the block, byte for byte.
  The CSV header, two rows written out cell by cell, and every row's id, reviewer and section
  match.
- The summary lists the set-aside lines with their reasons.
- A second build into the existing `out/` is refused, and `out/` is unchanged.
- These are refused without creating an output directory:
  - a changed section;
  - reviewer and section fields that shift text between them;
  - a duplicate id;
  - a `see` loop, or a `see` given as a bare id instead of an identity;
  - a `noted` answer that claims an edit;
  - a `where` on a `noted` answer;
  - a whitespace-only reason.
- A comment with no decision is blank in the CSV and named in the summary.
- For eLife 61909, every block of the published decision letter is pinned to its role by a
  fingerprint of its exact text. The check passes, and removing a request makes it fail.

Observed on 2026-12-13, which can drift if eLife revises the article:

- The fingerprints match the published text. If eLife edits the letter, the run stops with
  `the published decision letter changed`.
- `eLife 61909: covered: 14 lines in 4 comments and 10 unassigned entries`. The run ends with
  `all checks passed`.

## Sources

- Noble WS. Ten simple rules for writing a response to reviewers. *PLoS Comput Biol* 13,
  e1005730 (2017). https://doi.org/10.1371/journal.pcbi.1005730 (CC-BY 4.0)
- How to write a rebuttal letter. *Nature Methods* 23, 1919 (2026), editorial.
  https://doi.org/10.1038/s41592-026-03261-0
- eLife publishes decision letters and author responses with its articles. The real fixture is
  https://doi.org/10.7554/eLife.61909.sa1 (CC-BY 4.0).
