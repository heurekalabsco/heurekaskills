// Self-test for the settle pass (settleCandidates / applySettle / settlePass in lib.js).
//
// The ACCEPT direction is first and is the larger half: a genuinely dead dataset must still be
// reported after the pass. That order is deliberate. Every guard this repository has added to
// quieten a false alarm has, on its first attempt, also refused something valid, so the
// population a guard must keep accepting gets written down before the guard is trusted.
//
// Two rules are load-bearing and each has its own section below:
//   (A) the pass can only EXONERATE OR HOLD -- an anonymous clean fetch clears a finding, a
//       second answer that moves the host's classification (#726) holds it as inconclusive with
//       both statuses quoted, and any other second answer leaves the finding byte-identical;
//   (B) our faults are not a host's -- a dead result with no HTTP status is deterministic and
//       is reported on the first pass, never deferred.
import { settleCandidates, applySettle, settlePass, classificationMoved, isHeld } from './lib.js';

let failed = 0;
const eq = (what, got, want) => {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) return;
  failed++;
  console.log(`FAIL ${what}\n  got  ${a}\n  want ${b}`);
};
const ok = (what, cond) => { if (!cond) { failed++; console.log(`FAIL ${what}`); } };

const D = (slug, url, status, reason) => ({ slug, url, state: 'dead', status, reason });
const at = (rs) => rs.map((r) => `${r.slug} ${r.url}`);
// A second answer, addressed to a row. `row` is how applySettle finds the finding it clears.
const OK = (row, status = 200, extra = {}) => ({ row, state: 'ok', status, ...extra });

// ---------- ACCEPT: what must still be reported dead ----------

{ // Still dead on the second pass: stays dead, and the WHOLE ROW is unchanged. Compared in
  // full, not just by state: an earlier version of this case used 404 on both passes, so it
  // also passed when the merge replaced the first row with the second. Different statuses now,
  // and the whole object is asserted.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  const { merged, recovered } = applySettle(first, [{ row: 0, slug: 'a', url: 'https://h/x', state: 'dead', status: 410, reason: 'HTTP 410' }]);
  eq('still dead -> row byte-identical', merged, [D('a', 'https://h/x', 404, 'HTTP 404')]);
  eq('still dead -> no recoveries', recovered, []);
}

{ // A transient second answer clears nothing and does not rewrite the reason.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  const { merged, recovered } = applySettle(first, [{ row: 0, state: 'transient', status: 503, reason: 'HTTP 503' }]);
  eq('transient second answer -> row unchanged', merged, [D('a', 'https://h/x', 404, 'HTTP 404')]);
  eq('transient second answer -> no recoveries', recovered, []);
}

{ // An inconclusive second answer clears nothing -- it never reaches `recovered` or `ok`. But a
  // 404 followed by a 500 is a host whose answers moved between client error and unavailable
  // within one run (#726), so the finding is HELD as inconclusive, quoting both. This case said
  // "still dead" before #726; the change is the fix, and the controls below keep it narrow.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  const { merged, recovered } = applySettle(first, [{ row: 0, state: 'inconclusive', status: 500, reason: 'HTTP 500' }]);
  eq('404 then an inconclusive 500 -> held, not dead', merged.map((r) => r.state), ['inconclusive']);
  ok('...and the reason quotes both, in order', /HTTP 404, then HTTP 500/.test(merged[0].reason));
  eq('...and the trail is recorded', merged[0].classificationMoved, [{ state: 'dead', status: 404, reason: 'HTTP 404' }, { state: 'inconclusive', status: 500, reason: 'HTTP 500' }]);
  eq('...and the first status is still the row status', merged[0].status, 404);
  eq('...and a held row is not a recovery', recovered, []);
}

{ // CONTROL: an inconclusive second answer that is a RATE LIMIT is not "unavailable". A 404 then
  // three 429s is the host answering, and the 404 stands.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  const { merged } = applySettle(first, [{ row: 0, state: 'inconclusive', status: 429, reason: 'HTTP 429' }]);
  eq('404 then an inconclusive 429 -> still dead, byte-identical', merged, [D('a', 'https://h/x', 404, 'HTTP 404')]);
}

{ // CONTROL: a first-pass death that is not a 4xx -- the login heuristic reports a 200 serving HTML
  // -- is not held by a later 503. Only a client-error claim can be contradicted by unavailability.
  const first = [D('a', 'https://h/x', 200, 'returned HTML where data was expected')];
  const { merged } = applySettle(first, [{ row: 0, state: 'inconclusive', status: 503, reason: 'HTTP 503' }]);
  eq('a gated 200 then a 503 -> still dead', merged.map((r) => r.state), ['dead']);
  // ...and not even when the settle answer was itself a move: the claim being doubted is not a 4xx.
  const second = { row: 0, state: 'inconclusive', status: 400, reason: 'held',
    classificationMoved: [{ state: 'transient', status: 503, reason: 'HTTP 503' }, { state: 'dead', status: 400, reason: 'HTTP 400' }] };
  eq('a gated 200 then a held 503/400 -> still dead', applySettle(first, [second]).merged.map((r) => r.state), ['dead']);
}

