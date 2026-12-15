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

The idea comes from Anthropic's community `eli5` skill
(https://github.com/anthropics/claude-plugins-community/blob/main/eli5/skills/eli5/SKILL.md,
Apache-2.0), whose whole instruction is "Explain like I'm someone who knows nothing about this
topic, using a HTML artifact with big pictures and few words", as described by Thariq (@trq212,
21 August 2026, https://x.com/trq212/status/2090884854590382515). That one sentence is quoted
here with attribution; nothing else is adapted. The workflow, the accuracy rules and the checker
on this page are original.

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
  meaningful `alt` text, because a screen reader reads that instead of the picture. Keep picture
  titles as labels ("Picture 2: blue light bouncing around the sky"); if a title states a fact,
  that fact needs a source like any other claim.
- **Words:** at most about 250 visible words outside the sources list. Large type (around 1.5rem)
  and short lines.
- **Colour:** dark text on a light background, and never colour alone to carry meaning. For the
  pictures' palette, `graphical-abstract`'s contrast and colour-vision checks apply unchanged.
- **Claims:** wrap each factual sentence in an element with `class="claim"` and
  `data-src="<id> [<id>…]"` naming its sources.
- **What this leaves out:** a section with `id="leaves-out"`, last before the sources, with a
  heading and at least one paragraph or list.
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

The checker is a lint for common problems, not a security or accuracy guarantee: it cannot
tell whether an explanation is true, and a determined page can load things it does not spot. It
fails the page if:

- **an external reference appears:** any `http:`, `https:` or `//` URL in an attribute or in
  `<style>` or `<script>` text, except a link the reader clicks (`<a href>`, anything inside
  `#sources`, `<link rel="canonical">`); or a resource attribute (`src`, `srcset`, `href` on
  anything but a link, `poster`, `data`) or a CSS `url()` that points at a file instead of a
  `data:` URL or `#fragment`; or an `<iframe>`, `<object>` or `<embed>`. Inline `data:` URLs are
  removed before the scan, so a base64 payload containing `//` is not mistaken for a link, and
  `srcset` is split by its own grammar;
- an `<img>` has no `src` or no non-blank `alt`, or an `<svg>` lacks `role="img"` or a
  non-blank `<title>` or `aria-label`;
- it has fewer than 1 or more than 6 pictures, or more than 250 visible words. Pictures and
  words inside `<template>` are not counted; nor are words inside `#sources`, pictures, `hidden`
  elements, `<script>` and `<style>`, or text generated by CSS. Words are counted on the joined
  text, so `<span>W</span>ord` is one word;
- `#leaves-out` is missing, has no heading, has fewer than 8 visible words in paragraphs or
  lists, or comes after `#sources`;
- no sentence is marked as a claim (a factual SVG `<title>` can carry `class="claim"` too), a
  claim is empty or has no `data-src`, a claim cites an id
  missing from `#sources`, a source id is used twice or has no link, or a source is never cited;
- `<html>` has no `lang`, or `<head>` has no `<title>`.

Write it once (the block refuses to overwrite an existing file):

