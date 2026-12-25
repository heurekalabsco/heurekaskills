// The licence half of scripts/validate.js: which licences this registry permits, how an SPDX
// expression naming them is read, what a skill's shipped LICENSE.txt has to contain, and how a
// copyright line is read off it.
//
// Separate from validate.js for one reason. validate.js scans the whole tree and exits during
// import, so nothing can put a single input through these rules without running a full
// validation — and these are the rules a reviewer has to trust most, because §8 is what the PR
// body cites as the reason the shipped notices can be believed.
//
// Moved here verbatim. Nothing in this commit changes a verdict; scripts/licence-selftest.js,
// added alongside it, is the census of what these rules ACCEPT today.

// Every skill's frontmatter licence must be one we can positively identify as permissive,
// original or adapted. An unrecognised value is rejected rather than assumed benign. This
// checks the licence on the text; the access test on the tool is judgement — see AGENTS.md.
export const LICENCES = [
  'MIT', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0', 'CC-BY-4.0', 'CC0-1.0', 'ISC', 'Unlicense',
];

// SPDX identifiers are case-insensitive, and `+` and a `WITH` exception both narrow or widen
// one licence rather than naming a second, so neither changes which licence's terms apply.
export const licenceId = (lic) => lic.replace(/\+$/, '').trim().toLowerCase();

export const licencePermitted = (lic) => LICENCES.some((l) => l.toLowerCase() === licenceId(lic));

// SPDX expression semantics, parsed rather than split. `AND` binds tighter than `OR`, and
// parentheses override both, so `GPL-3.0-only AND (MIT OR BSD-2-Clause)` offers two ways to
// receive the material and BOTH carry the GPL conjunct — it is not redistributable here under
// either. The previous code stripped parentheses before splitting on OR, which turned that
// expression into a bare `BSD-2-Clause` branch, dropped the GPL, and passed. An audit
// reproduced it against this tree. A character-level rewrite cannot be reasoned about; a
// grammar can, so this is the grammar:
//
//     or-expr  := and-expr ( OR and-expr )*
//     and-expr := term ( AND term )*
//     term     := <id> [ '+' ] [ WITH <id> ] | '(' or-expr ')'
//
// Returned as disjunctive normal form: a list of alternatives, each a list of licence ids
// that ALL apply to that alternative. `A AND (B OR C)` is [[a,b],[a,c]]. null means the
// expression is not well-formed SPDX, which is REFUSED rather than guessed at — guessing a
// branch is exactly the defect above. `GPL-3.0-only OR ()` is such a refusal: an empty group
// is a syntax error, not a free pass.
export const MAX_ALTERNATIVES = 64;
export const spdxDnf = (expr) => {
  const toks = String(expr).match(/\(|\)|[^\s()]+/g) ?? [];
  let i = 0;
  const peek = () => toks[i];
  const isWord = (t, w) => t !== undefined && t.toLowerCase() === w;
  const isOperator = (t) => isWord(t, 'and') || isWord(t, 'or') || isWord(t, 'with');

  const parseOr = () => {
    let alts = parseAnd();
    if (alts === null) return null;
    while (isWord(peek(), 'or')) {
      i += 1;
      const right = parseAnd();
      if (right === null) return null;
      alts = alts.concat(right);
      if (alts.length > MAX_ALTERNATIVES) return null;
    }
    return alts;
  };
  const parseAnd = () => {
    let alts = parseTerm();
    if (alts === null) return null;
    while (isWord(peek(), 'and')) {
      i += 1;
      const right = parseTerm();
      if (right === null) return null;
      const merged = [];
      for (const a of alts) for (const b of right) merged.push([...a, ...b]);
      if (merged.length > MAX_ALTERNATIVES) return null;
      alts = merged;
    }
    return alts;
  };
  const parseTerm = () => {
    const t = peek();
    if (t === undefined) return null;
    if (t === '(') {
      i += 1;
      const inner = parseOr();
      if (inner === null || peek() !== ')') return null;
      i += 1;
      return inner;
    }
    if (t === ')' || isOperator(t)) return null;   // an operator where a licence belongs
    i += 1;
    const id = licenceId(t);
    if (isWord(peek(), 'with')) {
      i += 1;
      const exception = peek();
      if (exception === undefined || exception === '(' || exception === ')' || isOperator(exception)) return null;
      i += 1;                                      // the exception narrows `id`; `id` still governs
    }
    return [[id]];
  };

  const dnf = parseOr();
  if (dnf === null || i !== toks.length) return null;   // trailing junk is a parse failure
  return dnf;
};

// Every alternative the repository permits: each a conjunction of permitted licence ids.
// null when the expression could not be parsed, [] when it parsed and no alternative
// qualifies. One function serves both §3b's gate and §8's notice check, so the two cannot
// disagree about which licence governs.
export const permittedBranches = (expr) => {
  const dnf = spdxDnf(expr);
  if (dnf === null) return null;
  return dnf.filter((ids) => ids.length && ids.every(licencePermitted));
};

// An expression with no identifier at all (`license:` empty) does not parse here; the empty
// case is reported as "license is required" at §3b, before this is consulted.
export const licenceAcceptable = (expr) => {
  const branches = permittedBranches(expr);
  return branches !== null && branches.length > 0;
};

