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
text in `decision.txt`. The helper names the problem and gives the conversion command if the
file is UTF-16 (a common Word export) or Windows cp1252.

```bash
cat > rebuttal.py <<'EOF'
"""Check that comments.json covers a decision letter exactly, then build a point-by-point
response from the author's own decisions. Standard library only."""
import csv, hashlib, io, json, os, re, shutil, sys, tempfile, time
from collections import Counter

ACTIONS = ('changed', 'clarified', 'disagree', 'cannot', 'see', 'noted')
REASONS = ('salutation', 'sign-off', 'heading', 'editor boilerplate', 'other')
EDIT_CLAIM = re.compile(r'\b(added|revised|rewrote|rewritten|expanded|amended|updated|changed|removed|'
                        r'deleted|moved|now (?:state|say|discuss|include|show|report)s?)\b', re.I)
NBSP = ' '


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


def lines_of(text):
    """Line endings and trailing whitespace normalised; everything else kept, NBSP included."""
    out = [l.rstrip(' \t') for l in text.splitlines()]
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
    """Each comment and unassigned entry must match one contiguous run of the letter's lines,
    verbatim and in order; together they must cover every non-blank line exactly once."""
    comments, unassigned, problems = data.get('comments'), data.get('unassigned', []), []
    if not isinstance(comments, list) or not comments:
        fail('comments.json has no "comments" list')
    for i, c in enumerate(comments):
        for k in ('id', 'reviewer', 'text'):
            if blank(c.get(k)):
                problems.append(f'comment #{i + 1}: "{k}" is blank')
    for i, u in enumerate(unassigned):
        if blank(u.get('text')):
            problems.append(f'unassigned #{i + 1}: "text" is blank')
        if u.get('reason') not in REASONS:
            problems.append(f'unassigned #{i + 1}: reason must be one of {list(REASONS)}')
        elif u['reason'] == 'other' and blank(u.get('explanation')):
            problems.append(f'unassigned #{i + 1}: reason "other" needs an "explanation"')
    if problems:
        fail('comments.json:\n  ' + '\n  '.join(problems))
    dup = [k for k, n in Counter(c['id'] for c in comments).items() if n > 1]
    if dup:
        fail(f'duplicate ids: {dup}')
    L = lines_of(letter)
    used = [False] * len(L)
    items = [(f"comment {c['id']}", lines_of(c['text'])) for c in comments] + \
            [(f'unassigned #{i + 1}', lines_of(u['text'])) for i, u in enumerate(unassigned)]
    # longest first, so a short line that also occurs inside a longer item cannot take its place
    for name, seg in sorted(items, key=lambda x: -len(x[1])):
        n = len(seg)
        at = next((s for s in range(len(L) - n + 1)
                   if L[s:s + n] == seg and not any(used[s:s + n])), None)
        if at is None:
            problems.append(f'{name} is not in the letter verbatim and in order, or its place is already '
                            f'taken: {seg[0][:80]!r}')
            continue
        for k in range(at, at + n):
            used[k] = True
    for k, l in enumerate(L):
        if l.strip() and not used[k]:
            problems.append(f'line {k + 1} of the letter is in no comment or unassigned entry: {l[:80]!r}')
    if problems:
        fail('coverage check failed:\n  ' + '\n  '.join(problems))
    return sum(1 for l in L if l.strip())


def esc(text):
    """Backslash-escape every ASCII punctuation mark; render leading spaces as no-break spaces
    (a tab as four), the one indentation form Pandoc's markdown, commonmark and gfm all keep."""
    body = text.lstrip(' \t')
    lead = text[:len(text) - len(body)].replace('\t', '    ')
    return NBSP * len(lead) + re.sub(r'([!-/:-@\[-`{-~])', r'\\\1', body)


def shown(line):
    """What a reader should see for one comment line: the line, with leading spaces as NBSP."""
    body = line.lstrip(' \t')
    return NBSP * len(line[:len(line) - len(body)].replace('\t', '    ')) + body


def quote(text):
    ls, out = lines_of(text), []
    for i, l in enumerate(ls):
        more = i + 1 < len(ls) and ls[i + 1].strip()
        out.append('> ' + esc(l) + ('\\' if more else '') if l.strip() else '>')
    return out


def label(c):
    return f"**{esc(c['id'])}**" + (f" · {esc(c['section'])}" if not blank(c.get('section')) else '')


def normalise_notes(comments, notes):
    """Return (responses with normalised actions, problems)."""
    by_id = {c['id']: c for c in comments}
    by_hash = {}
    for c in comments:
        by_hash.setdefault(digest(c), c)
    resp, problems = {}, []
    for k in ('editor', 'title'):
        if blank(notes.get(k)):
            problems.append(f'notes.{k} is blank')
    for cid, r in notes.get('responses', {}).items():
        r = dict(r, action=(r.get('action') or '').strip().lower())
        resp[cid] = r
        if cid not in by_id:
            problems.append(f'{cid}: no such comment')
            continue
        if r.get('hash') != digest(by_id[cid]):
            problems.append(f'{cid}: the comment changed since this answer was written (hash mismatch); '
                            'check what it answers, then copy the new hash from a fresh notes skeleton')
        a = r['action']
        if not a:
            if not all(blank(r.get(k)) for k in ('response', 'where', 'reason', 'see')):
                problems.append(f'{cid}: has text but no action')
            continue
        if a not in ACTIONS:
            problems.append(f'{cid}: action {a!r} is not one of {list(ACTIONS)}')
        elif a in ('changed', 'clarified') and blank(r.get('where')):
            problems.append(f'{cid}: says {a} but gives no location (where)')
        elif a in ('disagree', 'cannot'):
            if blank(r.get('reason')):
                problems.append(f'{cid}: says {a} but gives no reason')
            if EDIT_CLAIM.search(f"{r.get('response') or ''} {r.get('reason') or ''}") and blank(r.get('where')):
                problems.append(f'{cid}: says the manuscript changed but gives no location (where)')
        if a not in ('see', '') and blank(r.get('response')):
            problems.append(f'{cid}: has an action but no response text')
    for cid, r in resp.items():
        if r['action'] == 'see' and cid in by_id:
            seen, cur = {cid}, r
            while cur and cur['action'] == 'see':
                t = by_hash.get(cur.get('see'))
                cur = resp.get(t['id']) if t else None
                if t is None or cur is None or cur.get('hash') != digest(t):
                    problems.append(f'{cid}: "see" must lead to a current comment with its own answer')
                    break
                if t['id'] in seen:
                    problems.append(f'{cid}: "see" references go round in a circle')
                    break
                seen.add(t['id'])
            else:
                if not cur['action']:
                    problems.append(f'{cid}: "see" leads to a comment with no answer')
                else:
                    r['_target'] = next(c for c in comments if c['id'] == t['id'])
    return resp, problems