{ // A settle answer that was itself held inside probe() (a 503 then a 400 on the second ask) after a
  // first-pass 400: the whole sequence is quoted, first pass first.
  const first = [D('pubtator3', 'https://h/x', 400, 'HTTP 400')];
  const second = { row: 0, state: 'inconclusive', status: 400, reason: 'held',
    classificationMoved: [{ state: 'transient', status: 503, reason: 'HTTP 503' }, { state: 'dead', status: 400, reason: 'HTTP 400' }],
    attempts: [{ state: 'transient', status: 503, reason: 'HTTP 503' }, { state: 'dead', status: 400, reason: 'HTTP 400' }] };
  const { merged } = applySettle(first, [second]);
  eq('a held settle answer composes with the first pass', (merged[0].classificationMoved || []).map((a) => a.status), [400, 503, 400]);
  eq('...and the row is inconclusive', merged[0].state, 'inconclusive');
}

{ // CONTROL: the same class twice is not a move. A 404 then a 410 is still a death (and, per the
  // first case above, byte-identical); a 503 then a 502 has no client error to doubt.
  eq('classificationMoved: 404 then 410 -> null', classificationMoved([{ state: 'dead', status: 404 }, { state: 'dead', status: 410 }]), null);
  eq('classificationMoved: 503 then 502 -> null', classificationMoved([{ state: 'transient', status: 503 }, { state: 'transient', status: 502 }]), null);
  eq('classificationMoved: 429 then 404 -> null', classificationMoved([{ state: 'transient', status: 429 }, { state: 'dead', status: 404 }]), null);
  ok('classificationMoved: a timeout (status 0) then a 404 -> moved, quoting the timeout',
    /timeout after 20000ms, then HTTP 404/.test(classificationMoved([{ state: 'transient', status: 0, reason: 'timeout after 20000ms' }, { state: 'dead', status: 404, reason: 'HTTP 404' }])?.reason || ''));
}

{ // AN AUTHENTICATED CLEAN FETCH DOES NOT CLEAR AN ANONYMOUS FAILURE. probe() retries
  // api.github.com with a token when an anonymous request is rate-limited. A reader following
  // the page has no token, so a URL that answers 404 to the world and 200 to a credential is
  // still unreachable for them, and clearing it would launder a credential into a clean report.
  const first = [D('human-gem', 'https://api.github.com/repos/x/tags', 404, 'HTTP 404')];
  const { merged, recovered } = applySettle(first, [OK(0, 200, { authenticated: true })]);
  eq('authenticated 200 -> still dead', merged.map((r) => r.state), ['dead']);
  eq('authenticated 200 -> no recoveries', recovered, []);
}

{ // The surviving mutation from round 2: `authenticated` must be honoured whatever else the
  // row carries. A recovery that reached a redirect target with a credential arrives with both
  // `authenticated` and `via` set, and an earlier version of this file had no case where both
  // were present -- so allowing a clear when `via` was set passed the whole suite.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  const { merged, recovered } = applySettle(first, [OK(0, 200, { authenticated: true, via: 'https://cdn.h/x' })]);
  eq('authenticated 200 with a via still clears nothing', merged.map((r) => r.state), ['dead']);
  eq('authenticated 200 with a via reports no recovery', recovered, []);
  // And the control: the same row WITHOUT the credential does clear, so the case above is
  // about the credential and not about `via`.
  eq('an anonymous 200 with a via does clear',
     applySettle(first, [OK(0, 200, { via: 'https://cdn.h/x' })]).merged.map((r) => r.state), ['recovered']);
}

{ // An authenticated 206 — the round-3 surviving mutation. The credential rule has to hold for
  // a partial-content status as well as a 200; no case carried both, so a variant that honoured
  // `authenticated` only for 200 passed the whole suite and flipped the CLI from 1 to 0.
  const first = [D('a', 'https://api.github.com/x', 404, 'HTTP 404')];
  eq('authenticated 206 clears nothing',
     applySettle(first, [OK(0, 206, { authenticated: true })]).merged.map((r) => r.state), ['dead']);
  eq('an anonymous 206 does clear',
     applySettle(first, [OK(0, 206)]).merged.map((r) => r.state), ['recovered']);
}

{ // Our own faults are announced on the FIRST pass, before the wait, because a second ask cannot
  // change them. A run holding both a malformed declaration and a real death used to print
  // nothing for two minutes and then print both.
  const first = [
    { slug: 'bad', url: 'https://[', state: 'dead', reason: 'not a valid URL: https://[' },
    D('real', 'https://h/x', 404, 'HTTP 404'),
  ];
  const order = [];
  await settlePass({
    firstPassFn: async () => first,
    settleMs: 1000,
    onFirstPass: (rows) => order.push(`first-pass:${rows.filter((r) => typeof r.status !== 'number').length}`),
    sleepFn: async () => { order.push('slept'); },
    probeFn: async (c) => { order.push('probed'); return c.map((j) => ({ row: j.row, state: 'dead', status: 404 })); },
  });
  eq('pass: our own faults are announced before the wait', order, ['first-pass:1', 'slept', 'probed']);
}

