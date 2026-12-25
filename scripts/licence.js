// The licence half of scripts/validate.js: which licences this registry permits, how an SPDX
// expression naming them is read, what a skill's shipped LICENSE.txt has to contain, and how a
// copyright line is read off it.
//
// Separate from validate.js for one reason. validate.js scans the whole tree and exits during
// import, so nothing can put a single input through these rules without running a full
// validation — and these are the rules a reviewer has to trust most, because §8 is what the PR
// body cites as the reason the shipped notices can be believed. scripts/licence-selftest.js puts
// the whole VALID population through them (every notice this registry ships, plus the canonical
// SPDX text of all eight permitted licences, plus the holder spellings and expressions that have
// to keep working) and then the tampered notices they must refuse.

// Every skill's frontmatter licence must be one we can positively identify as permissive,
// original or adapted. An unrecognised value is rejected rather than assumed benign. This
// checks the licence on the text; the access test on the tool is judgement — see AGENTS.md.
export const LICENCES = [
  'MIT', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0', 'CC-BY-4.0', 'CC0-1.0', 'ISC', 'Unlicense',
];

// SPDX identifiers are case-insensitive. A trailing `+` ("this version or later") widens one
// licence rather than naming a second, so it does not change which licence's terms apply and is
// folded away here. It is stripped by the PARSER, which accepts at most one, and not by this
// function: `MIT++` used to lose one `+` here and one there and arrive as a `mit` nobody had
// validated, which crashed §8 on the phrase table.
export const licenceId = (lic) => String(lic).trim().toLowerCase();

export const licencePermitted = (lic) => LICENCES.some((l) => l.toLowerCase() === licenceId(lic));

// An SPDX identifier's own grammar (`idstring`): letters, digits, `.` and `-`. Checked before
// anything indexes a table with it, so `%` is a parse failure rather than a branch nobody read.
const IDSTRING = /^[A-Za-z0-9.-]+$/;

// `WITH <exception>` narrows or widens the licence named, in terms nobody in this repository has
// read. The vocabulary is therefore closed and add-only, exactly like NOTICE_LICENCE_LABEL in
// validate.js: an exception that is not in here is REFUSED with its own message, not discarded.
// Discarding is what happened before — `MIT WITH Not-An-SPDX-Exception` and
// `MIT WITH AdditionRef-Local-Terms` both passed on the MIT text alone, with the half that
// changes the terms dropped before both the allowlist and the notice check. Empty on purpose:
// no skill in the registry names an exception, and the first one to need it should arrive with
// somebody having read it.
const SPDX_EXCEPTIONS = new Set([]);

// How deep an expression may nest. `MIT` inside 5000 parentheses is well-formed SPDX and used to
// overflow the stack with an uncaught RangeError, which is a crash rather than a verdict; nothing
// a skill can legitimately declare goes past a handful.
const MAX_DEPTH = 32;

// How many alternatives §8 will enumerate to check a notice against. A 24-conjunct expression has
// 2^24 of them, and materialising those is the other half of the same crash. §3b's gate and §7a's
// stanza pairing do NOT enumerate — they answer their questions on the parse tree — so this cap
// only bounds the one question that genuinely needs each alternative's licence list. Over the
// cap is a REPORTED refusal, never a pass: 128 alternatives (seven `(MIT OR BSD-2-Clause)`
// conjuncts) is fine, which the previous cap of 64 refused as "malformed SPDX".
export const MAX_ALTERNATIVES = 256;

// SPDX expression semantics, parsed rather than split. `AND` binds tighter than `OR`, and
// parentheses override both, so `GPL-3.0-only AND (MIT OR BSD-2-Clause)` offers two ways to
// receive the material and BOTH carry the GPL conjunct — it is not redistributable here under
// either. An earlier version stripped parentheses before splitting on OR, which turned that
// expression into a bare `BSD-2-Clause` branch, dropped the GPL, and passed. An audit reproduced
// it against this tree. A character-level rewrite cannot be reasoned about; a grammar can, so
// this is the grammar:
//
//     or-expr  := and-expr ( OR and-expr )*
//     and-expr := term ( AND term )*
//     term     := <idstring> [ '+' ] [ WITH <idstring> ] | '(' or-expr ')'
//
// Returned as a TREE — `{or: [...]}`, `{and: [...]}`, `{id}` — rather than as the list of
// alternatives it denotes. Both questions the gate asks ("is any alternative fully permitted",
// "does some fully permitted alternative name this licence") are answered on the tree in one
// pass, so an expression whose alternatives would not fit in memory still gets a verdict.
// null means the expression is not well-formed SPDX, which is REFUSED rather than guessed at —
// guessing a branch is exactly the defect above. `GPL-3.0-only OR ()` is such a refusal: an
// empty group is a syntax error, not a free pass. So is `MIT++`, `MIT OR %`, and any `WITH`
// whose exception is not in SPDX_EXCEPTIONS.
export const spdxTree = (expr) => {
  const toks = String(expr).match(/\(|\)|[^\s()]+/g) ?? [];
  let i = 0;
  let overflow = false;
  const peek = () => toks[i];
  const isWord = (t, w) => t !== undefined && t.toLowerCase() === w;
  const isOperator = (t) => isWord(t, 'and') || isWord(t, 'or') || isWord(t, 'with');

  const parseOr = (depth) => {
    if (depth > MAX_DEPTH) { overflow = true; return null; }
    const first = parseAnd(depth);
    if (first === null) return null;
    const alts = [first];
    while (isWord(peek(), 'or')) {
      i += 1;
      const right = parseAnd(depth);
      if (right === null) return null;
      alts.push(right);
    }
    return alts.length === 1 ? alts[0] : { or: alts };
  };
  const parseAnd = (depth) => {
    const first = parseTerm(depth);
    if (first === null) return null;
    const terms = [first];
    while (isWord(peek(), 'and')) {
      i += 1;
      const right = parseTerm(depth);
      if (right === null) return null;
      terms.push(right);
    }
    return terms.length === 1 ? terms[0] : { and: terms };
  };
  const parseTerm = (depth) => {
    const t = peek();
    if (t === undefined) return null;
    if (t === '(') {
      i += 1;
      const inner = parseOr(depth + 1);
      if (inner === null || peek() !== ')') return null;
      i += 1;
      return inner;
    }
    if (t === ')' || isOperator(t)) return null;   // an operator where a licence belongs
    i += 1;
    // The identifier, with at most ONE trailing `+`. Validated here, as a whole, before anything
    // downstream treats it as a name: `MIT++` is not an SPDX identifier and does not become one
    // by having a `+` removed.
    const plus = t.endsWith('+');
    const bare = plus ? t.slice(0, -1) : t;
    if (!IDSTRING.test(bare)) return null;
    if (isWord(peek(), 'with')) {
      i += 1;
      const exception = peek();
      if (exception === undefined || exception === '(' || exception === ')' || isOperator(exception)) return null;
      if (!IDSTRING.test(exception) || !SPDX_EXCEPTIONS.has(exception)) return null;
      i += 1;
      // A second WITH is a syntax error, and falls out of this: the loop above has moved past the
      // exception, so another `WITH` is trailing junk and fails the `i !== toks.length` test.
    }
    return { id: licenceId(bare) };
  };

  const tree = parseOr(0);
  if (tree === null || overflow || i !== toks.length) return null;   // trailing junk is a failure
  return tree;
};

