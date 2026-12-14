---
name: eli5
description: Explain one science topic to a newcomer — a student, a colleague from another field, a funder — on a single self-contained HTML page with big pictures and few words, where every simplification stays true at its level, every fact is tied to a source the author gave, and the page ends by saying what it leaves out.
category: communication
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [publishing, scientific-writing, accessibility, figures]
datasets: []
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-14
  against: bash and Python 3.14.6 standard library only
  executed: 2
  unverified: 0
---
# Explain it like I'm new to it

## Overview

Some readers need the idea, not the paper: a first-year student, a collaborator from another
field, a programme officer, a family member. This skill produces one page for that reader. It
uses big pictures and few words, it fits on a phone, and it opens in any browser with no
network connection.

The constraint that makes this a science skill rather than a writing exercise is **accuracy at
the stated level**. A simple explanation may leave things out. It may not say something false.
Every factual sentence on the page is tied to a source the author supplied, and the page ends
with a short section that names what the simplification leaves out, so a reader can see where
the edges are.

The idea comes from a skill Anthropic staff described using, `/eli5 <topic>`: "explain like I'm
someone who knows nothing about this topic, using a HTML artifact with big pictures and few
words" (Thariq, @trq212, 21 August 2026, https://x.com/trq212/status/2090884854590382515). No
code was published; this page and its checker are original.

## When to use this skill

- Someone asks for a plain explanation of a scientific idea, method or result for a
  non-specialist.
- A lab wants a one-page explainer for a website, an outreach event, a grant's broader-impacts
  section or a new student's first week.
- An author wants to check whether their own explanation still holds up once the jargon is gone.

Not for:

- **A figure for a paper.** Use `graphical-abstract`, which builds one editable SVG for
  readers of the journal and audits its palette.
- **Editing a manuscript's prose.** Use `sciwrite`, which reviews specialist writing for
  specialist readers and never changes the claims.
- **Teaching a whole course or a topic with many ideas.** One page carries one idea.

## The one rule that outranks the rest

**Simplify by leaving out, never by saying something false.** "Air bounces blue light around more
than red light" is a simplification of Rayleigh scattering that stays true. "The sky reflects the
ocean" is simple and false. If an analogy needs an exception the reader will meet the first time
they think about it, it is the wrong analogy.

Two consequences:

- **No invented facts.** Every factual sentence comes from a source the author provides or
  approves. If the author gives no sources, ask for them; do not fill the gap from memory. A
  number you cannot source is left out, not estimated.
- **The page says what it leaves out.** The last section names the most important thing the
  simplification omits or bends. This is what turns a simple page into an honest one.

## Workflow

### Step 1 — Fix the reader and the one idea

Write down who the reader is ("a first-year biology student", "a city councillor") and the one
sentence they should be able to repeat afterwards. If you cannot write that sentence, the topic
is still too big: pick the single idea the rest depends on, and offer the others as separate
pages.

### Step 2 — Collect sources from the author

List the sources the author gives — papers, textbook pages, agency explainers — and give each a
short id (`nasa`, `smith2024`). Every factual sentence will point at one or more of these ids.
Prefer sources a newcomer could open: a review or an agency page over a paywalled primary
paper, when both support the sentence.

### Step 3 — Choose simplifications that stay true

For each step of the explanation, choose wording a newcomer understands and check it against the
source:

| Keep | Avoid |
|---|---|
| Everyday words for real mechanisms ("bounce" for scatter) | Analogies that imply a false mechanism |
| Rounded numbers the source supports ("about a third") | Precise numbers the source does not give |
| "Usually" and "often" where the source hedges | Certainty the source does not have |
| One picture per step | A picture that adds detail the text does not explain |

If a simplification needs a caveat to stay true, either add the caveat in plain words or move
the point to the leaves-out section.

### Step 4 — Compose the page

One HTML file, readable without a network:

- **Pictures:** one to six, each carrying one step. Draw them as inline SVG (or embed images as
  `data:` URLs). Give every SVG `role="img"` and a `<title>` or `aria-label`, and every `<img>`
  meaningful `alt` text, because a screen reader reads that instead of the picture.