{ // A death the settle pass never answered is untouched. If a candidate is dropped anywhere
  // between the passes, the finding must survive.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404'), D('b', 'https://h/y', 404, 'HTTP 404')];
  const { merged, recovered } = applySettle(first, [OK(0)]);
  eq('unanswered death survives', merged.map((r) => r.state), ['recovered', 'dead']);
  eq('only the answered row recovers', at(recovered), ['a https://h/x']);
}

{ // An EMPTY settle pass -- the whole second pass failed, or was skipped -- changes nothing.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404'), D('b', 'https://h/y', 410, 'HTTP 410')];
  const { merged, recovered } = applySettle(first, []);
  eq('empty settle pass -> all deaths kept', merged.map((r) => r.state), ['dead', 'dead']);
  eq('empty settle pass -> no recoveries', recovered, []);
}

{ // A second answer with no usable row clears nothing, whatever it says.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  for (const row of [undefined, null, '0', 0.5, NaN, -1 + 0.5]) {
    const { merged } = applySettle(first, [{ ...OK(0), row }]);
    eq(`row ${JSON.stringify(row)} clears nothing`, merged.map((r) => r.state), ['dead']);
  }
  // row 0 IS valid and must clear -- otherwise the guard above is just "never clear anything".
  eq('row 0 does clear', applySettle(first, [OK(0)]).merged.map((r) => r.state), ['recovered']);
}

// ---------- (B) our faults are reported on the first pass ----------

{ // Deterministic faults carry no HTTP status, are not candidates, and are never deferred.
  const first = [
    { slug: 'a', url: 'not a url', state: 'dead', reason: 'not a valid URL: not a url' },
    { slug: 'b', url: 'https://h/y', state: 'dead', reason: 'checker error: boom' },
    { slug: 'c', url: 'https://h/z', state: 'dead', reason: 'more than 5 redirects' },
  ];
  eq('deterministic faults are not candidates', at(settleCandidates(first)), []);
  eq('deterministic faults stay dead', applySettle(first, []).merged.map((r) => r.state), ['dead', 'dead', 'dead']);
}

{ // A host-answered refusal IS a candidate: our own egress produces the same 403, so a second
  // ask distinguishes a refusal we caused from one the host means.
  const first = [D('a', 'https://h/x', 403, 'HTTP 403')];
  eq('403 is a candidate', at(settleCandidates(first)), ['a https://h/x']);
  eq('403 then anonymous 200 -> recovered', applySettle(first, [OK(0)]).merged.map((r) => r.state), ['recovered']);
}

{ // A healthy row is never a candidate and is never downgraded by a settle result.
  const first = [{ slug: 'a', url: 'https://h/x', state: 'ok', status: 200 }];
  eq('ok is not a candidate', at(settleCandidates(first)), []);
  eq('ok is not downgraded', applySettle(first, [{ row: 0, state: 'dead', status: 404 }]).merged.map((r) => r.state), ['ok']);
}

{ // An inconclusive row is not a candidate -- probe() has already retried it three times.
  const first = [{ slug: 'a', url: 'https://h/x', state: 'inconclusive', status: 503, reason: 'HTTP 503' }];
  eq('inconclusive is not a candidate', at(settleCandidates(first)), []);
  eq('inconclusive is not rewritten', applySettle(first, [OK(0)]).merged.map((r) => r.state), ['inconclusive']);
}

// ---------- REFUSE: what the pass must clear ----------

{ // The case this exists for: a 404 that answers 200 a minute later.
  const first = [D('chebi-rhea', 'https://www.ebi.ac.uk/chebi/x', 404, 'HTTP 404')];
  const { merged, recovered } = applySettle(first, [OK(0)]);
  eq('404 then 200 -> recovered', merged.map((r) => r.state), ['recovered']);
  eq('recovery records both answers, including the FIRST status', recovered,
     [{ slug: 'chebi-rhea', url: 'https://www.ebi.ac.uk/chebi/x', firstStatus: 404, firstReason: 'HTTP 404', settledStatus: 200 }]);
}

// ---------- row identity ----------

{ // ONE SKILL DECLARING THE SAME URL TWICE. Two rows, one (slug, url) pair -- which is why
  // identity is the row index and not that pair. A clean answer for row 0 must not clear row 1.
  const first = [D('a', 'https://h/x', 410, 'HTTP 410'), D('a', 'https://h/x', 410, 'HTTP 410')];
  eq('duplicate declaration gives two candidates', settleCandidates(first).map((r) => r.row), [0, 1]);
  const { merged, recovered } = applySettle(first, [OK(0)]);
  eq('duplicate declaration -> only its own row clears', merged.map((r) => r.state), ['recovered', 'dead']);
  eq('duplicate declaration -> one recovery', recovered.length, 1);
}

{ // And the sharper version: row 0 is one of OUR faults, carrying no status, so it is not a
  // candidate at all. Row 1's clean answer must not reach it.
  const first = [
    { slug: 'a', url: 'https://h/x', state: 'dead', reason: 'more than 5 redirects' },
    D('a', 'https://h/x', 410, 'HTTP 410'),
  ];
  eq('only the host-answered row is a candidate', settleCandidates(first).map((r) => r.row), [1]);
  const { merged } = applySettle(first, [OK(1)]);
  eq('a non-candidate row is not cleared by its twin', merged.map((r) => r.state), ['dead', 'recovered']);
}