// Does SOME alternative of the expression name only permitted licences? Answered on the tree, so
// no alternative is materialised: an OR is satisfied by either side, an AND needs both. That is
// the same predicate as "the disjunctive normal form has a fully permitted conjunction", because
// AND distributes over OR — and unlike the DNF it cannot run out of memory.
const treeAnyPermitted = (node) => {
  if (node.id !== undefined) return licencePermitted(node.id);
  if (node.or) return node.or.some(treeAnyPermitted);
  return node.and.every(treeAnyPermitted);
};

// Does some FULLY PERMITTED alternative name `want`? §7a asks this of a NOTICE stanza's label,
// and asking it of the flattened expression instead let a label pass that appeared only in a
// branch §3b rejects: `MIT OR (CC-BY-4.0 AND GPL-3.0-only)` paired with a `CC-BY-4.0` stanza,
// whose only CC-BY alternative carries the GPL and is not redistributable here at all.
//
// An AND is satisfied when one conjunct supplies `want` and EVERY conjunct is permitted; an OR
// when either side is. Written this way rather than over the alternatives for the same reason as
// above.
const treePermittedWith = (node, want) => {
  if (node.id !== undefined) return licencePermitted(node.id) && node.id === want;
  if (node.or) return node.or.some((n) => treePermittedWith(n, want));
  return node.and.some((n) => treePermittedWith(n, want)) && node.and.every(treeAnyPermitted);
};

// The alternatives themselves, for the one caller that needs each one's licence LIST: §8, which
// checks the notice against every licence in an alternative. Returns null when the expression
// cannot be read OR when it denotes more alternatives than MAX_ALTERNATIVES, which is a refusal
// with a message and not a pass.
const treeAlternatives = (node) => {
  if (node.id !== undefined) return [[node.id]];
  if (node.or) {
    const out = [];
    for (const child of node.or) {
      const alts = treeAlternatives(child);
      if (alts === null) return null;
      out.push(...alts);
      if (out.length > MAX_ALTERNATIVES) return null;
    }
    return out;
  }
  let out = [[]];
  for (const child of node.and) {
    const alts = treeAlternatives(child);
    if (alts === null) return null;
    const merged = [];
    for (const a of out) for (const b of alts) merged.push([...a, ...b]);
    if (merged.length > MAX_ALTERNATIVES) return null;
    out = merged;
  }
  return out;
};

// Is any alternative of `expr` fully permitted? null expression -> false, because an expression
// that cannot be parsed is reported separately and says nothing about permission.
export const anyPermittedAlternative = (expr) => {
  const tree = spdxTree(expr);
  return tree !== null && treeAnyPermitted(tree);
};

// Does a fully permitted alternative of `expr` name the licence `want`? Used by §7a.
export const permittedAlternativeWith = (expr, want) => {
  const tree = spdxTree(expr);
  return tree !== null && treePermittedWith(tree, licenceId(want));
};

// Every alternative the repository permits: each a conjunction of permitted licence ids.
// null when the expression could not be parsed OR has more alternatives than §8 will enumerate;
// [] when it parsed and no alternative qualifies. One function serves §3b's gate and §8's notice
// check, so the two cannot disagree about which licence governs.
export const permittedAlternatives = (expr) => {
  const tree = spdxTree(expr);
  if (tree === null) return null;
  const alts = treeAlternatives(tree);
  if (alts === null) return null;
  return alts.filter((ids) => ids.length && ids.every(licencePermitted));
};
// The name §3b and §8 have always used for it.
export const permittedBranches = permittedAlternatives;

// An expression with no identifier at all (`license:` empty) does not parse here; the empty
// case is reported as "license is required" at §3b, before this is consulted. Answered on the
// tree, so a wide-but-valid expression is permitted rather than refused for its width.
export const licenceAcceptable = (expr) => anyPermittedAlternative(expr);