- **Words:** at most about 250 visible words outside the sources list. Large type (around 1.5rem)
  and short lines.
- **Colour:** dark text on a light background, and never colour alone to carry meaning. For the
  pictures' palette, `graphical-abstract`'s contrast and colour-vision checks apply unchanged.
- **Claims:** wrap each factual sentence in an element with `class="claim"` and
  `data-src="<id> [<id>…]"` naming its sources.
- **What this leaves out:** a section with `id="leaves-out"`, last before the sources.
- **Sources:** a section with `id="sources"` holding one `<li id="<id>">` per source, each with a
  link a reader can open. Links are fine: they are not fetched when the page loads.

The skeleton:

```html
<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>…</title><style>…</style></head>
<body>
  <h1>…</h1>
  <figure><svg role="img" …><title>…</title>…</svg>
    <figcaption><p class="claim" data-src="id1">…</p></figcaption></figure>
  <section id="leaves-out"><h2>What this leaves out</h2><p class="claim" data-src="id2">…</p></section>
  <section id="sources"><h2>Sources</h2><ol><li id="id1"><a href="…">…</a></li>…</ol></section>
</body>
</html>
```

### Step 5 — Check the page

The checker verifies only what can be checked mechanically; it cannot tell whether an
explanation is true. It fails the page if:

- anything is fetched when it loads (`src`, `srcset`, `poster`, stylesheet `href`, CSS `url()`
  or `@import` pointing anywhere but a `data:` URL or `#`), or it embeds another document;
- an `<img>` has no `alt`, or an `<svg>` lacks `role="img"` plus a `<title>` or `aria-label`;
- it has fewer than 1 or more than 6 pictures, or more than 250 visible words outside
  `#sources` and the pictures;
- `#leaves-out` is missing or has fewer than 8 words;
- no sentence is marked as a claim, a claim has no `data-src`, a claim cites an id missing from
  `#sources`, or a source is never cited;
- `<html>` has no `lang`, or the page has no `<title>`.

Write it once (the block refuses to overwrite an existing file):