{ // Two skills declaring one URL get independent rows too.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404'), D('b', 'https://h/x', 404, 'HTTP 404')];
  const { merged } = applySettle(first, [OK(1)]);
  eq('same url, two skills -> independent', merged.map((r) => r.state), ['dead', 'recovered']);
}

{ // Nothing inside a slug or a URL can address another row. A very long URL is not truncated
  // anywhere, which is the defect that sank the previous attempt at this (PR #686): the stored
  // key was capped at 400 characters while the live key was not.
  const long = `https://h/${'q'.repeat(900)}`;
  const first = [D('a', long, 404, 'HTTP 404'), D('b\t0', 'u\t0', 404, 'HTTP 404')];
  eq('long url is a candidate, whole', at(settleCandidates(first)), [`a ${long}`, 'b\t0 u\t0']);
  const { merged } = applySettle(first, [OK(0)]);
  eq('a separator in a field addresses nothing', merged.map((r) => r.state), ['recovered', 'dead']);
}

// ---------- shape ----------

{ // Order and length are preserved, so every downstream filter still sees every row.
  const first = [
    { slug: 'a', url: 'u1', state: 'ok', status: 200 },
    D('b', 'u2', 404, 'HTTP 404'),
    { slug: 'c', url: 'u3', state: 'inconclusive', status: 503 },
    D('d', 'u4', 404, 'HTTP 404'),
  ];
  const { merged } = applySettle(first, [OK(3)]);
  eq('row order preserved', merged.map((r) => r.slug), ['a', 'b', 'c', 'd']);
  ok('row count preserved', merged.length === first.length);
  eq('only the addressed row changed', merged.map((r) => r.state), ['ok', 'dead', 'inconclusive', 'recovered']);
}

{ // The merge does not mutate its input.
  const first = [D('a', 'u', 404, 'HTTP 404')];
  applySettle(first, [OK(0)]);
  eq('input not mutated', first.map((r) => r.state), ['dead']);
}

{ // Duplicate settle rows for one row index are idempotent, in either order.
  const first = [D('a', 'u', 404, 'HTTP 404')];
  eq('a clean answer among duplicates clears',
     at(applySettle(first, [{ row: 0, state: 'dead', status: 404 }, OK(0)]).recovered), ['a u']);
  eq('order of duplicates does not matter',
     at(applySettle(first, [OK(0), { row: 0, state: 'dead', status: 404 }]).recovered), ['a u']);
}

// ---------- the pass's wiring, with probe and clock injected ----------

{ // The case this whole change exists for, end to end: a 404 that answers 200 two minutes later.
  const first = [D('chebi-rhea', 'https://h/x', 404, 'HTTP 404'), { slug: 'z', url: 'https://h/ok', state: 'ok', status: 200 }];
  let waited = null, asked = null;
  const out = await settlePass({
    firstPassFn: async () => first,
    settleMs: 120000,
    sleepFn: async (ms) => { waited = ms; },
    probeFn: async (c) => { asked = c.map((j) => j.row); return c.map((j) => ({ row: j.row, state: 'ok', status: 200 })); },
  });
  eq('pass: waited the configured delay', waited, 120000);
  eq('pass: asked only the candidate row', asked, [0]);
  eq('pass: merged list is what the caller reads', out.merged.map((r) => r.state), ['recovered', 'ok']);
  eq('pass: recovery reported', at(out.recovered), ['chebi-rhea https://h/x']);
}

{ // THE DELAY IS AWAITED, not merely called. An earlier version of this case recorded the call
  // synchronously, so it also passed when `await` was dropped from the sleep -- the probe would
  // then run before the wait finished, which is the whole point of the wait. The stub now
  // resolves on a later turn and sets a flag, and the probe asserts the flag is already set.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  let slept = false, sleptBeforeProbe = null;
  await settlePass({
    firstPassFn: async () => first,
    settleMs: 1000,
    sleepFn: () => new Promise((r) => setTimeout(() => { slept = true; r(); }, 5)),
    probeFn: async (c) => { sleptBeforeProbe = slept; return c.map((j) => ({ row: j.row, state: 'dead', status: 404 })); },
  });
  ok('pass: the sleep completed before the probe ran', sleptBeforeProbe === true);
}

{ // Still dead on the second pass: reported, and the delay was really waited.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  let waited = null;
  const out = await settlePass({
    firstPassFn: async () => first,
    settleMs: 1000,
    sleepFn: async (ms) => { waited = ms; },
    probeFn: async (c) => c.map((j) => ({ row: j.row, state: 'dead', status: 404, reason: 'HTTP 404' })),
  });
  eq('pass: still dead stays dead', out.merged.map((r) => r.state), ['dead']);
  eq('pass: delay waited even when nothing recovers', waited, 1000);
}

{ // settleMs 0 skips the pass entirely: no wait, no probe, findings untouched.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  let waited = false, probed = false;
  const out = await settlePass({
    firstPassFn: async () => first,
    settleMs: 0,
    sleepFn: async () => { waited = true; },
    probeFn: async () => { probed = true; return []; },
  });
  ok('pass: settleMs 0 does not wait', waited === false);
  ok('pass: settleMs 0 does not probe', probed === false);
  eq('pass: settleMs 0 keeps every finding', out.merged.map((r) => r.state), ['dead']);
  eq('pass: settleMs 0 reports no recoveries', out.recovered, []);
}