def answer(r, with_where=True):
    parts = []
    if r['action'] == 'see':
        t = r['_target']
        parts.append(f"Please see our response to {t['reviewer']}, comment {t['id']}.")
    parts += [r[k].strip() for k in ('response', 'reason') if not blank(r.get(k))]
    if with_where and not blank(r.get('where')):
        parts.append(f"Changed: {r['where'].strip().rstrip('.')}.")
    return ' '.join(parts)


def render(comments, unassigned, notes, resp):
    done = lambda c: c['id'] in resp and resp[c['id']]['action'] != ''
    opening = (f"Thank you for the reviews of our manuscript, {notes['title'].strip()}. "
               'Our point-by-point responses follow, with each comment quoted in full.')
    if notes.get('changes_highlighted') is True:
        opening += ' New or changed text in the revised manuscript is highlighted.'
    out = [esc(f"Dear {notes['editor'].strip()},"), '', esc(opening), '']
    majors = [m.strip() for m in notes.get('major_changes', []) if not blank(m)]
    if majors:
        out += ['**Major changes**', ''] + ['- ' + esc(m) for m in majors] + ['']
    who = None
    for c in comments:
        if c['reviewer'] != who:
            who = c['reviewer']
            out += ['## ' + esc(who), '']
        out += [label(c), ''] + quote(c['text']) + ['']
        if done(c):
            out += [esc(answer(resp[c['id']])), '']
    if not blank(notes.get('signed')):
        out += ['Sincerely,', '', esc(notes['signed'].strip())]
    letter = '\n'.join(out).rstrip() + '\n'

    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(['id', 'reviewer', 'section', 'comment', 'action', 'response', 'where changed'])
    for c in comments:
        r = resp.get(c['id'], {})
        w.writerow([c['id'], c['reviewer'], c.get('section') or '', '\n'.join(lines_of(c['text']))] +
                   ([r['action'], answer(r, False), (r.get('where') or '').strip()] if done(c) else ['', '', '']))

    blanks = [c['id'] for c in comments if not done(c)]
    counts = Counter(resp[c['id']]['action'] for c in comments if done(c))
    summ = [f'{len(comments)} comments; {len(comments) - len(blanks)} answered, {len(blanks)} left blank.',
            'Actions: ' + (', '.join(f'{k} {v}' for k, v in sorted(counts.items())) or 'none') + '.']
    if blanks:
        summ.append('Blank, because the author gave no decision: ' + ', '.join(blanks) + '.')
    summ.append('')
    summ.append('Lines set aside as not needing an answer. Confirm none of them is a request:')
    for u in unassigned:
        why = u['reason'] + (f": {u['explanation'].strip()}" if u['reason'] == 'other' else '')
        summ.append(f"- [{why}] " + ' / '.join(lines_of(u['text'])))
    summ.append('')
    summ.append('Every response is the author’s own text. The helper wrote only the opening, the '
                'cross-reference sentences and the “Changed:” wording'
                + (', including the highlighting sentence because changes_highlighted is true.'
                   if notes.get('changes_highlighted') is True else '.'))
    return letter, buf.getvalue(), '\n'.join(summ) + '\n'


def read_back(letter):
    """Parse the letter into [(id, reviewer, section, lines)] in order, undoing the escaping."""
    unesc = lambda s: re.sub(r'\\(.)', r'\1', s)
    found, who = [], None
    for l in letter.splitlines():
        if l.startswith('## '):
            who = unesc(l[3:])
        elif l.startswith('**') and who is not None:
            m = re.match(r'^\*\*(.+?)\*\*(?: · (.*))?$', l)
            if m:
                found.append([unesc(m.group(1)), who, unesc(m.group(2) or ''), []])
        elif l.startswith('>') and found:
            body = l[2:]
            if body.endswith('\\') and (len(body) - len(body.rstrip('\\'))) % 2 == 1:
                body = body[:-1]
            found[-1][3].append(unesc(body))
    return found


def verify_outputs(comments, letter, table):
    want = [[c['id'], c['reviewer'], c.get('section') or '', [shown(l) if l.strip() else '' for l in lines_of(c['text'])]]
            for c in comments]
    if read_back(letter) != want:
        fail('internal check failed: the letter does not quote every comment, in order, under its reviewer and section')
    rows = list(csv.reader(io.StringIO(table)))[1:]
    if [r[:4] for r in rows] != [[c['id'], c['reviewer'], c.get('section') or '', '\n'.join(lines_of(c['text']))]
                                 for c in comments]:
        fail('internal check failed: the table does not match comments.json')