// --------------------------------------------------------------------------------------------
// What §8 looks for in the LICENSE.txt a skill ships.
// --------------------------------------------------------------------------------------------
//
// `requires` is the licence's OPERATIVE text — the grant, the conditions, the disclaimer — not a
// title, because a title is a label anybody can type and the obligation is to pass on the terms.
// An audit passed the previous one-marker check with a two-line file reading "MIT License" /
// "Copyright (c)", and passed an NVIDIA notice with the whole Apache text deleted; the same check
// FAILED a complete MIT notice whose heading had been removed. The passages here are therefore
// taken from the body and the heading is not among them.
//
// EACH PASSAGE IS ONE COMPLETE OPERATIVE SECTION, MATCHED AS ONE CONTIGUOUS RUN. That is the
// whole point of this round. Before it, a licence was a list of short phrases matched
// INDEPENDENTLY and anywhere in the file, so the gap between two of them accepted anything at
// all: an audit inserted "FOR NONCOMMERCIAL ACADEMIC USE ONLY, and no rights are granted to any
// commercial entity" into the middle of the MIT grant, between "obtaining a copy" and "in the
// Software without restriction", deleted the entire limitation-of-liability sentence, and
// `node scripts/validate.js` exited 0 on a notice forbidding the use this registry is sold for.
// A check whose stated purpose is to confirm the shipped notice carries the operative terms, and
// which passes a notice that revokes them, is worse than no check at all.
//
// So a passage is the licence's own wording end to end, and the only places where a notice may
// differ from it are the named slots below — one per spot where real upstream files genuinely
// vary, each bounded. Insert a word anywhere else inside a passage and the run no longer matches;
// delete a clause and it no longer matches either.
//
// Matched against normalised text (see normaliseNotice), because these files are hard-wrapped at
// whatever width the upstream chose, and because the same licence is published with straight or
// curly quotes, hyphens or en-dashes, `license` or `licence`, and `COPYRIGHT HOLDERS` or
// `COPYRIGHT HOLDER`. None of those is a different licence.
//
// `refuses` separates licences whose operative text is a superset of another's. Contiguous
// matching already does most of that work — BSD-3-Clause's clause 3 sits between BSD-2-Clause's
// condition 2 and its disclaimer, so a BSD-3 text cannot contain BSD-2's run — and the entry is
// kept because it is the statement, in the table, of a property a reader should not have to
// derive from the passage shapes, and because its message names what is wrong rather than
// reporting an absent passage.
//
// The passages are COPIES of the canonical SPDX text in .github/fixtures/licence-text/, not
// transcriptions of it, and scripts/licence-selftest.js re-checks every one of them against that
// fixture. A passage that drifted from the licence it claims to be would otherwise show up only
// as a notice that cannot pass.

// The only text a notice may vary from a passage, and the only text a passage will accept that
// is not the licence's own. Each is a spot where real upstream files differ, written as an
// explicit alternation wherever the variants are known, so that a slot is a named exception and
// not a wildcard somebody can post a sentence through.
const SLOTS = {
  // BSD-3-Clause clause 3 names whoever may not be used to endorse. SPDX writes "the copyright
  // holder"; upstreams write their own name. Bounded to one sentence's worth, and the previous
  // check allowed exactly this much.
  'named-party': '[^.]{0,80}?',
  // ISC's disclaimer names the disclaiming party twice, and real ISC files write it either way.
  'disclaiming-party': '(?:the authors? disclaims?|isc disclaims?)',
  'liable-party': '(?:the authors?|isc)',
};

// Fold away everything that is typography rather than terms, so a passage can be matched as one
// contiguous run against a file that was wrapped, re-quoted or spelled differently upstream.
//
// WHAT IT FOLDS, and nothing else: line endings, all whitespace, the Unicode quote and dash
// characters, repeated dashes (Creative Commons' plain-text distribution writes `--` where SPDX
// writes an en-dash), case, `licence`/`license` in every form, and `copyright holders` against
// `copyright holder`. The last two are on the brief of known upstream variants; the rest are
// invisible to a reader.
//
// It does NOT fold anything that changes an obligation. A notice that says "noncommercial" still
// says it after this runs.
export const normaliseNotice = (s) => String(s)
  .replace(/\r\n?/g, '\n')
  .replace(/[‘’‚‛]/g, "'")
  .replace(/[“”„‟]/g, '"')
  .replace(/[‐-―−]/g, '-')
  .replace(/-{2,}/g, '-')
  .replace(/\s+/g, ' ')
  .toLowerCase()
  .replace(/licen[cs]e/g, 'license')
  .replace(/copyright holders/g, 'copyright holder')
  .trim();

// Line endings only, for the callers that still need the lines: the holder check reads a notice
// line by line, and NOTICE's stanza, list and credit lines are all read that way. A `\r` left at
// the end of every line voided both — JavaScript's `.` does not match a carriage return, so a
// NOTICE converted to CRLF by one contributor on Windows lost all eight stanza labels and all
// nineteen holder credits at once, and a CRLF LICENSE.txt lost its holder line.
normaliseNotice.lines = (s) => String(s).replace(/\r\n?/g, '\n');

// Compile one operative passage into the regex that matches it as a single contiguous run of
// normalised text. The passage is normalised the same way the file is, every regex metacharacter
// in it is escaped, and only the named slots survive as patterns.
const passage = (canonical) => {
  const parts = normaliseNotice(canonical).split(/(\{\{[a-z-]+\}\})/);
  const src = parts.map((part) => {
    const slot = /^\{\{([a-z-]+)\}\}$/.exec(part);
    if (!slot) return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = SLOTS[slot[1]];
    if (!pattern) throw new Error(`licence.js: passage names the slot {{${slot[1]}}}, which SLOTS does not define`);
    return pattern;
  }).join('');
  return new RegExp(src);
};