```bash
(set -o noclobber; cat > eli5_check.py <<'ELI5_CHECK'
"""Check an eli5 page: one self-contained HTML file a newcomer can read.

Checks only what can be checked mechanically. Whether the explanation is
true at its stated level is the author's job, not this script's.
Exit 0 and print "ok" when every check passes; exit 1 and list failures otherwise.
"""
import re
import sys
from html.parser import HTMLParser

WORD_BUDGET = 250      # visible words outside #sources and inside no <svg>
PICTURE_MIN, PICTURE_MAX = 1, 6
LEAVES_OUT_MIN_WORDS = 8
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link",
        "meta", "source", "track", "wbr"}
FETCH_ATTRS = {"src", "srcset", "poster", "data", "background"}
CSS_URL = re.compile(r"url\(\s*['\"]?\s*([^'\")\s]+)", re.I)


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.problems = [], []
        self.lang = self.title = None
        self.in_title = self.in_style = False
        self.words, self.leaves_words = 0, 0
        self.pictures, self.sources, self.cited = 0, set(), []
        self.claims = 0
        self._svg_depth = 0
        self._svg_named = []          # per open top-level <svg>: has a name
        self._svg_role = []           # per open top-level <svg>: role="img"
        self._section = []            # ids of open #sources / #leaves-out

    # -- helpers -----------------------------------------------------------
    def _external(self, url):
        url = url.strip()
        return not (url.startswith("data:") or url.startswith("#") or url == "")

    def _css(self, text):
        for url in CSS_URL.findall(text):
            if self._external(url):
                self.problems.append(f"stylesheet fetches {url!r}")
        if "@import" in text.lower():
            self.problems.append("stylesheet uses @import")

    # -- parser callbacks --------------------------------------------------
    def handle_starttag(self, tag, attrs):
        a = {k: (v or "") for k, v in attrs}
        if tag == "html":
            self.lang = a.get("lang", "").strip() or None
        if tag == "title" and self._svg_depth == 0:
            self.in_title = True
        if tag == "style":
            self.in_style = True
        for k in FETCH_ATTRS & a.keys():
            for part in a[k].split(","):
                url = part.strip().split(" ")[0]
                if url and self._external(url):
                    self.problems.append(f"<{tag} {k}> fetches {url!r}")
        if tag == "link" and a.get("href") and self._external(a["href"]):
            self.problems.append(f"<link> fetches {a['href']!r}")
        if tag in ("iframe", "object", "embed", "frame"):
            self.problems.append(f"<{tag}> embeds another document")
        if "style" in a:
            self._css(a["style"])
        if tag == "img" and self._svg_depth == 0:
            self.pictures += 1
            if not a.get("alt", "").strip():
                self.problems.append("<img> has no alt text")
        if tag == "svg":
            if self._svg_depth == 0:
                self.pictures += 1
                self._svg_role.append(a.get("role") == "img")
                self._svg_named.append(bool(a.get("aria-label", "").strip()))
            self._svg_depth += 1
        if tag == "title" and self._svg_depth == 1 and self.stack and self.stack[-1] == "svg":
            self._svg_named[-1] = True
        if a.get("id") in ("sources", "leaves-out"):
            self._section.append((a["id"], len(self.stack)))
        if a.get("id") and self._section and self._section[-1][0] == "sources" and tag == "li":
            self.sources.add(a["id"])
        if "claim" in a.get("class", "").split():
            self.claims += 1
            refs = a.get("data-src", "").split()
            if not refs:
                self.problems.append("a .claim has no data-src")
            self.cited.extend(refs)
        if tag not in VOID:
            self.stack.append(tag)

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        if tag == "title":
            self.in_title = False
        if tag == "style":
            self.in_style = False
        if tag == "svg":
            self._svg_depth -= 1
            if self._svg_depth == 0 and self._svg_named:
                named, role = self._svg_named.pop(), self._svg_role.pop()
                if not (named and role):
                    self.problems.append("<svg> needs role=\"img\" plus aria-label or a <title>")
        if tag in self.stack:
            while self.stack and self.stack.pop() != tag:
                pass
        while self._section and len(self.stack) <= self._section[-1][1]:
            self._section.pop()

    def handle_data(self, data):
        if self.in_title:
            self.title = (self.title or "") + data
            return
        if self.in_style:
            self._css(data)
            return
        if self.stack and self.stack[-1] == "script":
            return
        if self._svg_depth:
            return
        n = len(data.split())
        where = self._section[-1][0] if self._section else None
        if where == "leaves-out":
            self.leaves_words += n
            self.words += n
        elif where != "sources":
            self.words += n


def check(text, word_budget=WORD_BUDGET):
    p = Page()
    p.feed(text)
    p.close()
    out = list(p.problems)
    if not p.lang:
        out.append("<html> has no lang attribute")
    if not (p.title or "").strip():
        out.append("page has no <title>")
    if not PICTURE_MIN <= p.pictures <= PICTURE_MAX:
        out.append(f"{p.pictures} pictures; want {PICTURE_MIN}-{PICTURE_MAX}")
    if p.words > word_budget:
        out.append(f"{p.words} words; budget is {word_budget}")
    if p.leaves_words < LEAVES_OUT_MIN_WORDS:
        out.append("no 'what this leaves out' section (#leaves-out) with at least "
                   f"{LEAVES_OUT_MIN_WORDS} words")
    if p.claims == 0:
        out.append("no factual sentence is marked class=\"claim\" with a data-src")
    if not p.sources:
        out.append("no sources: #sources needs <li id=...> entries")
    for ref in p.cited:
        if ref not in p.sources:
            out.append(f"claim cites {ref!r}, which is not in #sources")
    for s in sorted(p.sources - set(p.cited)):
        out.append(f"source {s!r} is never cited")
    return out, {"words": p.words, "pictures": p.pictures, "claims": p.claims,
                 "sources": len(p.sources)}


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: python3 eli5_check.py page.html")
    with open(sys.argv[1], encoding="utf-8") as fh:
        problems, stats = check(fh.read())
    print(" | ".join(f"{k} {v}" for k, v in stats.items()))
    for msg in problems:
        print("FAIL", msg)
    print("ok" if not problems else f"{len(problems)} problem(s)")
    sys.exit(1 if problems else 0)
ELI5_CHECK
) && python3 -c "import ast; ast.parse(open('eli5_check.py').read()); print('eli5_check.py written')"
```