def publish(outdir, files):
    """Create a new directory; never replace or delete anything that already exists."""
    outdir = os.path.abspath(outdir)
    if os.path.lexists(outdir):
        fail(f'{outdir} already exists; build writes only to a new directory')
    tmp = tempfile.mkdtemp(dir=os.path.dirname(outdir), prefix='.rebuttal-tmp-')
    try:
        for name, text in files:
            with open(os.path.join(tmp, name), 'x', encoding='utf-8', newline='') as f:
                f.write(text)
        os.rename(tmp, outdir)
    except BaseException:
        shutil.rmtree(tmp, ignore_errors=True)   # our own temporary directory, nothing else
        raise
    return outdir


USAGE = """usage: rebuttal.py check DECISION.txt comments.json
       rebuttal.py notes comments.json notes.json
       rebuttal.py build DECISION.txt comments.json notes.json [NEW_OUTDIR]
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
        data = json.loads(read_text(a[1]))
        skel = {'editor': '', 'title': '', 'signed': '', 'changes_highlighted': False, 'major_changes': [],
                'responses': {c['id']: {'excerpt': ' '.join(c['text'].split())[:80], 'hash': digest(c),
                                        'action': '', 'response': '', 'where': '', 'reason': '', 'see': ''}
                              for c in data['comments']}}
        try:
            with open(a[2], 'x', encoding='utf-8') as f:
                json.dump(skel, f, indent=2, ensure_ascii=False)
        except FileExistsError:
            fail(f'{a[2]} already exists; not overwriting the author’s notes')
    elif len(a) in (4, 5) and a[0] == 'build':
        data = json.loads(read_text(a[2]))
        coverage(read_text(a[1]), data)
        notes = json.loads(read_text(a[3]))
        resp, problems = normalise_notes(data['comments'], notes)
        if problems:
            fail('fix these in the notes before building:\n  ' + '\n  '.join(problems))
        letter, table, summary = render(data['comments'], data.get('unassigned', []), notes, resp)
        verify_outputs(data['comments'], letter, table)
        out = a[4] if len(a) == 5 else time.strftime('rebuttal-%Y%m%dT%H%M%SZ', time.gmtime())
        where = publish(out, [('letter.md', letter), ('table.csv', table), ('summary.md', summary)])
        print(summary, end='')
        print(f'written to {where}')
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
    {
      "id": "R1.1",
      "reviewer": "Reviewer 1",
      "section": "",
      "text": "The authors report that SIRT3 loss raises hepatic acetylation in fasting mice."
    },
    {
      "id": "R1.2",
      "reviewer": "Reviewer 1",
      "section": "",
      "text": "1. The increase in Figure 2 rests on one antibody; confirm it by mass spectrometry.\n    (a) Which antibody lot was used?"
    },
    {
      "id": "R1.3",
      "reviewer": "Reviewer 1",
      "section": "",
      "text": "2. Report the fold change as 2^10^ or as $x$ = 1024, not both."
    },
    {
      "id": "R1.4",
      "reviewer": "Reviewer 1",
      "section": "Minor points",
      "text": "The y-axis in Figure 4 reads <BLANK> ~ no unit, and *bold* or _under_ [sic] # 3."
    },
    {
      "id": "R2.1",
      "reviewer": "Reviewer 2",
      "section": "",
      "text": "Like Reviewer 1, I doubt the single-antibody blots."
    },
    {
      "id": "R2.2",
      "reviewer": "Reviewer 2",
      "section": "",
      "text": "Please repeat the key experiment in a second strain."
    },
    {
      "id": "R2.3",
      "reviewer": "Reviewer 2",
      "section": "",
      "text": "Please provide the raw data:"
    },
    {
      "id": "E.1",
      "reviewer": "Editor",
      "section": "",
      "text": "Add a data availability statement."
    }
  ],
  "unassigned": [
    {
      "text": "Dear Dr. Rivera,",
      "reason": "salutation"
    },
    {
      "text": "Reviewer #1 (Remarks to the Author):",
      "reason": "heading"
    },
    {
      "text": "Minor points:",
      "reason": "heading"
    },
    {
      "text": "Reviewer II:",
      "reason": "heading"
    },
    {
      "text": "Editor's comments:",
      "reason": "heading"
    }
  ]
}
```

Rules for the split:

- **Copy text verbatim, in whole lines and in order.** Every non-blank line of the letter goes
  into exactly one comment's `text` or one `unassigned` entry, as one unbroken run of lines.
  Internal spaces and no-break spaces count, so copy them as they are. Sub-points stay with
  their parent comment.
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

It ignores only line endings and trailing spaces. Each comment and unassigned entry must
match one unbroken run of the letter's lines, verbatim and in order, and together they must
cover every non-blank line exactly once. The check fails and lists the problems if:

- a line is missing, used twice, reordered or altered;
- an id is duplicated;
- a reason is not on the list.

Fix `comments.json` until it prints `covered`.

## Step 2 — record the author's decisions

```bash
python3 rebuttal.py notes comments.json notes.json
```

This writes a skeleton with one entry per comment and never overwrites an existing file.
Each entry carries:

- `excerpt`: the start of the comment, as a reminder.
- `hash`: a hash of the comment's reviewer, section and text together. Leave it alone.
  `build` recomputes the hash from the current `comments.json` and refuses an answer whose
  comment has changed since it was written.

Ask the author about each comment and fill in:

| action | when | also needs |
|---|---|---|
| `changed` | the manuscript changed | `where`: figure panel, page and lines |
| `clarified` | the text now explains something it already did | `where` |
| `disagree` | the author keeps the original | `reason`, and `where` if the response mentions an edit |
| `cannot` | the request is not feasible | `reason`, and `where` if the response mentions an edit |
| `see` | the point was already answered for another reviewer | `see`: that comment's **hash** (a chain is fine if it ends at a real answer, but a loop is refused) |
| `noted` | an acknowledgement, such as a reply to a summary | nothing else |

Also fill in:

- `response`: the author's answer, in their words.
- `editor`, `title`, `signed`: the addressee, the manuscript title and the signature.
- `major_changes`: an optional summary list for the top of the letter.
- `changes_highlighted`: set it to `true` only if the revised manuscript really marks its
  changes. Only then does the letter say so.

Actions are read case-insensitively. A `reason` is printed whatever the action. Fields that
contain only spaces count as empty.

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
2. **Answers.** It checks every answer against the table above, recomputes each hash, and
   resolves each `see` hash to the current id. Comments with no action are not an error:
   they come out blank.
3. **Read-back.** It renders the outputs, then reads the letter back. Every comment must
   appear in order, under its own reviewer heading and section label, with its lines intact.
   The table's id, reviewer, section and comment columns must match `comments.json`.
4. **New directory.** It writes into a directory that must not exist yet: by default
   `rebuttal-<UTC time>/`, or a new path given as a fifth argument. The files are written to a
   temporary directory first, which is then renamed into place. Nothing that already exists is
   ever replaced or deleted. Each revision round gets its own directory.

It writes three files:

- `letter.md`: the letter. Each comment is a block quote, labelled with its id and section, and
  the answer follows it. Every ASCII punctuation mark is backslash-escaped, so `$x$`, `2^10^`,
  `<BLANK>` and `*` come through Pandoc's markdown, commonmark and gfm readers exactly as typed.
  **Leading indentation is shown as no-break spaces** (a tab as four). That is the one form
  all three readers keep.
- `table.csv`: one row per comment, with the full comment and full answer.
- `summary.md`:
  - counts and blank comments;
  - every set-aside line with its reason, for the author to confirm;
  - the only wording the helper added: the opening, the cross-reference sentences and the
    "Changed:" wording.

## What to hand back

1. `letter.md` from the new directory, for the author to edit and submit.
2. `table.csv`.
3. A separate summary for the author, starting from `summary.md`. It covers:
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
"""Check that comments.json covers a decision letter exactly, then build a point-by-point
response from the author's own decisions. Standard library only."""
import csv, hashlib, io, json, os, re, shutil, sys, tempfile, time
from collections import Counter