{ // No candidates: skipped even with a delay set, so a clean run never waits.
  const first = [{ slug: 'a', url: 'u', state: 'ok', status: 200 }];
  let waited = false;
  const out = await settlePass({ firstPassFn: async () => first, settleMs: 120000, sleepFn: async () => { waited = true; }, probeFn: async () => [] });
  ok('pass: no candidates does not wait', waited === false);
  eq('pass: no candidates passes the list through', out.merged, first);
}

{ // A second pass that returns nothing -- every probe threw, or the pool collapsed -- leaves
  // the first pass's findings intact rather than clearing them.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404'), D('b', 'https://h/y', 500, 'HTTP 500')];
  const out = await settlePass({
    firstPassFn: async () => first, settleMs: 1, sleepFn: async () => {}, probeFn: async () => [] });
  eq('pass: an empty second pass clears nothing', out.merged.map((r) => r.state), ['dead', 'dead']);
}

{ // A second pass that rejects outright propagates rather than silently clearing. The caller's
  // pool catches per-URL throws, so reaching here means the pass itself failed, and a failed
  // pass must not read as "all clear".
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  let threw = false;
  try {
    await settlePass({
    firstPassFn: async () => first, settleMs: 1, sleepFn: async () => {}, probeFn: async () => { throw new Error('pool died'); } });
  } catch (e) { threw = e.message === 'pool died'; }
  ok('pass: a failed second pass is not swallowed', threw);
}

{ // A throwing DIAGNOSTIC must never discard the report. `onWait` threw before the sleep and
  // the process exited having produced nothing at all; `onFirstPass` was already isolated and
  // `onWait` was not, which is the kind of asymmetry that only shows up when someone tries it.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  let out = null, threw = false;
  try {
    out = await settlePass({
      firstPassFn: async () => first, settleMs: 1,
      onWait: () => { throw new Error('boom'); },
      onFirstPass: () => { throw new Error('boom'); },
      sleepFn: async () => {}, probeFn: async (c) => c.map((j) => ({ row: j.row, state: 'ok', status: 200 })),
    });
  } catch { threw = true; }
  ok('pass: a throwing onWait does not reject the pass', threw === false);
  ok('pass: and the report still comes back', out !== null);
  eq('pass: and the recovery is still merged', out && out.merged.map((r) => r.state), ['recovered']);
}

{ // The onWait notice names the real candidate count and the real delay.
  const first = [D('a', 'u1', 404, 'x'), D('b', 'u2', 404, 'x'), { slug: 'c', url: 'u3', state: 'ok', status: 200 }];
  let seen = null;
  await settlePass({
    firstPassFn: async () => first,
    settleMs: 7000, sleepFn: async () => {}, probeFn: async (c) => c.map((j) => ({ row: j.row, state: 'dead', status: 404 })),
    onWait: (c, ms) => { seen = [c.length, ms]; },
  });
  eq('pass: onWait gets the candidate count and delay', seen, [2, 7000]);
}

{ // The composition end to end, including the first pass, which settlePass now owns. This is
  // the case that was impossible before: the script used to hold both lists and nothing could
  // tell whether the one it reported came from before or after the pass.
  let firstPassRan = 0;
  const out = await settlePass({
    firstPassFn: async () => { firstPassRan++; return [D('a', 'https://h/x', 404, 'HTTP 404'), { slug: 'b', url: 'https://h/ok', state: 'ok', status: 200 }]; },
    settleMs: 10,
    sleepFn: async () => {},
    probeFn: async (c) => c.map((j) => ({ row: j.row, state: 'ok', status: 200 })),
  });
  eq('pass: the first pass runs exactly once', firstPassRan, 1);
  eq('pass: the returned list is the SETTLED one', out.merged.map((r) => r.state), ['recovered', 'ok']);
  eq('pass: and the recovery is reported with its first status', out.recovered.map((r) => r.firstStatus), [404]);
}

{ // With the pass disabled, the first pass still runs and its findings come back untouched --
  // the caller cannot end up with no list at all.
  let firstPassRan = 0;
  const out = await settlePass({
    firstPassFn: async () => { firstPassRan++; return [D('a', 'https://h/x', 404, 'HTTP 404')]; },
    settleMs: 0,
    sleepFn: async () => { throw new Error('must not wait'); },
    probeFn: async () => { throw new Error('must not probe'); },
  });
  eq('pass: first pass runs even with the pass disabled', firstPassRan, 1);
  eq('pass: its findings come back untouched', out.merged.map((r) => r.state), ['dead']);
}

{ // A first pass that rejects propagates: no list means no report, never an empty clean one.
  let threw = false;
  try {
    await settlePass({ firstPassFn: async () => { throw new Error('probe pool died'); }, settleMs: 1, sleepFn: async () => {}, probeFn: async () => [] });
  } catch (e) { threw = e.message === 'probe pool died'; }
  ok('pass: a failed first pass is not swallowed', threw);
}