// WHERE a passage stopped matching, for the failure message. A passage is the licence's whole
// grant or whole disclaimer, so "this passage is absent" on its own tells a contributor almost
// nothing — and a check whose failures cannot be acted on is a check somebody loosens. This
// binary-searches the passage's word prefix for the longest one the file still carries, and
// returns the words either side of that point. Diagnostic only: it runs after a verdict and can
// never change one.
export const passageDivergence = (passageText, text) => {
  const words = normaliseNotice(passageText).split(' ');
  const matches = (k) => passage(words.slice(0, k).join(' ')).test(text);
  if (matches(words.length)) return { words: words.length, of: words.length, context: '' };
  if (!matches(1)) return { words: 0, of: words.length, context: words.slice(0, 10).join(' ') };
  let lo = 1;
  let hi = words.length;                              // lo matches, hi does not
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (matches(mid)) lo = mid; else hi = mid;
  }
  return { words: lo, of: words.length, context: words.slice(Math.max(0, lo - 8), lo + 4).join(' ') };
};

const LICENCE_PASSAGES = {
  'mit': {
    // MIT: the grant, the permission-notice condition and the disclaimer — the whole body of the
    // licence below its title and copyright line.
    requires: [
      `
      Permission is hereby granted, free of charge, to any person obtaining a copy of this software
      and associated documentation files (the "Software"), to deal in the Software without
      restriction, including without limitation the rights to use, copy, modify, merge, publish,
      distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
      Software is furnished to do so, subject to the following conditions: The above copyright notice
      and this permission notice shall be included in all copies or substantial portions of the
      Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED,
      INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE
      AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
      DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
      OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
      `,
    ],
  },
  'bsd-2-clause': {
    // BSD-2-Clause: the lead-in, both numbered conditions and the disclaimer, in one run: clause 3
    // of BSD-3-Clause cannot be spliced between condition 2 and the disclaimer without breaking
    // it.
    requires: [
      `
      Redistribution and use in source and binary forms, with or without modification, are permitted
      provided that the following conditions are met: 1. Redistributions of source code must retain
      the above copyright notice, this list of conditions and the following disclaimer. 2.
      Redistributions in binary form must reproduce the above copyright notice, this list of
      conditions and the following disclaimer in the documentation and/or other materials provided
      with the distribution. THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS
      IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES
      OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE
      COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL,
      EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE
      GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND
      ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE
      OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
      POSSIBILITY OF SUCH DAMAGE.
      `,
    ],
    refuses: [[
      `Neither the name of {{named-party}} nor the names of its contributors may be used to endorse or
       promote products`,
      'that is BSD-3-Clause: it carries the non-endorsement clause BSD-2-Clause does not',
    ]],
  },
  'bsd-3-clause': {
    // BSD-3-Clause: the lead-in, all three numbered conditions and the disclaimer. Clause 3 names
    // an organisation, which every upstream fills in differently, so that one name is a slot.
    requires: [
      `
      Redistribution and use in source and binary forms, with or without modification, are permitted
      provided that the following conditions are met: 1. Redistributions of source code must retain
      the above copyright notice, this list of conditions and the following disclaimer. 2.
      Redistributions in binary form must reproduce the above copyright notice, this list of
      conditions and the following disclaimer in the documentation and/or other materials provided
      with the distribution. 3. Neither the name of {{named-party}} nor the names of its contributors
      may be used to endorse or promote products derived from this software without specific prior
      written permission. THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
      AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF
      MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE
      COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL,
      EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE
      GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND
      ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE
      OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
      POSSIBILITY OF SUCH DAMAGE.
      `,
    ],
  },
  'apache-2.0': {
    // Apache-2.0: TERMS AND CONDITIONS through END OF TERMS AND CONDITIONS — definitions, both
    // grants, the redistribution conditions, the disclaimer and the limitation of liability. The
    // APPENDIX is deliberately outside it: a project that ships Apache-2.0 without the "how to
    // apply" boilerplate still ships Apache-2.0.
    requires: [
      `
      TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION 1. Definitions. "License" shall
      mean the terms and conditions for use, reproduction, and distribution as defined by Sections 1
      through 9 of this document. "Licensor" shall mean the copyright owner or entity authorized by
      the copyright owner that is granting the License. "Legal Entity" shall mean the union of the
      acting entity and all other entities that control, are controlled by, or are under common
      control with that entity. For the purposes of this definition, "control" means (i) the power,
      direct or indirect, to cause the direction or management of such entity, whether by contract or
      otherwise, or (ii) ownership of fifty percent (50%) or more of the outstanding shares, or (iii)
      beneficial ownership of such entity. "You" (or "Your") shall mean an individual or Legal Entity
      exercising permissions granted by this License. "Source" form shall mean the preferred form for
      making modifications, including but not limited to software source code, documentation source,
      and configuration files. "Object" form shall mean any form resulting from mechanical
      transformation or translation of a Source form, including but not limited to compiled object
      code, generated documentation, and conversions to other media types. "Work" shall mean the work
      of authorship, whether in Source or Object form, made available under the License, as indicated
      by a copyright notice that is included in or attached to the work (an example is provided in the
      Appendix below). "Derivative Works" shall mean any work, whether in Source or Object form, that
      is based on (or derived from) the Work and for which the editorial revisions, annotations,
      elaborations, or other modifications represent, as a whole, an original work of authorship. For
      the purposes of this License, Derivative Works shall not include works that remain separable
      from, or merely link (or bind by name) to the interfaces of, the Work and Derivative Works
      thereof. "Contribution" shall mean any work of authorship, including the original version of the
      Work and any modifications or additions to that Work or Derivative Works thereof, that is
      intentionally submitted to Licensor for inclusion in the Work by the copyright owner or by an
      individual or Legal Entity authorized to submit on behalf of the copyright owner. For the
      purposes of this definition, "submitted" means any form of electronic, verbal, or written
      communication sent to the Licensor or its representatives, including but not limited to
      communication on electronic mailing lists, source code control systems, and issue tracking
      systems that are managed by, or on behalf of, the Licensor for the purpose of discussing and
      improving the Work, but excluding communication that is conspicuously marked or otherwise
      designated in writing by the copyright owner as "Not a Contribution." "Contributor" shall mean
      Licensor and any individual or Legal Entity on behalf of whom a Contribution has been received
      by Licensor and subsequently incorporated within the Work. 2. Grant of Copyright License.
      Subject to the terms and conditions of this License, each Contributor hereby grants to You a
      perpetual, worldwide, non-exclusive, no-charge, royalty-free, irrevocable copyright license to
      reproduce, prepare Derivative Works of, publicly display, publicly perform, sublicense, and
      distribute the Work and such Derivative Works in Source or Object form. 3. Grant of Patent
      License. Subject to the terms and conditions of this License, each Contributor hereby grants to
      You a perpetual, worldwide, non-exclusive, no-charge, royalty-free, irrevocable (except as
      stated in this section) patent license to make, have made, use, offer to sell, sell, import, and
      otherwise transfer the Work, where such license applies only to those patent claims licensable
      by such Contributor that are necessarily infringed by their Contribution(s) alone or by
      combination of their Contribution(s) with the Work to which such Contribution(s) was submitted.
      If You institute patent litigation against any entity (including a cross-claim or counterclaim
      in a lawsuit) alleging that the Work or a Contribution incorporated within the Work constitutes
      direct or contributory patent infringement, then any patent licenses granted to You under this
      License for that Work shall terminate as of the date such litigation is filed. 4.
      Redistribution. You may reproduce and distribute copies of the Work or Derivative Works thereof
      in any medium, with or without modifications, and in Source or Object form, provided that You
      meet the following conditions: (a) You must give any other recipients of the Work or Derivative
      Works a copy of this License; and (b) You must cause any modified files to carry prominent
      notices stating that You changed the files; and (c) You must retain, in the Source form of any
      Derivative Works that You distribute, all copyright, patent, trademark, and attribution notices
      from the Source form of the Work, excluding those notices that do not pertain to any part of the
      Derivative Works; and (d) If the Work includes a "NOTICE" text file as part of its distribution,
      then any Derivative Works that You distribute must include a readable copy of the attribution
      notices contained within such NOTICE file, excluding those notices that do not pertain to any
      part of the Derivative Works, in at least one of the following places: within a NOTICE text file
      distributed as part of the Derivative Works; within the Source form or documentation, if
      provided along with the Derivative Works; or, within a display generated by the Derivative
      Works, if and wherever such third-party notices normally appear. The contents of the NOTICE file
      are for informational purposes only and do not modify the License. You may add Your own
      attribution notices within Derivative Works that You distribute, alongside or as an addendum to
      the NOTICE text from the Work, provided that such additional attribution notices cannot be
      construed as modifying the License. You may add Your own copyright statement to Your
      modifications and may provide additional or different license terms and conditions for use,
      reproduction, or distribution of Your modifications, or for any such Derivative Works as a
      whole, provided Your use, reproduction, and distribution of the Work otherwise complies with the
      conditions stated in this License. 5. Submission of Contributions. Unless You explicitly state
      otherwise, any Contribution intentionally submitted for inclusion in the Work by You to the
      Licensor shall be under the terms and conditions of this License, without any additional terms
      or conditions. Notwithstanding the above, nothing herein shall supersede or modify the terms of
      any separate license agreement you may have executed with Licensor regarding such Contributions.
      6. Trademarks. This License does not grant permission to use the trade names, trademarks,
      service marks, or product names of the Licensor, except as required for reasonable and customary
      use in describing the origin of the Work and reproducing the content of the NOTICE file. 7.
      Disclaimer of Warranty. Unless required by applicable law or agreed to in writing, Licensor
      provides the Work (and each Contributor provides its Contributions) on an "AS IS" BASIS, WITHOUT
      WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied, including, without limitation,
      any warranties or conditions of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A
      PARTICULAR PURPOSE. You are solely responsible for determining the appropriateness of using or
      redistributing the Work and assume any risks associated with Your exercise of permissions under
      this License. 8. Limitation of Liability. In no event and under no legal theory, whether in tort
      (including negligence), contract, or otherwise, unless required by applicable law (such as
      deliberate and grossly negligent acts) or agreed to in writing, shall any Contributor be liable
      to You for damages, including any direct, indirect, special, incidental, or consequential
      damages of any character arising as a result of this License or out of the use or inability to
      use the Work (including but not limited to damages for loss of goodwill, work stoppage, computer
      failure or malfunction, or any and all other commercial damages or losses), even if such
      Contributor has been advised of the possibility of such damages. 9. Accepting Warranty or
      Additional Liability. While redistributing the Work or Derivative Works thereof, You may choose
      to offer, and charge a fee for, acceptance of support, warranty, indemnity, or other liability
      obligations and/or rights consistent with this License. However, in accepting such obligations,
      You may act only on Your own behalf and on Your sole responsibility, not on behalf of any other
      Contributor, and only if You agree to indemnify, defend, and hold each Contributor harmless for
      any liability incurred by, or claims asserted against, such Contributor by reason of your
      accepting any such warranty or additional liability. END OF TERMS AND CONDITIONS
      `,
    ],
  },
  'cc-by-4.0': {
    // CC-BY-4.0: four runs rather than one, because the plain-text distribution Creative Commons
    // publishes and SPDX's rendering of the same licence differ in their section headers and in
    // the lettering of §6. These four cover acceptance, the licence grant, the attribution
    // conditions, and the disclaimer with the limitation of liability, and every one of them is
    // verbatim in both renderings.
    requires: [
      `
      Creative Commons Attribution 4.0 International Public License By exercising the Licensed Rights
      (defined below), You accept and agree to be bound by the terms and conditions of this Creative
      Commons Attribution 4.0 International Public License ("Public License"). To the extent this
      Public License may be interpreted as a contract, You are granted the Licensed Rights in
      consideration of Your acceptance of these terms and conditions, and the Licensor grants You such
      rights in consideration of benefits the Licensor receives from making the Licensed Material
      available under these terms and conditions.
      `,
      `
      a. License grant. 1. Subject to the terms and conditions of this Public License, the Licensor
      hereby grants You a worldwide, royalty-free, non-sublicensable, non-exclusive, irrevocable
      license to exercise the Licensed Rights in the Licensed Material to: A. reproduce and Share the
      Licensed Material, in whole or in part; and B. produce, reproduce, and Share Adapted Material.
      2. Exceptions and Limitations. For the avoidance of doubt, where Exceptions and Limitations
      apply to Your use, this Public License does not apply, and You do not need to comply with its
      terms and conditions. 3. Term. The term of this Public License is specified in Section 6(a).
      `,
      `
      Your exercise of the Licensed Rights is expressly made subject to the following conditions. a.
      Attribution. 1. If You Share the Licensed Material (including in modified form), You must: A.
      retain the following if it is supplied by the Licensor with the Licensed Material: i.
      identification of the creator(s) of the Licensed Material and any others designated to receive
      attribution, in any reasonable manner requested by the Licensor (including by pseudonym if
      designated); ii. a copyright notice; iii. a notice that refers to this Public License; iv. a
      notice that refers to the disclaimer of warranties; v. a URI or hyperlink to the Licensed
      Material to the extent reasonably practicable; B. indicate if You modified the Licensed Material
      and retain an indication of any previous modifications; and C. indicate the Licensed Material is
      licensed under this Public License, and include the text of, or the URI or hyperlink to, this
      Public License. 2. You may satisfy the conditions in Section 3(a)(1) in any reasonable manner
      based on the medium, means, and context in which You Share the Licensed Material. For example,
      it may be reasonable to satisfy the conditions by providing a URI or hyperlink to a resource
      that includes the required information. 3. If requested by the Licensor, You must remove any of
      the information required by Section 3(a)(1)(A) to the extent reasonably practicable. 4. If You
      Share Adapted Material You produce, the Adapter's License You apply must not prevent recipients
      of the Adapted Material from complying with this Public License.
      `,
      `
      a. Unless otherwise separately undertaken by the Licensor, to the extent possible, the Licensor
      offers the Licensed Material as-is and as-available, and makes no representations or warranties
      of any kind concerning the Licensed Material, whether express, implied, statutory, or other.
      This includes, without limitation, warranties of title, merchantability, fitness for a
      particular purpose, non-infringement, absence of latent or other defects, accuracy, or the
      presence or absence of errors, whether or not known or discoverable. Where disclaimers of
      warranties are not allowed in full or in part, this disclaimer may not apply to You. b. To the
      extent possible, in no event will the Licensor be liable to You on any legal theory (including,
      without limitation, negligence) or otherwise for any direct, special, indirect, incidental,
      consequential, punitive, exemplary, or other losses, costs, expenses, or damages arising out of
      this Public License or use of the Licensed Material, even if the Licensor has been advised of
      the possibility of such losses, costs, expenses, or damages. Where a limitation of liability is
      not allowed in full or in part, this limitation may not apply to You. c. The disclaimer of
      warranties and limitation of liability provided above shall be interpreted in a manner that, to
      the extent possible, most closely approximates an absolute disclaimer and waiver of all
      liability.
      `,
    ],
  },
  'cc0-1.0': {
    // CC0-1.0: the whole dedication: the statement of purpose, the copyright-and-related-rights
    // waiver, the public-licence fallback and the limitations.
    requires: [
      `
      Creative Commons Legal Code CC0 1.0 Universal CREATIVE COMMONS CORPORATION IS NOT A LAW FIRM AND
      DOES NOT PROVIDE LEGAL SERVICES. DISTRIBUTION OF THIS DOCUMENT DOES NOT CREATE AN
      ATTORNEY-CLIENT RELATIONSHIP. CREATIVE COMMONS PROVIDES THIS INFORMATION ON AN "AS-IS" BASIS.
      CREATIVE COMMONS MAKES NO WARRANTIES REGARDING THE USE OF THIS DOCUMENT OR THE INFORMATION OR
      WORKS PROVIDED HEREUNDER, AND DISCLAIMS LIABILITY FOR DAMAGES RESULTING FROM THE USE OF THIS
      DOCUMENT OR THE INFORMATION OR WORKS PROVIDED HEREUNDER. Statement of Purpose The laws of most
      jurisdictions throughout the world automatically confer exclusive Copyright and Related Rights
      (defined below) upon the creator and subsequent owner(s) (each and all, an "owner") of an
      original work of authorship and/or a database (each, a "Work"). Certain owners wish to
      permanently relinquish those rights to a Work for the purpose of contributing to a commons of
      creative, cultural and scientific works ("Commons") that the public can reliably and without
      fear of later claims of infringement build upon, modify, incorporate in other works, reuse and
      redistribute as freely as possible in any form whatsoever and for any purposes, including
      without limitation commercial purposes. These owners may contribute to the Commons to promote
      the ideal of a free culture and the further production of creative, cultural and scientific
      works, or to gain reputation or greater distribution for their Work in part through the use and
      efforts of others. For these and/or other purposes and motivations, and without any expectation
      of additional consideration or compensation, the person associating CC0 with a Work (the
      "Affirmer"), to the extent that he or she is an owner of Copyright and Related Rights in the
      Work, voluntarily elects to apply CC0 to the Work and publicly distribute the Work under its
      terms, with knowledge of his or her Copyright and Related Rights in the Work and the meaning and
      intended legal effect of CC0 on those rights. 1. Copyright and Related Rights. A Work made
      available under CC0 may be protected by copyright and related or neighboring rights ("Copyright
      and Related Rights"). Copyright and Related Rights include, but are not limited to, the
      following: i. the right to reproduce, adapt, distribute, perform, display, communicate, and
      translate a Work; ii. moral rights retained by the original author(s) and/or performer(s); iii.
      publicity and privacy rights pertaining to a person's image or likeness depicted in a Work; iv.
      rights protecting against unfair competition in regards to a Work, subject to the limitations in
      paragraph 4(a), below; v. rights protecting the extraction, dissemination, use and reuse of data
      in a Work; vi. database rights (such as those arising under Directive 96/9/EC of the European
      Parliament and of the Council of 11 March 1996 on the legal protection of databases, and under
      any national implementation thereof, including any amended or successor version of such
      directive); and vii. other similar, equivalent or corresponding rights throughout the world
      based on applicable law or treaty, and any national implementations thereof. 2. Waiver. To the
      greatest extent permitted by, but not in contravention of, applicable law, Affirmer hereby
      overtly, fully, permanently, irrevocably and unconditionally waives, abandons, and surrenders
      all of Affirmer's Copyright and Related Rights and associated claims and causes of action,
      whether now known or unknown (including existing as well as future claims and causes of action),
      in the Work (i) in all territories worldwide, (ii) for the maximum duration provided by
      applicable law or treaty (including future time extensions), (iii) in any current or future
      medium and for any number of copies, and (iv) for any purpose whatsoever, including without
      limitation commercial, advertising or promotional purposes (the "Waiver"). Affirmer makes the
      Waiver for the benefit of each member of the public at large and to the detriment of Affirmer's
      heirs and successors, fully intending that such Waiver shall not be subject to revocation,
      rescission, cancellation, termination, or any other legal or equitable action to disrupt the
      quiet enjoyment of the Work by the public as contemplated by Affirmer's express Statement of
      Purpose. 3. Public License Fallback. Should any part of the Waiver for any reason be judged
      legally invalid or ineffective under applicable law, then the Waiver shall be preserved to the
      maximum extent permitted taking into account Affirmer's express Statement of Purpose. In
      addition, to the extent the Waiver is so judged Affirmer hereby grants to each affected person a
      royalty-free, non transferable, non sublicensable, non exclusive, irrevocable and unconditional
      license to exercise Affirmer's Copyright and Related Rights in the Work (i) in all territories
      worldwide, (ii) for the maximum duration provided by applicable law or treaty (including future
      time extensions), (iii) in any current or future medium and for any number of copies, and (iv)
      for any purpose whatsoever, including without limitation commercial, advertising or promotional
      purposes (the "License"). The License shall be deemed effective as of the date CC0 was applied
      by Affirmer to the Work. Should any part of the License for any reason be judged legally invalid
      or ineffective under applicable law, such partial invalidity or ineffectiveness shall not
      invalidate the remainder of the License, and in such case Affirmer hereby affirms that he or she
      will not (i) exercise any of his or her remaining Copyright and Related Rights in the Work or
      (ii) assert any associated claims and causes of action with respect to the Work, in either case
      contrary to Affirmer's express Statement of Purpose. 4. Limitations and Disclaimers. a. No
      trademark or patent rights held by Affirmer are waived, abandoned, surrendered, licensed or
      otherwise affected by this document. b. Affirmer offers the Work as-is and makes no
      representations or warranties of any kind concerning the Work, express, implied, statutory or
      otherwise, including without limitation warranties of title, merchantability, fitness for a
      particular purpose, non infringement, or the absence of latent or other defects, accuracy, or
      the present or absence of errors, whether or not discoverable, all to the greatest extent
      permissible under applicable law. c. Affirmer disclaims responsibility for clearing rights of
      other persons that may apply to the Work or any use thereof, including without limitation any
      person's Copyright and Related Rights in the Work. Further, Affirmer disclaims responsibility
      for obtaining any necessary consents, permissions or other rights required for any use of the
      Work. d. Affirmer understands and acknowledges that Creative Commons is not a party to this
      document and has no duty or obligation with respect to this CC0 or use of the Work.
      `,
    ],
  },
  'isc': {
    // ISC: the grant and the disclaimer. The disclaimer names the disclaiming party twice and real
    // ISC files write it either "THE AUTHOR" or "ISC", so those two spots are slots.
    requires: [
      `
      Permission to use, copy, modify, and/or distribute this software for any purpose with or without
      fee is hereby granted, provided that the above copyright notice and this permission notice
      appear in all copies. THE SOFTWARE IS PROVIDED "AS IS" AND {{disclaiming-party}} ALL WARRANTIES
      WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN
      NO EVENT SHALL {{liable-party}} BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL
      DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
      ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH
      THE USE OR PERFORMANCE OF THIS SOFTWARE.
      `,
    ],
  },
  'unlicense': {
    // Unlicense: the whole dedication: the release, the grant, the copyright dedication and the
    // disclaimer.
    requires: [
      `
      This is free and unencumbered software released into the public domain. Anyone is free to copy,
      modify, publish, use, compile, sell, or distribute this software, either in source code form or
      as a compiled binary, for any purpose, commercial or non-commercial, and by any means. In
      jurisdictions that recognize copyright laws, the author or authors of this software dedicate any
      and all copyright interest in the software to the public domain. We make this dedication for the
      benefit of the public at large and to the detriment of our heirs and successors. We intend this
      dedication to be an overt act of relinquishment in perpetuity of all present and future rights
      to this software under copyright law. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY
      KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
      FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS BE LIABLE
      FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE,
      ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
      SOFTWARE. For more information, please refer to <http://unlicense.org/>
      `,
    ],
  },
};