ACTIONS = ('changed', 'clarified', 'disagree', 'cannot', 'see', 'noted')
REASONS = ('salutation', 'sign-off', 'heading', 'editor boilerplate', 'other')
EDIT_CLAIM = re.compile(r'\b(added|revised|rewrote|rewritten|expanded|amended|updated|changed|removed|'
                        r'deleted|moved|now (?:state|say|discuss|include|show|report)s?)\b', re.I)
NBSP = ' '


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


def lines_of(text):
    """Line endings and trailing whitespace normalised; everything else kept, NBSP included."""
    out = [l.rstrip(' \t') for l in text.splitlines()]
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
    """Each comment and unassigned entry must match one contiguous run of the letter's lines,
    verbatim and in order; together they must cover every non-blank line exactly once."""
    comments, unassigned, problems = data.get('comments'), data.get('unassigned', []), []
    if not isinstance(comments, list) or not comments:
        fail('comments.json has no "comments" list')
    for i, c in enumerate(comments):
        for k in ('id', 'reviewer', 'text'):
            if blank(c.get(k)):
                problems.append(f'comment #{i + 1}: "{k}" is blank')
    for i, u in enumerate(unassigned):
        if blank(u.get('text')):
            problems.append(f'unassigned #{i + 1}: "text" is blank')
        if u.get('reason') not in REASONS:
            problems.append(f'unassigned #{i + 1}: reason must be one of {list(REASONS)}')
        elif u['reason'] == 'other' and blank(u.get('explanation')):
            problems.append(f'unassigned #{i + 1}: reason "other" needs an "explanation"')
    if problems:
        fail('comments.json:\n  ' + '\n  '.join(problems))
    dup = [k for k, n in Counter(c['id'] for c in comments).items() if n > 1]
    if dup:
        fail(f'duplicate ids: {dup}')
    L = lines_of(letter)
    used = [False] * len(L)
    items = [(f"comment {c['id']}", lines_of(c['text'])) for c in comments] + \
            [(f'unassigned #{i + 1}', lines_of(u['text'])) for i, u in enumerate(unassigned)]
    # longest first, so a short line that also occurs inside a longer item cannot take its place
    for name, seg in sorted(items, key=lambda x: -len(x[1])):
        n = len(seg)
        at = next((s for s in range(len(L) - n + 1)
                   if L[s:s + n] == seg and not any(used[s:s + n])), None)
        if at is None:
            problems.append(f'{name} is not in the letter verbatim and in order, or its place is already '
                            f'taken: {seg[0][:80]!r}')
            continue
        for k in range(at, at + n):
            used[k] = True
    for k, l in enumerate(L):
        if l.strip() and not used[k]:
            problems.append(f'line {k + 1} of the letter is in no comment or unassigned entry: {l[:80]!r}')
    if problems:
        fail('coverage check failed:\n  ' + '\n  '.join(problems))
    return sum(1 for l in L if l.strip())