// ---------- audit of #735, P2-3 and P2-4: a hold is rechecked, and judged on every answer ----------

// A row probe() held on the first pass: 503 then 404 from the declared host.
const HELD = (slug, url) => ({ slug, url, state: 'inconclusive', status: 404, reason: 'held',
  classificationMoved: [{ state: 'transient', status: 503, reason: 'HTTP 503' }, { state: 'dead', status: 404, reason: 'HTTP 404' }],
  attempts: [{ state: 'transient', status: 503, reason: 'HTTP 503' }, { state: 'dead', status: 404, reason: 'HTTP 404' }] });

{ // P2-3: a held row IS a settle candidate. Before, a 503-then-404 skipped the recheck a plain 404 gets.
  const first = [HELD('a', 'https://h/x'), { slug: 'b', url: 'https://h/y', state: 'inconclusive', status: 503, reason: 'HTTP 503' }];
  eq('P2-3 a held row is a settle candidate; a plain inconclusive is not', settleCandidates(first).map((r) => r.row), [0]);
}

{ // THE SECOND ASK NEVER CREATES A DEATH (round 3). A held row whose recheck answers a plain 404
  // stays HELD for this run, byte-identical. An earlier version "confirmed" it as dead; that outcome
  // is gone. A dataset that is really gone is reported dead on the next run with no same-host outage.
  const first = [HELD('a', 'https://h/x')];
  const { merged, recovered } = applySettle(first, [{ row: 0, state: 'dead', status: 404, reason: 'HTTP 404', attempts: [{ state: 'dead', status: 404, reason: 'HTTP 404' }] }]);
  eq('R3 held, then a clean 404 on the recheck -> still held, row unchanged', merged, [HELD('a', 'https://h/x')]);
  ok('R3 ...and no confirmation field exists', merged[0].heldThenConfirmed === undefined);
  eq('R3 ...and it is not a recovery', recovered, []);
}

{ // ROUND 3 P1: 503 then 404 at a redirect target (held), then a recheck of three 403s that
  // probe() classified as unattributable refusals at a redirect target -> inconclusive. The raw
  // status 403 is a 4xx; the classification is not a verdict. Stays held, never dead.
  const held = { slug: 'a', url: 'https://h/x', state: 'inconclusive', status: 404, reason: 'held', via: 'cdn.test',
    classificationMoved: [{ state: 'transient', status: 503, reason: 'HTTP 503', via: 'cdn.test' }, { state: 'dead', status: 404, reason: 'HTTP 404', via: 'cdn.test' }] };
  const refusal = { state: 'transient', status: 403, reason: 'HTTP 403 from a redirect target, not the declared host — unattributable', via: 'cdn.test' };
  const { merged } = applySettle([held], [{ row: 0, ...refusal, state: 'inconclusive', attempts: [refusal, refusal, refusal] }]);
  eq('R3 P1 held, then three unattributable 403s -> still held, unchanged', merged, [held]);
  // The same three 403s after a plain first-pass 404 at that host: unchanged, still dead -- an
  // unattributable refusal is neither an outage nor a verdict.
  const d = { ...D('a', 'https://h/x', 404, 'HTTP 404'), via: 'cdn.test' };
  eq('R3 P1 a 404 then three unattributable 403s -> unchanged', applySettle([d], [{ row: 0, ...refusal, state: 'inconclusive', attempts: [refusal, refusal, refusal] }]).merged, [d]);
}

{ // ROUND 3 P1: the anonymous api.github.com rate limit on the recheck (a transient 403, no token
  // available) does not turn a held row into a death.
  const held = HELD('human-gem', 'https://api.github.com/repos/x/tags');
  const rl = { state: 'transient', status: 403, reason: 'HTTP 403 GitHub API rate limit' };
  const { merged } = applySettle([held], [{ row: 0, ...rl, state: 'inconclusive', attempts: [rl, rl, rl] }]);
  eq('R3 P1 held, then an anonymous GitHub rate limit -> still held, unchanged', merged, [held]);
}

{ // P2-3: the recheck fetches cleanly -> recovered, like any death.
  const first = [HELD('a', 'https://h/x')];
  const { merged, recovered } = applySettle(first, [OK(0)]);
  eq('P2-3 held, then a clean fetch -> recovered', merged.map((r) => r.state), ['recovered']);
  eq('P2-3 ...and reported as a recovery', recovered.map((r) => r.firstStatus), [404]);
}

{ // P2-3: the recheck sees the outage again -> still held, unchanged.
  const first = [HELD('a', 'https://h/x')];
  const { merged } = applySettle(first, [{ row: 0, state: 'dead', status: 404, reason: 'HTTP 404',
    attempts: [{ state: 'transient', status: 502, reason: 'HTTP 502' }, { state: 'dead', status: 404, reason: 'HTTP 404' }] }]);
  eq('P2-3 held, then 502 then 404 -> still held, unchanged', merged, [HELD('a', 'https://h/x')]);
}