// Compiled once, at load, so a malformed passage or an undefined slot is a loud failure on the
// next run rather than a licence that quietly cannot be matched.
export const LICENCE_TEXT = Object.fromEntries(
  Object.entries(LICENCE_PASSAGES).map(([id, spec]) => [id, {
    requires: spec.requires.map((text) => ({ re: passage(text), text: normaliseNotice(text) })),
    refuses: (spec.refuses ?? []).map(([text, why]) => [passage(text), why]),
  }]),
);

// CC0 and the Unlicense waive copyright rather than reserving it, so their texts carry no
// holder line and §8 must not demand one. Every other permitted licence names its holder
// inside the text, which is the whole reason the notice has to be the upstream's own file
// and not a template.
export const NO_COPYRIGHT_HOLDER = new Set(['cc0-1.0', 'unlicense']);

// The phrase table is keyed off LICENCES, and a licence added to one and not the other
// would make §8 either crash or wave the skill through. Checked here, at load, so the gap
// is a loud failure on the next run rather than a silent exemption for one skill.
for (const l of LICENCES) {
  if (!LICENCE_TEXT[l.toLowerCase()]?.requires?.length) {
    throw new Error(`licence.js: LICENCES names ${l} but LICENCE_TEXT has no required passages `
                  + 'for it — add them, or §8 cannot check a skill carrying that licence');
  }
}