def esc(text):
    """Backslash-escape every ASCII punctuation mark; render leading spaces as no-break spaces
    (a tab as four), the one indentation form Pandoc's markdown, commonmark and gfm all keep."""
    body = text.lstrip(' \t')
    lead = text[:len(text) - len(body)].replace('\t', '    ')
    return NBSP * len(lead) + re.sub(r'([!-/:-@\[-`{-~])', r'\\\1', body)


def shown(line):
    """What a reader should see for one comment line: the line, with leading spaces as NBSP."""
    body = line.lstrip(' \t')
    return NBSP * len(line[:len(line) - len(body)].replace('\t', '    ')) + body


def quote(text):
    ls, out = lines_of(text), []
    for i, l in enumerate(ls):
        more = i + 1 < len(ls) and ls[i + 1].strip()
        out.append('> ' + esc(l) + ('\\' if more else '') if l.strip() else '>')
    return out


def label(c):
    return f"**{esc(c['id'])}**" + (f" · {esc(c['section'])}" if not blank(c.get('section')) else '')


def normalise_notes(comments, notes):
    """Return (responses with normalised actions, problems)."""
    by_id = {c['id']: c for c in comments}
    by_hash = {}
    for c in comments:
        by_hash.setdefault(digest(c), c)
    resp, problems = {}, []
    for k in ('editor', 'title'):
        if blank(notes.get(k)):
            problems.append(f'notes.{k} is blank')
    for cid, r in notes.get('responses', {}).items():
        r = dict(r, action=(r.get('action') or '').strip().lower())
        resp[cid] = r
        if cid not in by_id:
            problems.append(f'{cid}: no such comment')
            continue
        if r.get('hash') != digest(by_id[cid]):
            problems.append(f'{cid}: the comment changed since this answer was written (hash mismatch); '
                            'check what it answers, then copy the new hash from a fresh notes skeleton')
        a = r['action']
        if not a:
            if not all(blank(r.get(k)) for k in ('response', 'where', 'reason', 'see')):
                problems.append(f'{cid}: has text but no action')
            continue
        if a not in ACTIONS:
            problems.append(f'{cid}: action {a!r} is not one of {list(ACTIONS)}')
        elif a in ('changed', 'clarified') and blank(r.get('where')):
            problems.append(f'{cid}: says {a} but gives no location (where)')
        elif a in ('disagree', 'cannot'):
            if blank(r.get('reason')):
                problems.append(f'{cid}: says {a} but gives no reason')
            if EDIT_CLAIM.search(f"{r.get('response') or ''} {r.get('reason') or ''}") and blank(r.get('where')):
                problems.append(f'{cid}: says the manuscript changed but gives no location (where)')
        if a not in ('see', '') and blank(r.get('response')):
            problems.append(f'{cid}: has an action but no response text')
    for cid, r in resp.items():
        if r['action'] == 'see' and cid in by_id:
            seen, cur = {cid}, r
            while cur and cur['action'] == 'see':
                t = by_hash.get(cur.get('see'))
                cur = resp.get(t['id']) if t else None
                if t is None or cur is None or cur.get('hash') != digest(t):
                    problems.append(f'{cid}: "see" must lead to a current comment with its own answer')
                    break
                if t['id'] in seen:
                    problems.append(f'{cid}: "see" references go round in a circle')
                    break
                seen.add(t['id'])
            else:
                if not cur['action']:
                    problems.append(f'{cid}: "see" leads to a comment with no answer')
                else:
                    r['_target'] = next(c for c in comments if c['id'] == t['id'])
    return resp, problems


def answer(r, with_where=True):
    parts = []
    if r['action'] == 'see':
        t = r['_target']
        parts.append(f"Please see our response to {t['reviewer']}, comment {t['id']}.")
    parts += [r[k].strip() for k in ('response', 'reason') if not blank(r.get(k))]
    if with_where and not blank(r.get('where')):
        parts.append(f"Changed: {r['where'].strip().rstrip('.')}.")
    return ' '.join(parts)


def render(comments, unassigned, notes, resp):
    done = lambda c: c['id'] in resp and resp[c['id']]['action'] != ''
    opening = (f"Thank you for the reviews of our manuscript, {notes['title'].strip()}. "
               'Our point-by-point responses follow, with each comment quoted in full.')
    if notes.get('changes_highlighted') is True:
        opening += ' New or changed text in the revised manuscript is highlighted.'
    out = [esc(f"Dear {notes['editor'].strip()},"), '', esc(opening), '']
    majors = [m.strip() for m in notes.get('major_changes', []) if not blank(m)]
    if majors:
        out += ['**Major changes**', ''] + ['- ' + esc(m) for m in majors] + ['']
    who = None
    for c in comments:
        if c['reviewer'] != who:
            who = c['reviewer']
            out += ['## ' + esc(who), '']
        out += [label(c), ''] + quote(c['text']) + ['']
        if done(c):
            out += [esc(answer(resp[c['id']])), '']
    if not blank(notes.get('signed')):
        out += ['Sincerely,', '', esc(notes['signed'].strip())]
    letter = '\n'.join(out).rstrip() + '\n'

    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(['id', 'reviewer', 'section', 'comment', 'action', 'response', 'where changed'])
    for c in comments:
        r = resp.get(c['id'], {})
        w.writerow([c['id'], c['reviewer'], c.get('section') or '', '\n'.join(lines_of(c['text']))] +
                   ([r['action'], answer(r, False), (r.get('where') or '').strip()] if done(c) else ['', '', '']))

    blanks = [c['id'] for c in comments if not done(c)]
    counts = Counter(resp[c['id']]['action'] for c in comments if done(c))
    summ = [f'{len(comments)} comments; {len(comments) - len(blanks)} answered, {len(blanks)} left blank.',
            'Actions: ' + (', '.join(f'{k} {v}' for k, v in sorted(counts.items())) or 'none') + '.']
    if blanks:
        summ.append('Blank, because the author gave no decision: ' + ', '.join(blanks) + '.')
    summ.append('')
    summ.append('Lines set aside as not needing an answer. Confirm none of them is a request:')
    for u in unassigned:
        why = u['reason'] + (f": {u['explanation'].strip()}" if u['reason'] == 'other' else '')
        summ.append(f"- [{why}] " + ' / '.join(lines_of(u['text'])))
    summ.append('')
    summ.append('Every response is the author’s own text. The helper wrote only the opening, the '
                'cross-reference sentences and the “Changed:” wording'
                + (', including the highlighting sentence because changes_highlighted is true.'
                   if notes.get('changes_highlighted') is True else '.'))
    return letter, buf.getvalue(), '\n'.join(summ) + '\n'