```bash
(set -o noclobber; cat > eli5_check.py <<'ELI5_CHECK'
"""Lint an eli5 page: one HTML file a newcomer can read offline.

Checks only what can be checked mechanically. It is a lint for common
problems, not a security or accuracy guarantee: whether the explanation is
true at its stated level is the author's job. Exit 0 and print "ok" when
every check passes; exit 1 and list the problems otherwise.
"""
import re
import sys
from html.parser import HTMLParser

WORD_BUDGET = 250
PICTURE_MIN, PICTURE_MAX = 1, 6
LEAVES_OUT_MIN_WORDS = 8
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link",
        "meta", "source", "track", "wbr"}
URL = re.compile(r"(?:https?:)?//", re.I)              # an absolute or protocol-relative URL
CSS_URL = re.compile(r"url\(\s*['\"]?\s*(?!data:|#)[^'\")\s]", re.I)
RESOURCE = {"src", "poster", "data", "background", "href", "xlink:href"}
SKIP_TEXT = {"script", "style", "template", "svg"}      # never counted as visible words
HEADINGS = {"h1", "h2", "h3", "h4", "h5", "h6"}
INLINE = {"a", "abbr", "b", "bdi", "bdo", "cite", "code", "data", "dfn", "em", "i", "kbd",
          "mark", "q", "s", "samp", "small", "span", "strong", "sub", "sup", "time", "u", "var"}
CSS_DATA = re.compile(r"url\(\s*['\"]?\s*data:[^)]*\)", re.I)


def srcset_urls(value):
    """URLs in a srcset, per its grammar: a URL runs to whitespace, candidates split at commas."""
    urls, i, n = [], 0, len(value)
    while i < n:
        while i < n and (value[i].isspace() or value[i] == ","):
            i += 1
        j = i
        while j < n and not value[j].isspace():
            j += 1
        if j > i:
            url = value[i:j]
            if url.endswith(","):
                urls.append(url.rstrip(","))
                i = j
                continue
            urls.append(url)
        i = j
        while i < n and value[i] != ",":
            i += 1
    return urls


def without_data(attr, value):
    """The value with inline data: URLs removed, so their payloads are never scanned."""
    if attr in ("srcset", "imagesrcset"):
        return " ".join(u for u in srcset_urls(value) if not u.startswith("data:"))
    if value.strip().lower().startswith("data:"):
        return ""
    return CSS_DATA.sub("", value)
BLOCKS = {"p", "ul", "ol", "li"}


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []                 # open elements: (tag, attrs)
        self.problems = []
        self.lang = None
        self.title = ""
        self.text = []                  # visible text outside #sources, joined later
        self.pictures = 0
        self.order = []                 # ids of #leaves-out / #sources in document order
        self.sources = {}               # id -> has a link
        self.cited = []
        self.claims = []                # per claim: accumulated visible text
        self.leaves = {"heading": "", "body": ""}
        self.svg_title = []             # per open top-level <svg>: title text

    # -- where are we? ------------------------------------------------------
    def _inside(self, pred):
        return any(pred(t, a) for t, a in self.stack)

    def _in_section(self, sid):
        return self._inside(lambda t, a: a.get("id") == sid)

    def _invisible(self):
        return self._inside(lambda t, a: t in SKIP_TEXT or "hidden" in a)

    def _fetch_problem(self, tag, attr, value):
        self.problems.append(f"<{tag} {attr}> loads {value.strip()[:60]!r}")

    # -- parser callbacks ---------------------------------------------------
    def handle_starttag(self, tag, attrs):
        a = {k: (v or "") for k, v in attrs}
        in_sources = self._in_section("sources")
        if tag == "html":
            self.lang = a.get("lang", "").strip() or None
        # Rule 1: no absolute URL in any attribute, except a link a reader clicks.
        for k, v in a.items():
            clickable = (tag == "a" and k == "href") or in_sources or (
                tag == "link" and k == "href" and a.get("rel", "").lower() == "canonical")
            if not clickable and URL.search(without_data(k, v)):
                self._fetch_problem(tag, k, v)
        # Rule 2: resource attributes must be inline (data:) or a fragment.
        for k in RESOURCE & a.keys():
            if (tag == "a" and k == "href") or (tag == "link" and a.get("rel", "").lower() == "canonical"):
                continue
            v = a[k].strip()
            if v and not (v.startswith("data:") or v.startswith("#")) and not URL.search(v):
                self._fetch_problem(tag, k, v)
        for k in ("srcset", "imagesrcset"):
            if k in a:
                for u in srcset_urls(a[k]):
                    if u and not u.startswith("data:") and not URL.search(u):
                        self._fetch_problem(tag, k, u)
        if "style" in a and CSS_URL.search(a["style"]):
            self._fetch_problem(tag, "style", a["style"])
        if tag in ("iframe", "object", "embed", "frame"):
            self.problems.append(f"<{tag}> embeds another document")
        # Pictures.
        in_template = self._inside(lambda t, _: t == "template")
        if tag == "img" and not in_template and not self._inside(lambda t, _: t == "svg"):
            if not a.get("src", "").strip():
                self.problems.append("<img> has no src")
            else:
                self.pictures += 1
            if not a.get("alt", "").strip():
                self.problems.append("<img> has no alt text")
        if tag == "svg" and not self._inside(lambda t, _: t == "svg"):
            if not in_template:
                self.pictures += 1
            self.svg_title.append(a.get("aria-label", "").strip())
            if a.get("role") != "img":
                self.problems.append('<svg> has no role="img"')
        # Sections, sources and claims.
        if a.get("id") in ("leaves-out", "sources"):
            self.order.append(a["id"])
        if in_sources and tag == "li" and "id" in a:
            if a["id"] in self.sources:
                self.problems.append(f"source id {a['id']!r} is used twice")
            self.sources[a["id"]] = False
        if in_sources and tag == "a" and a.get("href", "").strip():
            owner = next((x.get("id") for t, x in reversed(self.stack) if t == "li"), None)
            if owner in self.sources:
                self.sources[owner] = True
        if "claim" in a.get("class", "").split():
            refs = a.get("data-src", "").split()
            if not refs:
                self.problems.append("a claim has no data-src")
            self.cited.extend(refs)
            a["_claim"] = len(self.claims)
            self.claims.append("")
        if tag not in INLINE:
            self.text.append(" ")
        if tag not in VOID:
            self.stack.append((tag, a))

    def handle_endtag(self, tag):
        if tag not in INLINE:
            self.text.append(" ")
        if tag in VOID or not any(t == tag for t, _ in self.stack):
            return
        while self.stack:
            t, a = self.stack.pop()
            if t == "svg" and not self._inside(lambda t2, _: t2 == "svg"):
                if not self.svg_title.pop():
                    self.problems.append("<svg> has no <title> or aria-label")
            if t == tag:
                break

    def handle_data(self, data):
        text = data.strip()
        top, top_a = self.stack[-1] if self.stack else (None, {})
        if top in ("script", "style"):
            if URL.search(CSS_DATA.sub("", data)):
                self.problems.append(f"<{top}> text contains a URL")
            elif top == "style" and CSS_URL.search(data):
                self.problems.append("<style> text loads a file through url()")
            return
        if top == "title" and len(self.stack) >= 2 and self.stack[-2][0] == "head":
            self.title += text
        in_svg_title = top == "title" and len(self.stack) >= 2 and self.stack[-2][0] == "svg"
        if in_svg_title and self.svg_title:
            self.svg_title[-1] += text
        hidden = self._inside(lambda t, a: t == "template" or "hidden" in a)
        if in_svg_title and not hidden:          # an SVG title can itself be a sourced claim
            for t, a in self.stack:
                if "_claim" in a:
                    self.claims[a["_claim"]] += text
        if not text or self._invisible():
            if not self._invisible() and not self._in_section("sources"):
                self.text.append(data)
            return
        if self._inside(lambda t, _: t == "head"):
            return
        for t, a in self.stack:
            if "_claim" in a:
                self.claims[a["_claim"]] += text
        if self._in_section("leaves-out"):
            if self._inside(lambda t, _: t in HEADINGS):
                self.leaves["heading"] += text
            elif self._inside(lambda t, _: t in BLOCKS):
                self.leaves["body"] += " " + text
        if not self._in_section("sources"):
            self.text.append(data)


def check(text, word_budget=WORD_BUDGET):
    p = Page()
    p.feed(text)
    p.close()
    out = list(p.problems)
    p.words = len("".join(p.text).split())
    for sid in ("leaves-out", "sources"):
        if p.order.count(sid) > 1:
            out.append(f"#{sid} appears more than once")
    if not p.lang:
        out.append("<html> has no lang attribute")
    if not p.title:
        out.append("<head> has no <title>")
    if not PICTURE_MIN <= p.pictures <= PICTURE_MAX:
        out.append(f"{p.pictures} pictures; want {PICTURE_MIN}-{PICTURE_MAX}")
    if p.words > word_budget:
        out.append(f"{p.words} words; budget is {word_budget}")
    if "leaves-out" not in p.order:
        out.append("no #leaves-out section")
    else:
        if not p.leaves["heading"]:
            out.append("#leaves-out has no heading")
        if len(p.leaves["body"].split()) < LEAVES_OUT_MIN_WORDS:
            out.append(f"#leaves-out needs a visible paragraph or list of at least {LEAVES_OUT_MIN_WORDS} words")
        if "sources" in p.order and p.order.index("leaves-out") > p.order.index("sources"):
            out.append("#leaves-out must come before #sources")
    if not p.claims:
        out.append('no sentence is marked class="claim"')
    if any(not c.strip() for c in p.claims):
        out.append("a claim is empty")
    if not p.sources:
        out.append("#sources has no <li id=...> entries")
    for sid, linked in p.sources.items():
        if not linked:
            out.append(f"source {sid!r} has no link")
    for ref in p.cited:
        if ref not in p.sources:
            out.append(f"claim cites {ref!r}, which is not in #sources")
    for sid in sorted(set(p.sources) - set(p.cited)):
        out.append(f"source {sid!r} is never cited")
    return out, {"words": p.words, "pictures": p.pictures, "claims": len(p.claims),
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
(http://hyperphysics.phy-astr.gsu.edu/hbase/atmos/blusky.html). Both were read on 2026-12-14,
and each sentence says no more than its source: NASA, that the longer path at sunset scatters
even more blue light; HyperPhysics, that clouds' large droplets scatter all colours about
equally and that the glare near the sun is almost white when a lot of particulate material is
present. The picture titles are labels, not claims. Nothing is fetched when the block runs, so
`datasets: []`.

**Run:**

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > eli5_check.py <<'ELI5_CHECK'
"""Lint an eli5 page: one HTML file a newcomer can read offline.

Checks only what can be checked mechanically. It is a lint for common
problems, not a security or accuracy guarantee: whether the explanation is
true at its stated level is the author's job. Exit 0 and print "ok" when
every check passes; exit 1 and list the problems otherwise.
"""
import re
import sys
from html.parser import HTMLParser

WORD_BUDGET = 250
PICTURE_MIN, PICTURE_MAX = 1, 6
LEAVES_OUT_MIN_WORDS = 8
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link",
        "meta", "source", "track", "wbr"}
URL = re.compile(r"(?:https?:)?//", re.I)              # an absolute or protocol-relative URL
CSS_URL = re.compile(r"url\(\s*['\"]?\s*(?!data:|#)[^'\")\s]", re.I)
RESOURCE = {"src", "poster", "data", "background", "href", "xlink:href"}
SKIP_TEXT = {"script", "style", "template", "svg"}      # never counted as visible words
HEADINGS = {"h1", "h2", "h3", "h4", "h5", "h6"}
INLINE = {"a", "abbr", "b", "bdi", "bdo", "cite", "code", "data", "dfn", "em", "i", "kbd",
          "mark", "q", "s", "samp", "small", "span", "strong", "sub", "sup", "time", "u", "var"}
CSS_DATA = re.compile(r"url\(\s*['\"]?\s*data:[^)]*\)", re.I)


def srcset_urls(value):
    """URLs in a srcset, per its grammar: a URL runs to whitespace, candidates split at commas."""
    urls, i, n = [], 0, len(value)
    while i < n:
        while i < n and (value[i].isspace() or value[i] == ","):
            i += 1
        j = i
        while j < n and not value[j].isspace():
            j += 1
        if j > i:
            url = value[i:j]
            if url.endswith(","):
                urls.append(url.rstrip(","))
                i = j
                continue
            urls.append(url)
        i = j
        while i < n and value[i] != ",":
            i += 1
    return urls


def without_data(attr, value):
    """The value with inline data: URLs removed, so their payloads are never scanned."""
    if attr in ("srcset", "imagesrcset"):
        return " ".join(u for u in srcset_urls(value) if not u.startswith("data:"))
    if value.strip().lower().startswith("data:"):
        return ""
    return CSS_DATA.sub("", value)
BLOCKS = {"p", "ul", "ol", "li"}


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []                 # open elements: (tag, attrs)
        self.problems = []
        self.lang = None
        self.title = ""
        self.text = []                  # visible text outside #sources, joined later
        self.pictures = 0
        self.order = []                 # ids of #leaves-out / #sources in document order
        self.sources = {}               # id -> has a link
        self.cited = []
        self.claims = []                # per claim: accumulated visible text
        self.leaves = {"heading": "", "body": ""}
        self.svg_title = []             # per open top-level <svg>: title text

    # -- where are we? ------------------------------------------------------
    def _inside(self, pred):
        return any(pred(t, a) for t, a in self.stack)

    def _in_section(self, sid):
        return self._inside(lambda t, a: a.get("id") == sid)

    def _invisible(self):
        return self._inside(lambda t, a: t in SKIP_TEXT or "hidden" in a)

    def _fetch_problem(self, tag, attr, value):
        self.problems.append(f"<{tag} {attr}> loads {value.strip()[:60]!r}")

    # -- parser callbacks ---------------------------------------------------
    def handle_starttag(self, tag, attrs):
        a = {k: (v or "") for k, v in attrs}
        in_sources = self._in_section("sources")
        if tag == "html":
            self.lang = a.get("lang", "").strip() or None
        # Rule 1: no absolute URL in any attribute, except a link a reader clicks.
        for k, v in a.items():
            clickable = (tag == "a" and k == "href") or in_sources or (
                tag == "link" and k == "href" and a.get("rel", "").lower() == "canonical")
            if not clickable and URL.search(without_data(k, v)):
                self._fetch_problem(tag, k, v)
        # Rule 2: resource attributes must be inline (data:) or a fragment.
        for k in RESOURCE & a.keys():
            if (tag == "a" and k == "href") or (tag == "link" and a.get("rel", "").lower() == "canonical"):
                continue
            v = a[k].strip()
            if v and not (v.startswith("data:") or v.startswith("#")) and not URL.search(v):
                self._fetch_problem(tag, k, v)
        for k in ("srcset", "imagesrcset"):
            if k in a:
                for u in srcset_urls(a[k]):
                    if u and not u.startswith("data:") and not URL.search(u):
                        self._fetch_problem(tag, k, u)
        if "style" in a and CSS_URL.search(a["style"]):
            self._fetch_problem(tag, "style", a["style"])
        if tag in ("iframe", "object", "embed", "frame"):
            self.problems.append(f"<{tag}> embeds another document")
        # Pictures.
        in_template = self._inside(lambda t, _: t == "template")
        if tag == "img" and not in_template and not self._inside(lambda t, _: t == "svg"):
            if not a.get("src", "").strip():
                self.problems.append("<img> has no src")
            else:
                self.pictures += 1
            if not a.get("alt", "").strip():
                self.problems.append("<img> has no alt text")
        if tag == "svg" and not self._inside(lambda t, _: t == "svg"):
            if not in_template:
                self.pictures += 1
            self.svg_title.append(a.get("aria-label", "").strip())
            if a.get("role") != "img":
                self.problems.append('<svg> has no role="img"')
        # Sections, sources and claims.
        if a.get("id") in ("leaves-out", "sources"):
            self.order.append(a["id"])
        if in_sources and tag == "li" and "id" in a:
            if a["id"] in self.sources:
                self.problems.append(f"source id {a['id']!r} is used twice")
            self.sources[a["id"]] = False
        if in_sources and tag == "a" and a.get("href", "").strip():
            owner = next((x.get("id") for t, x in reversed(self.stack) if t == "li"), None)
            if owner in self.sources:
                self.sources[owner] = True
        if "claim" in a.get("class", "").split():
            refs = a.get("data-src", "").split()
            if not refs:
                self.problems.append("a claim has no data-src")
            self.cited.extend(refs)
            a["_claim"] = len(self.claims)
            self.claims.append("")
        if tag not in INLINE:
            self.text.append(" ")
        if tag not in VOID:
            self.stack.append((tag, a))

    def handle_endtag(self, tag):
        if tag not in INLINE:
            self.text.append(" ")
        if tag in VOID or not any(t == tag for t, _ in self.stack):
            return
        while self.stack:
            t, a = self.stack.pop()
            if t == "svg" and not self._inside(lambda t2, _: t2 == "svg"):
                if not self.svg_title.pop():
                    self.problems.append("<svg> has no <title> or aria-label")
            if t == tag:
                break

    def handle_data(self, data):
        text = data.strip()
        top, top_a = self.stack[-1] if self.stack else (None, {})
        if top in ("script", "style"):
            if URL.search(CSS_DATA.sub("", data)):
                self.problems.append(f"<{top}> text contains a URL")
            elif top == "style" and CSS_URL.search(data):
                self.problems.append("<style> text loads a file through url()")
            return
        if top == "title" and len(self.stack) >= 2 and self.stack[-2][0] == "head":
            self.title += text
        in_svg_title = top == "title" and len(self.stack) >= 2 and self.stack[-2][0] == "svg"
        if in_svg_title and self.svg_title:
            self.svg_title[-1] += text
        hidden = self._inside(lambda t, a: t == "template" or "hidden" in a)
        if in_svg_title and not hidden:          # an SVG title can itself be a sourced claim
            for t, a in self.stack:
                if "_claim" in a:
                    self.claims[a["_claim"]] += text
        if not text or self._invisible():
            if not self._invisible() and not self._in_section("sources"):
                self.text.append(data)
            return
        if self._inside(lambda t, _: t == "head"):
            return
        for t, a in self.stack:
            if "_claim" in a:
                self.claims[a["_claim"]] += text
        if self._in_section("leaves-out"):
            if self._inside(lambda t, _: t in HEADINGS):
                self.leaves["heading"] += text
            elif self._inside(lambda t, _: t in BLOCKS):
                self.leaves["body"] += " " + text
        if not self._in_section("sources"):
            self.text.append(data)


def check(text, word_budget=WORD_BUDGET):
    p = Page()
    p.feed(text)
    p.close()
    out = list(p.problems)
    p.words = len("".join(p.text).split())
    for sid in ("leaves-out", "sources"):
        if p.order.count(sid) > 1:
            out.append(f"#{sid} appears more than once")
    if not p.lang:
        out.append("<html> has no lang attribute")
    if not p.title:
        out.append("<head> has no <title>")
    if not PICTURE_MIN <= p.pictures <= PICTURE_MAX:
        out.append(f"{p.pictures} pictures; want {PICTURE_MIN}-{PICTURE_MAX}")
    if p.words > word_budget:
        out.append(f"{p.words} words; budget is {word_budget}")
    if "leaves-out" not in p.order:
        out.append("no #leaves-out section")
    else:
        if not p.leaves["heading"]:
            out.append("#leaves-out has no heading")
        if len(p.leaves["body"].split()) < LEAVES_OUT_MIN_WORDS:
            out.append(f"#leaves-out needs a visible paragraph or list of at least {LEAVES_OUT_MIN_WORDS} words")
        if "sources" in p.order and p.order.index("leaves-out") > p.order.index("sources"):
            out.append("#leaves-out must come before #sources")
    if not p.claims:
        out.append('no sentence is marked class="claim"')
    if any(not c.strip() for c in p.claims):
        out.append("a claim is empty")
    if not p.sources:
        out.append("#sources has no <li id=...> entries")
    for sid, linked in p.sources.items():
        if not linked:
            out.append(f"source {sid!r} has no link")
    for ref in p.cited:
        if ref not in p.sources:
            out.append(f"claim cites {ref!r}, which is not in #sources")
    for sid in sorted(set(p.sources) - set(p.cited)):
        out.append(f"source {sid!r} is never cited")
    return out, {"words": p.words, "pictures": p.pictures, "claims": len(p.claims),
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
    <title>Picture 1: sunlight and its colours</title>
    <circle cx="60" cy="80" r="40" fill="#f2c200"/>
    <rect x="140" y="40" width="40" height="80" fill="#c0392b"/>
    <rect x="190" y="40" width="40" height="80" fill="#27ae60"/>
    <rect x="240" y="40" width="40" height="80" fill="#2e6fd8"/>
  </svg>
  <figcaption><p class="claim" data-src="nasa">Sunlight looks white, but it is a mix of every colour.</p></figcaption>
</figure>

<figure>
  <svg role="img" viewBox="0 0 400 160" width="100%">
    <title>Picture 2: blue light bouncing around the sky</title>
    <line x1="20" y1="80" x2="380" y2="80" stroke="#c0392b" stroke-width="6"/>
    <polyline points="20,40 80,10 140,60 200,20 260,70 320,15 380,50" fill="none" stroke="#2e6fd8" stroke-width="6"/>
  </svg>
  <figcaption><p class="claim" data-src="nasa hyperphysics">Tiny bits of air bounce blue light around the sky much more than red light. So blue reaches your eyes from every direction.</p></figcaption>
</figure>

<figure>
  <svg role="img" viewBox="0 0 400 160" width="100%">
    <title>Picture 3: the sun low in the sky at sunset</title>
    <circle cx="380" cy="140" r="30" fill="#e67e22"/>
    <line x1="20" y1="140" x2="350" y2="140" stroke="#e67e22" stroke-width="6"/>
  </svg>
  <figcaption><p class="claim" data-src="nasa">At sunset the light travels through much more air. Even more of the blue is bounced away, so the reds and yellows pass straight through and the sun looks orange and red.</p></figcaption>
</figure>

<section id="leaves-out">
  <h2>What this leaves out</h2>
  <p class="claim" data-src="hyperphysics">Clouds look white because their water droplets are much bigger than air molecules and bounce every colour about equally. When there are a lot of dust or other particles in the air, the sky near the sun can look almost white too.</p>
  <p>This page also skips the rule for exactly how much more blue light is bounced than red.</p>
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
import re
import eli5_check as c

page = open("sample.html", encoding="utf-8").read()
problems, stats = c.check(page)
if problems:
    raise SystemExit(f"sample page should pass, got {problems}")
if stats != {"words": 134, "pictures": 3, "claims": 4, "sources": 2}:
    raise SystemExit(f"unexpected stats {stats}")
print("ok   sample page passes:", stats)

PNG = ("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4"
       "nGNgYGD4DwABBAEAwS2OUAAAAABJRU5ErkJggg==")
HEAD, H1 = "</head>", "<h1>"

def same(name, text, expect):
    """The page must produce exactly this set of problems: nothing missing, nothing extra."""
    probs, _ = c.check(text)
    if set(probs) != set(expect):
        raise SystemExit(f"{name}: expected {sorted(expect)}, got {sorted(probs)}")
    print(f"ok   {name}: {sorted(expect) or 'passes'}")

# Pages that must pass: inline images, srcset with data: URLs, a canonical link.
same("data: image in src", page.replace(H1, f'<img src="{PNG}" alt="a dot">' + H1), [])
same("data: images in srcset", page.replace(H1, f'<img src="{PNG}" srcset="{PNG} 1x, {PNG} 2x" alt="a dot">' + H1), [])
same("canonical link", page.replace(HEAD, '<link rel="canonical" href="https://lab.invalid/eli5/sky">' + HEAD), [])
same("hidden words not counted", page.replace(H1, "<p hidden>" + "word " * 300 + "</p>" + H1), [])

SLASHY = "data:image/png;base64,iVBORw0KGgo//8AAAA//9BBBB="
same("data: payload containing //", page.replace(H1, f'<img src="{SLASHY}" alt="a dot">' + H1), [])
same("css url(data:) containing //", page.replace("background: #ffffff;", f"background: #ffffff url({SLASHY});"), [])
same("factual svg title marked as a claim", page.replace("<title>Picture 1: sunlight and its colours</title>",
     '<title class="claim" data-src="nasa">Sunlight is a mix of every colour</title>'), [])
if c.check(page.replace("<title>Picture 1: sunlight and its colours</title>",
        '<title class="claim" data-src="nasa">Sunlight is a mix of every colour</title>'))[1]["claims"] != 5:
    raise SystemExit("an svg <title> claim should count as a fifth claim")
split = page.replace(H1, "<p>" + "<span>W</span>ord " * 100 + "</p>" + H1)
plain = page.replace(H1, "<p>" + "Word " * 100 + "</p>" + H1)
if not (c.check(split)[1]["words"] == c.check(plain)[1]["words"] == 234):
    raise SystemExit(f"inline tags inside a word must not split it: {c.check(split)[1]['words']} vs {c.check(plain)[1]['words']}")
same("inline tags inside words", split, [])
print("ok   <span>W</span>ord counts as one word: 234 words either way")

# Pages that must fail, each with exactly one problem.
same("external script", page.replace(HEAD, '<script src="https://cdn.invalid/x.js"></script>' + HEAD),
     ["<script src> loads 'https://cdn.invalid/x.js'"])
same("remote import in inline script", page.replace(HEAD, '<script type="module">import "https://cdn.invalid/m.js";</script>' + HEAD),
     ["<script> text contains a URL"])
same("relative image file", page.replace(H1, '<img src="figure1.png" alt="a figure">' + H1),
     ["<img src> loads 'figure1.png'"])
same("relative file in srcset", page.replace(H1, f'<img src="{PNG}" srcset="{PNG} 1x, big.png 2x" alt="a dot">' + H1),
     ["<img srcset> loads 'big.png'"])
same("srcset candidate after a bare comma", page.replace(H1, f'<img src="{PNG}" srcset="{PNG} 1x,figure.png 2x" alt="a dot">' + H1),
     ["<img srcset> loads 'figure.png'"])
same("pictures only inside <template>", re.sub(r"(<svg.*?</svg>)", r"<template>\1</template>", page, flags=re.S).replace(H1, f'<template><img src="{PNG}" alt="x"></template>' + H1),
     ["0 pictures; want 1-6"])
same("external stylesheet", page.replace(HEAD, '<link rel="stylesheet" href="https://fonts.invalid/a.css">' + HEAD),
     ["<link href> loads 'https://fonts.invalid/a.css'"])
same("meta refresh", page.replace(HEAD, '<meta http-equiv="refresh" content="0; url=https://elsewhere.invalid/">' + HEAD),
     ["<meta content> loads '0; url=https://elsewhere.invalid/'"])
same("preload imagesrcset", page.replace(HEAD, '<link rel="preload" as="image" imagesrcset="https://img.invalid/a.png 1x">' + HEAD),
     ["<link imagesrcset> loads 'https://img.invalid/a.png 1x'"])
same("svg image href", page.replace("<circle cx=\"60\"", '<image href="https://img.invalid/sun.png"/><circle cx="60"', 1),
     ["<image href> loads 'https://img.invalid/sun.png'"])
same("css url() in <style>", page.replace("background: #ffffff;", "background: url(https://x.invalid/bg.png);"),
     ["<style> text contains a URL"])
same("relative css url()", page.replace("background: #ffffff;", "background: url(bg.png);"),
     ["<style> text loads a file through url()"])
same("inline style url()", page.replace("<figure>", '<figure style="background: url(bg.png)">', 1),
     ["<figure style> loads 'background: url(bg.png)'"])
same("iframe", page.replace(H1, '<iframe srcdoc="hi"></iframe>' + H1), ["<iframe> embeds another document"])
same("image without alt", page.replace(H1, f'<img src="{PNG}">' + H1), ["<img> has no alt text"])
same("image with blank alt", page.replace(H1, f'<img src="{PNG}" alt="  ">' + H1), ["<img> has no alt text"])
same("image without src", page.replace(H1, '<img alt="a dot">' + H1), ["<img> has no src"])
same("svg without a title", page.replace("<title>Picture 1: sunlight and its colours</title>", ""),
     ["<svg> has no <title> or aria-label"])
same("svg with a blank title", page.replace("<title>Picture 1: sunlight and its colours</title>", "<title>   </title>"),
     ["<svg> has no <title> or aria-label"])
same("svg without role", page.replace('<svg role="img" viewBox="0 0 400 160" width="100%">\n    <title>Picture 2', '<svg viewBox="0 0 400 160" width="100%">\n    <title>Picture 2'),
     ['<svg> has no role="img"'])
same("over the word budget", page.replace(H1 + "Why", "<p>" + "word " * 200 + "</p>" + H1 + "Why"),
     ["334 words; budget is 250"])
same("too many pictures", page.replace(H1, f'<img src="{PNG}" alt="x">' * 4 + H1), ["7 pictures; want 1-6"])
same("no pictures", re.sub(r"<svg.*?</svg>", "", page, flags=re.S), ["0 pictures; want 1-6"])
same("no leaves-out section", page.replace('id="leaves-out"', 'id="more"'), ["no #leaves-out section"])
same("leaves-out with only a heading", re.sub(r'(<section id="leaves-out">\s*<h2>[^<]*</h2>).*?(</section>)', r"\1\2", page, flags=re.S),
     ["#leaves-out needs a visible paragraph or list of at least 8 words"])
same("leaves-out paragraph hidden", page.replace("<p>This page also skips", "<p hidden>This page also skips").replace('<p class="claim" data-src="hyperphysics">Clouds', '<p hidden class="claim" data-src="hyperphysics">Clouds'),
     ["#leaves-out needs a visible paragraph or list of at least 8 words", "a claim is empty"])
same("leaves-out without a heading", re.sub(r'(<section id="leaves-out">)\s*<h2>[^<]*</h2>', r"\1", page),
     ["#leaves-out has no heading"])
moved = page.replace(page[page.index('<section id="leaves-out">'):page.index('<section id="sources">')], "")
moved = moved.replace("</body>", page[page.index('<section id="leaves-out">'):page.index('<section id="sources">')] + "</body>")
same("leaves-out after sources", moved, ["#leaves-out must come before #sources"])
same("claim without a source", page.replace('class="claim" data-src="nasa">Sunlight', 'class="claim">Sunlight'),
     ["a claim has no data-src"])
same("empty claim", page.replace(H1, '<span class="claim" data-src="nasa"></span>' + H1), ["a claim is empty"])
same("claim citing an unknown source", page.replace('data-src="nasa hyperphysics"', 'data-src="nasa wiki"'),
     ["claim cites 'wiki', which is not in #sources"])
same("source never cited", page.replace("</ol>", '<li id="extra"><a href="https://extra.invalid">Extra</a></li></ol>'),
     ["source 'extra' is never cited"])
same("source without a link", page.replace('<li id="nasa"><a href="https://spaceplace.nasa.gov/blue-sky/">', '<li id="nasa"><a>'),
     ["source 'nasa' has no link"])
same("duplicate source id", page.replace("</ol>", '<li id="nasa"><a href="https://dup.invalid">Dup</a></li></ol>'),
     ["source id 'nasa' is used twice"])
same("no claims marked", page.replace('class="claim" ', ""), ['no sentence is marked class="claim"', "source 'hyperphysics' is never cited", "source 'nasa' is never cited"])
same("no lang", page.replace('<html lang="en">', "<html>"), ["<html> has no lang attribute"])
same("title only inside a template", page.replace("<title>Why is the sky blue?</title>", "<template><title>Why is the sky blue?</title></template>"),
     ["<head> has no <title>"])
print("all checks passed")
ELI5_TRYIT
python3 -B tryit_checks.py
```