// Which of a licence's required passages the text is missing, and which disqualifying passage it
// carries. `text` is already normalised by normaliseNotice.
//
// `unknown` is the answer for a licence this table has nothing on file for. It is REPORTED rather
// than thrown: §8 indexes this table with an id that came out of a frontmatter expression, and
// the crash this round fixed was exactly that index missing. The load check above means it
// cannot happen for a permitted licence, which is the only kind §8 asks about — so if it ever
// fires, the right outcome is a failing skill with a message, not a stack trace over 230 of them.
export const licenceTextGaps = (id, text) => {
  const spec = LICENCE_TEXT[id];
  if (!spec) return { unknown: true, missing: [], wrong: [] };
  const missing = spec.requires.filter(({ re }) => !re.test(text));
  const wrong = spec.refuses.filter(([re]) => re.test(text));
  return { unknown: false, missing, wrong };
};

// `Copyright (c) 2024, Pachter Lab` -> `Pachter Lab`. A year is required, which is what makes
// this an attribution line rather than prose: MIT's own "The above copyright notice" sentence
// and Apache's "subject to copyright" both mention the word and neither names a holder.
// "All rights reserved" is a sentence upstreams append after the name, not part of it.
//
// The year may be open-ended (`2013--`, `2013-`, `2013–`), which is how several projects write
// "since 2013": scikit-bio's own LICENSE reads `Copyright (c) 2013--, scikit-bio development
// team.`, and before this round that spelling parsed as a holder named `--, scikit-bio
// development team.` and would have failed its own cross-check.
const COPYRIGHT_LINE = (() => {
  const YEAR = String.raw`\d{4}(?:[ \t]*[-–—]+[ \t]*(?:\d{4}|present)?)?`;
  return new RegExp(`^[ \\t]*Copyright\\b[ \\t]*(?:\\([cC]\\)|©)?[ \\t]*`
                  + `(?:${YEAR}|\\[yyyy\\]|<year>)[ \\t]*,?[ \\t]*(.*)$`);
})();
export const copyrightHolder = (line) => {
  const m = COPYRIGHT_LINE.exec(line);
  if (!m) return null;
  const holder = m[1].replace(/[.,]?\s*All rights reserved\.?\s*$/i, '').trim();
  return holder || null;
};
export const holderKey = (s) => s.toLowerCase().replace(/\s+/g, ' ').replace(/[.,;]+$/, '').trim();

// An UNFILLED template is not a holder. Apache-2.0's APPENDIX carries
// `Copyright [yyyy] [name of copyright owner]` as boilerplate showing how to apply the licence,
// and four of the notices this registry ships reproduce the appendix verbatim and correctly. The
// comment above this check used to claim that line "is not a holder and must not pass for one";
// it did pass for one, so a notice whose ONLY copyright line was that template read as naming
// somebody, and the mismatch surfaced as "attributes copyright to [name of copyright owner]"
// rather than as the missing holder line it is.
//
// The test is the bracket, because that is what every licence template uses and what no real
// holder does: `[name of copyright owner]`, `<copyright holders>`, `<owner>`, `[fullname]`.
export const isPlaceholderHolder = (holder) => /^(?:[[<][^\]>]*[\]>][ \t]*)+$/.test(String(holder).trim());