{ // P2-3: the settle pass DISABLED leaves a held row held -- never dropped, never "reachable".
  const out = await settlePass({ firstPassFn: async () => [HELD('a', 'https://h/x')], settleMs: 0,
    sleepFn: async () => { throw new Error('must not wait'); }, probeFn: async () => { throw new Error('must not probe'); } });
  ok('P2-3 with no settle pass a held row stays held', isHeld(out.merged[0]));
}

{ // P2-3: end to end through settlePass -- the held row is asked again, and a plain 404 keeps it held.
  const asked = [];
  const out = await settlePass({ firstPassFn: async () => [HELD('a', 'https://h/x')], settleMs: 1, sleepFn: async () => {},
    probeFn: async (c) => { asked.push(...c.map((j) => j.row)); return c.map((j) => ({ row: j.row, state: 'dead', status: 404, reason: 'HTTP 404', attempts: [{ state: 'dead', status: 404, reason: 'HTTP 404' }] })); } });
  eq('P2-3 settlePass asks the held row again', asked, [0]);
  ok('P2-3 ...and it stays held (the second ask never creates a death)', isHeld(out.merged[0]));
}

{ // P2-4: 404, then a recheck of 503 -> 429 -> 429. probe() ends on a 429, but the 503 is evidence.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  const { merged } = applySettle(first, [{ row: 0, state: 'inconclusive', status: 429, reason: 'HTTP 429',
    attempts: [{ state: 'transient', status: 503, reason: 'HTTP 503' }, { state: 'transient', status: 429, reason: 'HTTP 429' }, { state: 'transient', status: 429, reason: 'HTTP 429' }] }]);
  eq('P2-4 404 then 503/429/429 -> held, judged on every answer', merged.map((r) => r.state), ['inconclusive']);
  eq('P2-4 ...and every answer is quoted', merged[0].classificationMoved.map((a) => a.status), [404, 503, 429, 429]);
}

{ // P2-4: three 5xx on the recheck are all quoted, not only the last.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  const { merged } = applySettle(first, [{ row: 0, state: 'inconclusive', status: 504, reason: 'HTTP 504',
    attempts: [{ state: 'transient', status: 503, reason: 'HTTP 503' }, { state: 'transient', status: 502, reason: 'HTTP 502' }, { state: 'transient', status: 504, reason: 'HTTP 504' }] }]);
  ok('P2-4 all three outage answers are in the reason', /HTTP 404, then HTTP 503, then HTTP 502, then HTTP 504/.test(merged[0].reason));
}

{ // P2-4 CONTROL: the outage was at a DIFFERENT host (a redirect target). Two hosts each answering
  // consistently is not one host contradicting itself, so the 404 stands.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  const { merged } = applySettle(first, [{ row: 0, state: 'inconclusive', status: 0, reason: 'timeout', via: 'cdn.test',
    attempts: [{ state: 'transient', status: 0, reason: 'timeout', via: 'cdn.test' }, { state: 'transient', status: 0, reason: 'timeout', via: 'cdn.test' }] }]);
  eq('P2-4 control: an outage at another host does not hold the declared host\'s 404', merged, [D('a', 'https://h/x', 404, 'HTTP 404')]);
}

{ // P2-4 CONTROL: an AUTHENTICATED outage is not evidence about the anonymous reader's request.
  const first = [D('a', 'https://api.github.com/x', 404, 'HTTP 404')];
  const { merged } = applySettle(first, [{ row: 0, state: 'inconclusive', status: 503, reason: 'HTTP 503', authenticated: true,
    attempts: [{ state: 'transient', status: 503, reason: 'HTTP 503', authenticated: true }] }]);
  eq('P2-4 control: an authenticated 503 does not hold an anonymous 404', merged.map((r) => r.state), ['dead']);
}

// ---------- audit round 2: the hold looks only at the claim's host, and only at anonymous, sent attempts ----------

{ // 3: a CDN's 403 and 503 do not hold the origin's 404 on the first pass.
  eq('R2-3 a CDN 503 then an origin 404 is not a hold', classificationMoved([{ state: 'transient', status: 503, via: 'cdn.test' }, { state: 'dead', status: 404 }]), null);
  eq('R2-3 a CDN 403 and 503 then an origin 404 is not a hold',
    classificationMoved([{ state: 'dead', status: 403, via: 'cdn.test' }, { state: 'transient', status: 503, via: 'cdn.test' }, { state: 'dead', status: 404 }]), null);
  ok('R2-3 control: the origin\'s own 503 then its 404 IS a hold', classificationMoved([{ state: 'transient', status: 503 }, { state: 'dead', status: 404 }]) !== null);
}

{ // 3: a 404 from ANOTHER host does not lift a hold.
  const { merged } = applySettle([HELD('a', 'https://h/x')], [{ row: 0, state: 'dead', status: 404, reason: 'HTTP 404', via: 'cdn.test',
    attempts: [{ state: 'dead', status: 404, reason: 'HTTP 404', via: 'cdn.test' }] }]);
  ok('R2-3 a 404 from another host leaves the row held', isHeld(merged[0]));
}