// What §8 looks for in the LICENSE.txt a skill ships. `requires` is the licence's OPERATIVE
// text — the grant, the conditions, the disclaimer — not a title, because a title is a label
// anybody can type and the obligation is to pass on the terms. An audit passed the previous
// one-marker check with a two-line file reading "MIT License" / "Copyright (c)", and passed
// an NVIDIA notice with the whole Apache text deleted; the same check FAILED a complete MIT
// notice whose heading had been removed. Phrases here are therefore taken from the body and
// the heading is not among them, so both of those verdicts invert.
//
// Phrases are matched against whitespace-collapsed text, because these texts are hard-wrapped
// at whatever width the upstream chose and every phrase below spans a line break somewhere.
//
// `refuses` separates licences whose operative text is a superset of another's: BSD-3-Clause
// is BSD-2-Clause plus the non-endorsement clause, so without it a skill declaring
// BSD-2-Clause would be satisfied by a BSD-3-Clause text that imposes a condition its
// frontmatter does not state. Checked against the canonical SPDX texts and, where the
// registry ships one, the shipped notice.
export const LICENCE_TEXT = {
  'mit': {
    requires: [
      /Permission is hereby granted, free of charge, to any person obtaining a copy/i,
      /in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicen[cs]e, and\/or sell/i,
      /The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software/i,
      /THE SOFTWARE IS PROVIDED .?AS IS.?, WITHOUT WARRANTY OF ANY KIND/i,
    ],
  },
  'bsd-2-clause': {
    requires: [
      /Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met/i,
      /Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer/i,
      /Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation/i,
      /THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS? AND CONTRIBUTORS .?AS IS.?/i,
    ],
    refuses: [[/Neither the name of .{0,80}? nor the names of its contributors may be used to endorse or promote products/i,
      'that is BSD-3-Clause: it carries the non-endorsement clause BSD-2-Clause does not']],
  },
  'bsd-3-clause': {
    requires: [
      /Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met/i,
      /Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer/i,
      /Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation/i,
      /Neither the name of .{0,80}? nor the names of its contributors may be used to endorse or promote products/i,
      /THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS? AND CONTRIBUTORS .?AS IS.?/i,
    ],
  },
  'apache-2.0': {
    requires: [
      /TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION/i,
      /Grant of Copyright License/i,
      /Grant of Patent License/i,
      /You must give any other recipients of the Work or Derivative Works a copy of this License/i,
      /Unless required by applicable law or agreed to in writing, Licensor provides the Work/i,
    ],
  },
  'cc-by-4.0': {
    requires: [
      /By exercising the Licensed Rights \(defined below\), You accept and agree to be bound by the terms and conditions of this Creative Commons Attribution 4\.0 International Public License/i,
      /Share means to provide material to the public by any means or process that requires permission under the Licensed Rights/i,
      /retain the following if it is supplied by the Licensor with the Licensed Material/i,
    ],
  },
  'cc0-1.0': {
    requires: [
      /CC0 1\.0 Universal/i,
      /Statement of Purpose/i,
      /Affirmer hereby overtly, fully, permanently, irrevocably and unconditionally waives/i,
    ],
  },
  'isc': {
    requires: [
      /Permission to use, copy, modify, and\/or distribute this software for any purpose with or without fee is hereby granted/i,
      /provided that the above copyright notice and this permission notice appear in all copies/i,
      /(?:THE AUTHOR|ISC) DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE/i,
    ],
  },
  'unlicense': {
    requires: [
      /This is free and unencumbered software released into the public domain/i,
      /Anyone is free to copy, modify, publish, use, compile, sell, or distribute this software/i,
      /the author or authors of this software dedicate any and all copyright interest in the software to the public domain/i,
    ],
  },
};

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
    throw new Error(`validate.js: LICENCES names ${l} but LICENCE_TEXT has no required phrases `
                  + 'for it — add them, or §8 cannot check a skill carrying that licence');
  }
}

// Which of a licence's required phrases the text is missing, and which disqualifying phrase
// it carries. `text` is already whitespace-collapsed.
export const licenceTextGaps = (id, text) => {
  const spec = LICENCE_TEXT[id];
  const missing = spec.requires.filter((re) => !re.test(text));
  const wrong = (spec.refuses ?? []).filter(([re]) => re.test(text));
  return { missing, wrong };
};

// `Copyright (c) 2024, Pachter Lab` -> `Pachter Lab`. A year is required, which is what makes
// this an attribution line rather than prose: MIT's own "The above copyright notice" sentence
// and Apache's "subject to copyright" both mention the word and neither names a holder.
// "All rights reserved" is a sentence upstreams append after the name, not part of it.
export const copyrightHolder = (line) => {
  const m = /^[ \t]*Copyright\b[ \t]*(?:\([cC]\)|©)?[ \t]*(?:\d{4}(?:\s*[-–—]\s*(?:\d{4}|present))?|\[yyyy\]|<year>)[ \t]*,?[ \t]*(.*)$/.exec(line);
  if (!m) return null;
  const holder = m[1].replace(/[.,]?\s*All rights reserved\.?\s*$/i, '').trim();
  return holder || null;
};
export const holderKey = (s) => s.toLowerCase().replace(/\s+/g, ' ').replace(/[.,;]+$/, '').trim();