def read_back(letter):
    """Parse the letter into [(id, reviewer, section, lines)] in order, undoing the escaping."""
    unesc = lambda s: re.sub(r'\\(.)', r'\1', s)
    found, who = [], None
    for l in letter.splitlines():
        if l.startswith('## '):
            who = unesc(l[3:])
        elif l.startswith('**') and who is not None:
            m = re.match(r'^\*\*(.+?)\*\*(?: · (.*))?$', l)
            if m:
                found.append([unesc(m.group(1)), who, unesc(m.group(2) or ''), []])
        elif l.startswith('>') and found:
            body = l[2:]
            if body.endswith('\\') and (len(body) - len(body.rstrip('\\'))) % 2 == 1:
                body = body[:-1]
            found[-1][3].append(unesc(body))
    return found


def verify_outputs(comments, letter, table):
    want = [[c['id'], c['reviewer'], c.get('section') or '', [shown(l) if l.strip() else '' for l in lines_of(c['text'])]]
            for c in comments]
    if read_back(letter) != want:
        fail('internal check failed: the letter does not quote every comment, in order, under its reviewer and section')
    rows = list(csv.reader(io.StringIO(table)))[1:]
    if [r[:4] for r in rows] != [[c['id'], c['reviewer'], c.get('section') or '', '\n'.join(lines_of(c['text']))]
                                 for c in comments]:
        fail('internal check failed: the table does not match comments.json')


def publish(outdir, files):
    """Create a new directory; never replace or delete anything that already exists."""
    outdir = os.path.abspath(outdir)
    if os.path.lexists(outdir):
        fail(f'{outdir} already exists; build writes only to a new directory')
    tmp = tempfile.mkdtemp(dir=os.path.dirname(outdir), prefix='.rebuttal-tmp-')
    try:
        for name, text in files:
            with open(os.path.join(tmp, name), 'x', encoding='utf-8', newline='') as f:
                f.write(text)
        os.rename(tmp, outdir)
    except BaseException:
        shutil.rmtree(tmp, ignore_errors=True)   # our own temporary directory, nothing else
        raise
    return outdir