{ // 3: a CDN 503 and then a repeat origin 404 on the recheck: still held (round 3 removed confirmation).
  const { merged } = applySettle([HELD('a', 'https://h/x')], [{ row: 0, state: 'dead', status: 404, reason: 'HTTP 404',
    attempts: [{ state: 'transient', status: 503, reason: 'HTTP 503', via: 'cdn.test' }, { state: 'dead', status: 404, reason: 'HTTP 404' }] }]);
  eq('R2-3 CDN 503 then a repeat origin 404 -> still held, unchanged', merged, [HELD('a', 'https://h/x')]);
}

{ // 3: an origin 404 with only a CDN outage on the recheck stays dead, unchanged.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  const { merged } = applySettle(first, [{ row: 0, state: 'inconclusive', status: 503, reason: 'HTTP 503', via: 'cdn.test',
    attempts: [{ state: 'transient', status: 503, reason: 'HTTP 503', via: 'cdn.test' }] }]);
  eq('R2-3 an origin 404 and a CDN outage on the recheck -> unchanged', merged, [D('a', 'https://h/x', 404, 'HTTP 404')]);
}

{ // 4: credentialed answers are not evidence, in any direction.
  eq('R2-4 a credentialed outage does not hold an anonymous 404 (first pass)',
    classificationMoved([{ state: 'transient', status: 0, reason: 'timeout', authenticated: true }, { state: 'dead', status: 404 }]), null);
  eq('R2-4 a credentialed claim is never held', classificationMoved([{ state: 'transient', status: 503 }, { state: 'dead', status: 404, authenticated: true }]), null);
  const lift = applySettle([HELD('a', 'https://h/x')], [{ row: 0, state: 'dead', status: 404, reason: 'HTTP 404', authenticated: true,
    attempts: [{ state: 'dead', status: 404, reason: 'HTTP 404', authenticated: true }] }]);
  ok('R2-4 a credentialed 404 leaves a hold held', isHeld(lift.merged[0]));
  const keep = applySettle([D('a', 'https://h/x', 404, 'HTTP 404')], [{ row: 0, state: 'ok', status: 200, authenticated: true,
    attempts: [{ state: 'transient', status: 503, reason: 'HTTP 503' }, { state: 'ok', status: 200, reason: null, authenticated: true }] }]);
  eq('R2-4 a credentialed 200 neither recovers nor discards the anonymous 503 before it', keep.merged.map((r) => r.state), ['inconclusive']);
  eq('R2-4 ...and the trail is the anonymous evidence', keep.merged[0].classificationMoved.map((a) => a.status), [404, 503]);
}

{ // 4: a resolver refusal sent nothing, so it is not an outage.
  eq('R2-4 our resolver refusing, then a 404, is not a hold',
    classificationMoved([{ state: 'transient', status: 0, reason: 'refused: resolves to the private address', noRequest: true }, { state: 'dead', status: 404 }]), null);
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  const { merged } = applySettle(first, [{ row: 0, state: 'inconclusive', status: 0, reason: 'refused', noRequest: true,
    attempts: [{ state: 'transient', status: 0, reason: 'refused', noRequest: true }] }]);
  eq('R2-4 a 404 then only resolver refusals on the recheck -> unchanged', merged, [D('a', 'https://h/x', 404, 'HTTP 404')]);
}

{ // 5: 429 is neutral. A held row stays held after 429 then 404; a 404 then only 429s is unchanged.
  const c = applySettle([HELD('a', 'https://h/x')], [{ row: 0, state: 'dead', status: 404, reason: 'HTTP 404',
    attempts: [{ state: 'transient', status: 429, reason: 'HTTP 429' }, { state: 'dead', status: 404, reason: 'HTTP 404' }] }]);
  eq('R2-5 held, then 429 then 404 -> still held', c.merged.map((r) => r.state), ['inconclusive']);
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  const u = applySettle(first, [{ row: 0, state: 'inconclusive', status: 429, reason: 'HTTP 429',
    attempts: [{ state: 'transient', status: 429, reason: 'HTTP 429' }, { state: 'transient', status: 429, reason: 'HTTP 429' }, { state: 'transient', status: 429, reason: 'HTTP 429' }] }]);
  eq('R2-5 a 404 then only rate limits -> unchanged', u.merged, [D('a', 'https://h/x', 404, 'HTTP 404')]);
  const h = applySettle([HELD('a', 'https://h/x')], [{ row: 0, state: 'inconclusive', status: 429, reason: 'HTTP 429',
    attempts: [{ state: 'transient', status: 429, reason: 'HTTP 429' }] }]);
  ok('R2-5 held, then only rate limits -> still held', isHeld(h.merged[0]));
}

{ // ROUND 3: the predicates read probe()'s CLASSIFICATION, not the raw status. Pinned on synthetic
  // attempts where the two disagree, so a version that read the status alone fails here.
  eq('R3 a transient 403 (unattributable refusal) is not a client-error claim',
    classificationMoved([{ state: 'transient', status: 503 }, { state: 'transient', status: 403, via: undefined }]), null);
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  const odd = { state: 'dead', status: 0, reason: 'classified dead, not an outage' };
  eq('R3 an attempt classified dead is not an outage, whatever its status',
    applySettle(first, [{ row: 0, ...odd, attempts: [odd] }]).merged, [D('a', 'https://h/x', 404, 'HTTP 404')]);
}

console.log(failed === 0 ? `settle self-test: all cases ok` : `settle self-test: ${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