Then run `python3 eli5_check.py page.html`. It prints the counts, one `FAIL` line per problem,
and exits 0 only when the page passes.

### Step 6 — Return the page with a summary

Hand back the HTML file and, separately, a short summary for the author:

- **Proposed:** the reader and the one idea you chose, and why.
- **Inferred:** anything you took from the sources that the author did not state outright.
- **Decided:** each simplification that drops or bends detail, and the source it was checked
  against.
- **Outstanding:** any sentence you cut because no source supported it, and anything the author
  should confirm before sharing.

The page itself carries no notes to the author: it is finished as handed back.

## Try it

The block writes the checker, a sample page and a test script into a fresh temporary directory
and runs them. No network and nothing outside the standard library.

**Data:** the sample page explains why the sky is blue. Its four claims cite NASA Space Place,
"Why Is the Sky Blue?" (https://spaceplace.nasa.gov/blue-sky/) and HyperPhysics, "Blue Sky"
(http://hyperphysics.phy-astr.gsu.edu/hbase/atmos/blusky.html); both were read on 2026-12-14 and
support the sentences that cite them. Nothing is fetched when the block runs, so
`datasets: []`.

**Run:**

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > eli5_check.py <<'ELI5_CHECK'
"""Check an eli5 page: one self-contained HTML file a newcomer can read.

Checks only what can be checked mechanically. Whether the explanation is
true at its stated level is the author's job, not this script's.
Exit 0 and print "ok" when every check passes; exit 1 and list failures otherwise.
"""
import re
import sys
from html.parser import HTMLParser

WORD_BUDGET = 250      # visible words outside #sources and inside no <svg>
PICTURE_MIN, PICTURE_MAX = 1, 6
LEAVES_OUT_MIN_WORDS = 8
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link",
        "meta", "source", "track", "wbr"}
FETCH_ATTRS = {"src", "srcset", "poster", "data", "background"}
CSS_URL = re.compile(r"url\(\s*['\"]?\s*([^'\")\s]+)", re.I)


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.problems = [], []
        self.lang = self.title = None
        self.in_title = self.in_style = False
        self.words, self.leaves_words = 0, 0
        self.pictures, self.sources, self.cited = 0, set(), []
        self.claims = 0
        self._svg_depth = 0
        self._svg_named = []          # per open top-level <svg>: has a name
        self._svg_role = []           # per open top-level <svg>: role="img"
        self._section = []            # ids of open #sources / #leaves-out

    # -- helpers -----------------------------------------------------------
    def _external(self, url):
        url = url.strip()
        return not (url.startswith("data:") or url.startswith("#") or url == "")

    def _css(self, text):
        for url in CSS_URL.findall(text):
            if self._external(url):
                self.problems.append(f"stylesheet fetches {url!r}")
        if "@import" in text.lower():
            self.problems.append("stylesheet uses @import")

    # -- parser callbacks --------------------------------------------------
    def handle_starttag(self, tag, attrs):
        a = {k: (v or "") for k, v in attrs}
        if tag == "html":
            self.lang = a.get("lang", "").strip() or None
        if tag == "title" and self._svg_depth == 0:
            self.in_title = True
        if tag == "style":
            self.in_style = True
        for k in FETCH_ATTRS & a.keys():
            for part in a[k].split(","):
                url = part.strip().split(" ")[0]
                if url and self._external(url):
                    self.problems.append(f"<{tag} {k}> fetches {url!r}")
        if tag == "link" and a.get("href") and self._external(a["href"]):
            self.problems.append(f"<link> fetches {a['href']!r}")
        if tag in ("iframe", "object", "embed", "frame"):
            self.problems.append(f"<{tag}> embeds another document")
        if "style" in a:
            self._css(a["style"])
        if tag == "img" and self._svg_depth == 0:
            self.pictures += 1
            if not a.get("alt", "").strip():
                self.problems.append("<img> has no alt text")
        if tag == "svg":
            if self._svg_depth == 0:
                self.pictures += 1
                self._svg_role.append(a.get("role") == "img")
                self._svg_named.append(bool(a.get("aria-label", "").strip()))
            self._svg_depth += 1
        if tag == "title" and self._svg_depth == 1 and self.stack and self.stack[-1] == "svg":
            self._svg_named[-1] = True
        if a.get("id") in ("sources", "leaves-out"):
            self._section.append((a["id"], len(self.stack)))
        if a.get("id") and self._section and self._section[-1][0] == "sources" and tag == "li":
            self.sources.add(a["id"])
        if "claim" in a.get("class", "").split():
            self.claims += 1
            refs = a.get("data-src", "").split()
            if not refs:
                self.problems.append("a .claim has no data-src")
            self.cited.extend(refs)
        if tag not in VOID:
            self.stack.append(tag)

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        if tag == "title":
            self.in_title = False
        if tag == "style":
            self.in_style = False
        if tag == "svg":
            self._svg_depth -= 1
            if self._svg_depth == 0 and self._svg_named:
                named, role = self._svg_named.pop(), self._svg_role.pop()
                if not (named and role):
                    self.problems.append("<svg> needs role=\"img\" plus aria-label or a <title>")
        if tag in self.stack:
            while self.stack and self.stack.pop() != tag:
                pass
        while self._section and len(self.stack) <= self._section[-1][1]:
            self._section.pop()

    def handle_data(self, data):
        if self.in_title:
            self.title = (self.title or "") + data
            return
        if self.in_style:
            self._css(data)
            return
        if self.stack and self.stack[-1] == "script":
            return
        if self._svg_depth:
            return
        n = len(data.split())
        where = self._section[-1][0] if self._section else None
        if where == "leaves-out":
            self.leaves_words += n
            self.words += n
        elif where != "sources":
            self.words += n


def check(text, word_budget=WORD_BUDGET):
    p = Page()
    p.feed(text)
    p.close()
    out = list(p.problems)
    if not p.lang:
        out.append("<html> has no lang attribute")
    if not (p.title or "").strip():
        out.append("page has no <title>")
    if not PICTURE_MIN <= p.pictures <= PICTURE_MAX:
        out.append(f"{p.pictures} pictures; want {PICTURE_MIN}-{PICTURE_MAX}")
    if p.words > word_budget:
        out.append(f"{p.words} words; budget is {word_budget}")
    if p.leaves_words < LEAVES_OUT_MIN_WORDS:
        out.append("no 'what this leaves out' section (#leaves-out) with at least "
                   f"{LEAVES_OUT_MIN_WORDS} words")
    if p.claims == 0:
        out.append("no factual sentence is marked class=\"claim\" with a data-src")
    if not p.sources:
        out.append("no sources: #sources needs <li id=...> entries")
    for ref in p.cited:
        if ref not in p.sources:
            out.append(f"claim cites {ref!r}, which is not in #sources")
    for s in sorted(p.sources - set(p.cited)):
        out.append(f"source {s!r} is never cited")
    return out, {"words": p.words, "pictures": p.pictures, "claims": p.claims,
                 "sources": len(p.sources)}


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: python3 eli5_check.py page.html")
    with open(sys.argv[1], encoding="utf-8") as fh:
        problems, stats = check(fh.read())
    print(" | ".join(f"{k} {v}" for k, v in stats.items()))
    for msg in problems:
        print("FAIL", msg)
    print("ok" if not problems else f"{len(problems)} problem(s)")
    sys.exit(1 if problems else 0)
ELI5_CHECK
cat > sample.html <<'ELI5_SAMPLE'
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Why is the sky blue?</title>
<style>
  body { font: 1.5rem/1.5 system-ui, sans-serif; max-width: 42rem; margin: 2rem auto; color: #1a1a1a; background: #ffffff; }
  figure { margin: 2rem 0; }
  #leaves-out { border-top: 2px solid #1a1a1a; padding-top: 1rem; font-size: 1.1rem; }
  #sources { font-size: 1rem; }
</style>
</head>
<body>
<h1>Why is the sky blue?</h1>

<figure>
  <svg role="img" viewBox="0 0 400 160" width="100%">
    <title>Sunlight is a mix of every colour</title>
    <circle cx="60" cy="80" r="40" fill="#f2c200"/>
    <rect x="140" y="40" width="40" height="80" fill="#c0392b"/>
    <rect x="190" y="40" width="40" height="80" fill="#27ae60"/>
    <rect x="240" y="40" width="40" height="80" fill="#2e6fd8"/>
  </svg>
  <figcaption><p class="claim" data-src="nasa">Sunlight looks white, but it is a mix of every colour.</p></figcaption>
</figure>

<figure>
  <svg role="img" viewBox="0 0 400 160" width="100%">
    <title>Air bounces blue light around far more than red light</title>
    <line x1="20" y1="80" x2="380" y2="80" stroke="#c0392b" stroke-width="6"/>
    <polyline points="20,40 80,10 140,60 200,20 260,70 320,15 380,50" fill="none" stroke="#2e6fd8" stroke-width="6"/>
  </svg>
  <figcaption><p class="claim" data-src="nasa hyperphysics">Tiny bits of air bounce blue light around the sky much more than red light. So blue reaches your eyes from every direction.</p></figcaption>
</figure>

<figure>
  <svg role="img" viewBox="0 0 400 160" width="100%">
    <title>At sunset light crosses much more air</title>
    <circle cx="380" cy="140" r="30" fill="#e67e22"/>
    <line x1="20" y1="140" x2="350" y2="140" stroke="#e67e22" stroke-width="6"/>
  </svg>
  <figcaption><p class="claim" data-src="nasa">At sunset the light travels through much more air. Most of the blue is bounced away before it reaches you, so the sun looks orange and red.</p></figcaption>
</figure>

<section id="leaves-out">
  <h2>What this leaves out</h2>
  <p class="claim" data-src="hyperphysics">Clouds, and the sky right next to the sun, look white because bigger particles such as water droplets bounce every colour about equally. This page also skips the rule for exactly how much more blue light is bounced than red.</p>
</section>

<section id="sources">
  <h2>Sources</h2>
  <ol>
    <li id="nasa"><a href="https://spaceplace.nasa.gov/blue-sky/">NASA Space Place, “Why Is the Sky Blue?”</a></li>
    <li id="hyperphysics"><a href="http://hyperphysics.phy-astr.gsu.edu/hbase/atmos/blusky.html">HyperPhysics, “Blue Sky”, Georgia State University</a></li>
  </ol>
</section>
</body>
</html>
ELI5_SAMPLE
cat > tryit_checks.py <<'ELI5_TRYIT'
import eli5_check as c

page = open("sample.html", encoding="utf-8").read()
problems, stats = c.check(page)
if problems:
    raise SystemExit(f"sample page should pass, got {problems}")
if stats != {"words": 110, "pictures": 3, "claims": 4, "sources": 2}:
    raise SystemExit(f"unexpected stats {stats}")
print("ok   sample page passes:", stats)

def must_fail(name, text, expect):
    probs, _ = c.check(text)
    if not any(expect in p for p in probs):
        raise SystemExit(f"{name}: expected a failure containing {expect!r}, got {probs}")
    print(f"ok   {name} fails: {expect}")

head_end = "</head>"
must_fail("external script", page.replace(head_end, '<script src="https://cdn.invalid/x.js"></script>' + head_end), "fetches 'https://cdn.invalid/x.js'")
must_fail("relative image file", page.replace("<h1>", '<img src="figure1.png" alt="a figure"><h1>'), "fetches 'figure1.png'")
must_fail("external stylesheet link", page.replace(head_end, '<link rel="stylesheet" href="https://fonts.invalid/a.css">' + head_end), "<link> fetches")
must_fail("css url()", page.replace("background: #ffffff;", "background: url(https://x.invalid/bg.png);"), "stylesheet fetches")
must_fail("css @import", page.replace("<style>", "<style>@import 'theme.css';"), "@import")
must_fail("iframe", page.replace("<h1>", '<iframe srcdoc="hi"></iframe><h1>'), "<iframe> embeds")
must_fail("image without alt", page.replace("<h1>", '<img src="data:image/png;base64,AAAA"><h1>'), "<img> has no alt text")
must_fail("svg without a name", page.replace("<title>Sunlight is a mix of every colour</title>", ""), "<svg> needs role")
must_fail("svg without role", page.replace('<svg role="img" viewBox="0 0 400 160" width="100%">\n    <title>Air', '<svg viewBox="0 0 400 160" width="100%">\n    <title>Air'), "<svg> needs role")
must_fail("over the word budget", page.replace("<h1>Why is the sky blue?</h1>", "<h1>Why is the sky blue?</h1><p>" + "word " * 200 + "</p>"), "budget is 250")
must_fail("too many pictures", page.replace("<h1>", '<img src="data:image/png;base64,AAAA" alt="x">' * 4 + "<h1>"), "pictures; want 1-6")
must_fail("no pictures", c.re.sub(r"<svg.*?</svg>", "", page, flags=c.re.S), "0 pictures")
must_fail("no leaves-out section", page.replace('id="leaves-out"', 'id="more"'), "what this leaves out")
must_fail("claim without a source", page.replace('class="claim" data-src="nasa">Sunlight', 'class="claim">Sunlight'), "has no data-src")
must_fail("claim citing an unknown source", page.replace('data-src="nasa hyperphysics"', 'data-src="nasa wiki"'), "cites 'wiki'")
must_fail("source never cited", page.replace("</ol>", '<li id="extra"><a href="https://extra.invalid">Extra</a></li></ol>'), "'extra' is never cited")
must_fail("inline style url()", page.replace("<figure>", '<figure style="background: url(https://bg.invalid/a.png)">', 1), "stylesheet fetches")
must_fail("no claims marked", page.replace('class="claim" ', ''), "no factual sentence")
must_fail("no lang", page.replace('<html lang="en">', "<html>"), "no lang")
must_fail("no title", page.replace("<title>Why is the sky blue?</title>", ""), "no <title>")
print("all checks passed")
ELI5_TRYIT
python3 -B tryit_checks.py
```

**Expect:**

- **Invariants:** the sample page passes with `words 110 | pictures 3 | claims 4 | sources 2`.
  Twenty broken copies of it each fail with the named problem: an external script, a relative
  image file, an external stylesheet, CSS `url()` and `@import`, an inline style fetching an
  image, an iframe, an image without alt text, an SVG without a name or without `role`, too many
  words, too many or no pictures, no leaves-out section, a claim with no source, a claim citing
  an unknown source, a source never cited, no claims at all, no `lang` and no `<title>`.
- **Observed (2026-12-14, Python 3.14.6):** the output below.

```text
ok   sample page passes: {'words': 110, 'pictures': 3, 'claims': 4, 'sources': 2}
ok   external script fails: fetches 'https://cdn.invalid/x.js'
…
ok   no title fails: no <title>
all checks passed
```

Each of 21 single-check mutations of the checker makes this block fail (tested on
2026-12-14).

## Limits

- The checker cannot judge accuracy, tone or whether a picture is clear. Those rest on Steps 1–3
  and on the author reading the page.
- `class="claim"` marks what the author says is factual; an unmarked factual sentence passes the
  checker. Mark every sentence that states a fact.
- The word count splits on whitespace, so very long words count as one.
- Colour contrast is not checked here; use `graphical-abstract`'s palette audit on the colours
  the pictures use.