**Expect:**

- **Invariants:** the sample page passes with `words 134 | pictures 3 | claims 4 | sources 2`,
  and so do eight variants that must pass:
  - an embedded `data:` PNG, and `data:` URLs in `srcset`;
  - a `data:` payload containing `//`, in an attribute and in CSS `url()`;
  - a canonical link;
  - 300 words in a `hidden` paragraph;
  - a factual SVG `<title>` marked as a claim, which counts as a fifth claim;
  - 100 words each split by an inline `<span>`, which count the same as plain text (234).

  Thirty-seven broken copies each return exactly the expected set of problems, nothing missing
  and nothing extra. They cover:
  - **external loads:** scripts, stylesheets, meta refresh, `imagesrcset`, SVG `<image href>`,
    a remote import in an inline script, URLs and relative `url()` in CSS;
  - **file references:** a relative file in `src` and in `srcset`, including a candidate after a
    bare comma;
  - **embedding:** an iframe;
  - **pictures:** pictures only inside `<template>`, images without `src` or with blank `alt`,
    SVGs with no or a blank title or no `role`, and the word and picture limits;
  - **leaves-out:** a section that is missing, has no heading, has only a heading, is hidden or
    comes after the sources;
  - **claims and sources:** empty or unsourced claims, and unknown, uncited, duplicate or
    linkless sources;
  - **document:** no `lang`, and a title that exists only inside a `<template>`.