USAGE = """usage: rebuttal.py check DECISION.txt comments.json
       rebuttal.py notes comments.json notes.json
       rebuttal.py build DECISION.txt comments.json notes.json [NEW_OUTDIR]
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
        data = json.loads(read_text(a[1]))
        skel = {'editor': '', 'title': '', 'signed': '', 'changes_highlighted': False, 'major_changes': [],
                'responses': {c['id']: {'excerpt': ' '.join(c['text'].split())[:80], 'hash': digest(c),
                                        'action': '', 'response': '', 'where': '', 'reason': '', 'see': ''}
                              for c in data['comments']}}
        try:
            with open(a[2], 'x', encoding='utf-8') as f:
                json.dump(skel, f, indent=2, ensure_ascii=False)
        except FileExistsError:
            fail(f'{a[2]} already exists; not overwriting the author’s notes')
    elif len(a) in (4, 5) and a[0] == 'build':
        data = json.loads(read_text(a[2]))
        coverage(read_text(a[1]), data)
        notes = json.loads(read_text(a[3]))
        resp, problems = normalise_notes(data['comments'], notes)
        if problems:
            fail('fix these in the notes before building:\n  ' + '\n  '.join(problems))
        letter, table, summary = render(data['comments'], data.get('unassigned', []), notes, resp)
        verify_outputs(data['comments'], letter, table)
        out = a[4] if len(a) == 5 else time.strftime('rebuttal-%Y%m%dT%H%M%SZ', time.gmtime())
        where = publish(out, [('letter.md', letter), ('table.csv', table), ('summary.md', summary)])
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
      "reviewer": "Reviewer 1",
      "section": "",
      "text": "The authors report that SIRT3 loss raises hepatic acetylation in fasting mice."
    },
    {
      "id": "R1.2",
      "reviewer": "Reviewer 1",
      "section": "",
      "text": "1. The increase in Figure 2 rests on one antibody; confirm it by mass spectrometry.\n    (a) Which antibody lot was used?"
    },
    {
      "id": "R1.3",
      "reviewer": "Reviewer 1",
      "section": "",
      "text": "2. Report the fold change as 2^10^ or as $x$ = 1024, not both."
    },
    {
      "id": "R1.4",
      "reviewer": "Reviewer 1",
      "section": "Minor points",
      "text": "The y-axis in Figure 4 reads <BLANK> ~ no unit, and *bold* or _under_ [sic] # 3."
    },
    {
      "id": "R2.1",
      "reviewer": "Reviewer 2",
      "section": "",
      "text": "Like Reviewer 1, I doubt the single-antibody blots."
    },
    {
      "id": "R2.2",
      "reviewer": "Reviewer 2",
      "section": "",
      "text": "Please repeat the key experiment in a second strain."
    },
    {
      "id": "R2.3",
      "reviewer": "Reviewer 2",
      "section": "",
      "text": "Please provide the raw data:"
    },
    {
      "id": "E.1",
      "reviewer": "Editor",
      "section": "",
      "text": "Add a data availability statement."
    }
  ],
  "unassigned": [
    {
      "text": "Dear Dr. Rivera,",
      "reason": "salutation"
    },
    {
      "text": "Reviewer #1 (Remarks to the Author):",
      "reason": "heading"
    },
    {
      "text": "Minor points:",
      "reason": "heading"
    },
    {
      "text": "Reviewer II:",
      "reason": "heading"
    },
    {
      "text": "Editor's comments:",
      "reason": "heading"
    }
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
R['R2.2'].update(action='Disagree ', response='We respectfully disagree that a second strain is needed for the central claim.',
                 reason='The SIRT3 knockout exists only on C57BL/6J, and backcrossing would take more than a year.')
R['R2.3'].update(action='changed', where='Data availability, p. 22', response='Raw data are deposited at Zenodo.')
R['E.1'].update(action='changed', where='p. 22', response='We added a data availability statement.')
json.dump(n, open('notes.json', 'w'), indent=2)
PY
python3 rebuttal.py build decision.txt comments.json notes.json out
python3 - <<'PY'
import copy, csv, hashlib, json, os, re, shutil, subprocess, urllib.request
import xml.etree.ElementTree as ET
NB = ' '
def run(*a):
    return subprocess.run(['python3', 'rebuttal.py', *a], capture_output=True, text=True)
def dump(obj, name):
    json.dump(obj, open(name, 'w'), ensure_ascii=False); return name
data, notes = json.load(open('comments.json')), json.load(open('notes.json'))

# 1. Coverage is exact and ordered.
for label, mutate in [
        ('drop', lambda d: d['comments'].pop(6)),
        ('duplicate', lambda d: d['comments'].append(dict(d['comments'][0], id='R1.9'))),
        ('one space', lambda d: d['comments'][2].update(text=d['comments'][2]['text'].replace('as $x$', 'as  $x$'))),
        ('reorder', lambda d: d['comments'][1].update(text='\n'.join(reversed(d['comments'][1]['text'].split('\n'))))),
        ('bad reason', lambda d: d['unassigned'][0].update(reason='not a request')),
        ('request set aside', lambda d: d['unassigned'].append(
            {'text': d['comments'].pop(5)['text'], 'reason': 'other'}))]:
    d = copy.deepcopy(data); mutate(d)
    assert run('check', 'decision.txt', dump(d, 'mut.json')).returncode != 0, label

# 2. The letter quotes each comment under its own reviewer and section; Pandoc shows it exactly.
EXPECTED = {   # written by hand: id -> (reviewer, section, lines as a reader should see them)
    'R1.1': ('Reviewer 1', '', ['The authors report that SIRT3 loss raises hepatic acetylation in fasting mice.']),
    'R1.2': ('Reviewer 1', '', ['1. The increase in Figure 2 rests on one antibody; confirm it by mass spectrometry.',
                                NB * 4 + '(a) Which antibody lot was used?']),
    'R1.3': ('Reviewer 1', '', ['2. Report the fold change as 2^10^ or as $x$ = 1024, not both.']),
    'R1.4': ('Reviewer 1', 'Minor points',
             ['The y-axis in Figure 4 reads <BLANK> ~ no unit, and *bold* or _under_ [sic] # 3.']),
    'R2.1': ('Reviewer 2', '', ['Like Reviewer 1, I doubt the single-antibody blots.']),
    'R2.2': ('Reviewer 2', '', ['Please repeat the key experiment in a second strain.']),
    'R2.3': ('Reviewer 2', '', ['Please provide the raw data:']),
    'E.1': ('Editor', '', ['Add a data availability statement.'])}
letter = open('out/letter.md').read()
unesc = lambda s: re.sub(r'\\(.)', r'\1', s)
who, got = None, {}
for l in letter.splitlines():
    if l.startswith('## '):
        who = unesc(l[3:])
    m = re.match(r'^\*\*(.+?)\*\*(?: · (.*))?$', l)
    if m and who:
        cur = unesc(m.group(1)); got[cur] = (who, unesc(m.group(2) or ''), [])
    elif l.startswith('> '):
        got[cur][2].append(unesc(l[2:].rstrip('\\')))
assert got == EXPECTED, got
rows = list(csv.reader(open('out/table.csv')))[1:]
assert [(r[0], r[1], r[2]) for r in rows] == [(k, v[0], v[1]) for k, v in EXPECTED.items()]
if shutil.which('pandoc'):
    for fmt in ('markdown', 'commonmark', 'gfm'):
        plain = subprocess.run(['pandoc', '-f', fmt, '-t', 'plain', '--wrap=none', 'out/letter.md'],
                               capture_output=True, text=True, check=True).stdout
        for k, (_, _, lines) in EXPECTED.items():
            assert '\n'.join('  ' + l for l in lines) in plain, (fmt, k)
    print('pandoc: every comment line rendered exactly, indentation included, in markdown, commonmark and gfm')
assert 'Please see our response to Reviewer 1, comment R1.2.' in unesc(letter)
assert 'highlighted' not in letter
summary = open('out/summary.md').read()
assert '- [heading] Reviewer II:' in summary and '- [salutation] Dear Dr. Rivera,' in summary

# 3. Output directories are never replaced.
before = {f: open(f'out/{f}').read() for f in os.listdir('out')}
r = run('build', 'decision.txt', 'comments.json', 'notes.json', 'out')
assert r.returncode != 0 and 'already exists' in r.stderr, r.stderr
assert {f: open(f'out/{f}').read() for f in os.listdir('out')} == before

# 4. Binding: changed text or section, duplicate ids, see cycles and blank reasons are refused.
for label, mutate, msg in [
        ('section', lambda d, n: d['comments'][3].update(section='Major points'), 'hash mismatch'),
        ('fields', lambda d, n: d['comments'][3].update(reviewer='Reviewer 1\u0000', section='\u0000Minor points'), 'hash mismatch'),
        ('dup id', lambda d, n: d['comments'][5].update(id='R2.1'), 'duplicate ids'),
        ('cycle', lambda d, n: (n['responses']['R1.2'].update(action=' see', see=n['responses']['R2.1']['hash'])),
         'circle'),
        ('reason', lambda d, n: n['responses']['R2.2'].update(reason='  '), 'R2.2: says disagree but gives no reason')]:
    d, n = copy.deepcopy(data), copy.deepcopy(notes); mutate(d, n)
    r = run('build', 'decision.txt', dump(d, 'm.json'), dump(n, 'n.json'), 'never')
    assert r.returncode != 0 and msg in r.stderr and not os.path.exists('never'), (label, r.stderr)

# 5. A comment with no decision is left blank and named.
n = copy.deepcopy(notes); n['responses']['R2.2'].update(action='', response='', reason='')
assert run('build', 'decision.txt', 'comments.json', dump(n, 'n.json'), 'part').returncode == 0
assert {r[0]: r for r in csv.reader(open('part/table.csv'))}['R2.2'][4:] == ['', '', '']
assert 'Blank, because the author gave no decision: R2.2.' in open('part/summary.md').read()

# 6. A real CC-BY decision letter: eLife 61909, every block, each fingerprinted.
xml = urllib.request.urlopen('https://raw.githubusercontent.com/elifesciences/elife-article-xml/'
                             'master/articles/elife-61909-v3.xml', timeout=60).read()
root = ET.fromstring(xml)
assert root.find('.//license').get('{http://www.w3.org/1999/xlink}href').endswith('/by/4.0/')
body = next(s for s in root.iter('sub-article') if s.get('article-type') == 'decision-letter').find('body')
blocks = [' '.join(''.join(b.itertext()).split()) for b in body]
# Stand-in for the agent's reading: each block's role, pinned to the exact text by a fingerprint.
SPLIT = [('editor boilerplate', '4be68e91a3b9'), ('heading', 'e7e0210741f7'),
         ('other: eLife acceptance summary, written after acceptance', 'ee6c259e7a1e'), ('heading', 'dcf0b43f13e9'),
         ('editor boilerplate', 'cbcb0a2b9929'), ('editor boilerplate', '24a1cadc7e77'),
         ('other: the editor summarises the submission', '095a7d7a58bf'),
         ('other: introduces the essential revisions below', 'b1e49a634ff2'), ('heading', '7854aadbf87b'),
         ('E.1', '196ae019783e'), ('E.2', '15c63be9ead1'), ('E.3', '0fb4dbaab0c4'), ('E.4', '13e2728a4089'),
         ('other: closing remark with no request', '83e09c815636')]
assert [hashlib.sha256(b.encode()).hexdigest()[:12] for b in blocks] == [h for _, h in SPLIT], \
    'the published decision letter changed; re-read it and update SPLIT'
open('elife.txt', 'w', encoding='utf-8').write('\n\n'.join(blocks) + '\n')
el = {'comments': [], 'unassigned': []}
for (role, _), b in zip(SPLIT, blocks):
    if role.startswith('E.'):
        el['comments'].append({'id': role, 'reviewer': 'Editor', 'section': 'Essential revisions', 'text': b})
    else:
        reason, _, why = role.partition(': ')
        el['unassigned'].append(dict({'text': b, 'reason': reason}, **({'explanation': why} if why else {})))
r = run('check', 'elife.txt', dump(el, 'elife.json'))
assert r.returncode == 0, r.stderr
print('eLife 61909:', r.stdout.strip())
gone = copy.deepcopy(el); gone['comments'].pop(1)
assert run('check', 'elife.txt', dump(gone, 'g.json')).returncode != 0          # a lost request is caught
print('all checks passed')
PY
```

**Expect.** These are invariants, so a failure means the helper is wrong.

- `check` prints `covered: 14 lines in 8 comments and 5 unassigned entries`. It fails for
  each of these: a dropped comment, a duplicated comment, one changed space, two reordered
  lines, a reason not on the list, and a request moved to `unassigned`.
- The letter, read back, puts each comment under the reviewer and section written by hand in
  the test, with exactly the hand-written lines. The indented sub-point shows four no-break
  spaces. The CSV's id, reviewer and section columns match.
- When `pandoc` is installed, each comment's lines come out of its markdown, commonmark and gfm
  readers exactly, leading characters included.
- `R2.1`'s cross-reference resolves to `R1.2` through its hash. The letter makes no
  highlighting claim. The summary lists the set-aside lines with their reasons.
- A second build into the existing `out/` is refused, and `out/` is unchanged.
- These are refused without creating an output directory:
  - a changed section;
  - reviewer and section fields that shift text between them;
  - a duplicate id;
  - a `see` loop;
  - a whitespace-only reason.
- A comment with no decision is blank in the CSV and named in the summary.
- For eLife 61909, every block of the published decision letter is pinned by a fingerprint to
  its role. The check passes, and removing a request makes it fail.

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