- **Observed (2026-12-14, Python 3.14.6):** the output below.

```text
ok   sample page passes: {'words': 134, 'pictures': 3, 'claims': 4, 'sources': 2}
ok   data: image in src: passes
…
ok   title only inside a template: ['<head> has no <title>']
all checks passed
```

Each of 38 single-check mutations of the checker makes this block fail (tested on
2026-12-14).

## Limits

- The checker cannot judge accuracy, tone or whether a picture is clear. Those rest on Steps 1–3
  and on the author reading the page.
- The external-reference check is a lint, not a sandbox. It catches the common ways a page loads
  something (absolute URLs, file references in resource attributes and CSS `url()`), not every
  trick a hostile page could use, such as `@import` of a relative file or escaped CSS. Open the
  page offline to be sure.
- Known gaps in the structure checks: a `#sources` list nested inside `#leaves-out` lends it the
  words of its source labels; a source `id` reused elsewhere on the page, or a source link placed
  inside a `<template>`, is not detected; and a `<title>` is found only inside an explicit
  `<head>` element, so a page that omits the optional `<head>` tag is reported as having no
  title. Keep the page in the skeleton's shape.
- `class="claim"` marks what the author says is factual; an unmarked factual sentence passes the
  checker. Mark every sentence that states a fact.
- The word count splits on whitespace, so very long words count as one.
- Colour contrast is not checked here; use `graphical-abstract`'s palette audit on the colours
  the pictures use.
