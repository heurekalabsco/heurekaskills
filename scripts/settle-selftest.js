// Self-test for the settle pass (settleCandidates / applySettle in lib.js).
//
// The ACCEPT direction is first and is the larger half: a genuinely dead dataset must still be
// reported after the pass. That order is deliberate. Every guard this repository has added to
// quieten a false alarm has, on its first attempt, also refused something valid — so the
// population a guard must keep accepting gets written down before the guard is trusted.
import { settleCandidates, applySettle, settlePass } from './lib.js';

let failed = 0;
const eq = (what, got, want) => {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) return;
  failed++;
  console.log(`FAIL ${what}\n  got  ${a}\n  want ${b}`);
};
const ok = (what, cond) => { if (!cond) { failed++; console.log(`FAIL ${what}`); } };

const D = (slug, url, status, reason) => ({ slug, url, state: 'dead', status, reason });
const keys = (rs) => rs.map((r) => JSON.stringify([r.slug, r.url]));

// ---------- ACCEPT: what must still be reported dead ----------

{ // A host-answered death that is still dead on the second pass stays dead, with pass 1's reason.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  const { merged, recovered } = applySettle(first, [{ slug: 'a', url: 'https://h/x', state: 'dead', status: 404, reason: 'HTTP 404' }]);
  eq('still dead -> dead', merged.map((r) => r.state), ['dead']);
  eq('still dead -> no recoveries', recovered, []);
}

{ // A second answer that is transient clears NOTHING, and does not rewrite the reason.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  const { merged, recovered } = applySettle(first, [{ slug: 'a', url: 'https://h/x', state: 'transient', status: 503, reason: 'HTTP 503' }]);
  eq('transient second answer -> still dead', merged.map((r) => r.state), ['dead']);
  eq('transient second answer -> reason unchanged', merged.map((r) => r.reason), ['HTTP 404']);
  eq('transient second answer -> no recoveries', recovered, []);
}

{ // An inconclusive second answer likewise clears nothing.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  const { merged } = applySettle(first, [{ slug: 'a', url: 'https://h/x', state: 'inconclusive', status: 500, reason: 'HTTP 500' }]);
  eq('inconclusive second answer -> still dead', merged.map((r) => r.state), ['dead']);
}

{ // A death the settle pass never looked at is untouched. This is the path that matters most:
  // if a candidate is dropped anywhere between the two passes, the finding must survive.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404'), D('b', 'https://h/y', 404, 'HTTP 404')];
  const { merged, recovered } = applySettle(first, [{ slug: 'a', url: 'https://h/x', state: 'ok', status: 200 }]);
  eq('unvisited death survives', merged.map((r) => r.state), ['recovered', 'dead']);
  eq('only the visited one recovers', keys(recovered), ['["a","https://h/x"]']);
}

{ // An EMPTY settle pass — the whole second pass failed, or was skipped — changes nothing.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404'), D('b', 'https://h/y', 410, 'HTTP 410')];
  const { merged, recovered } = applySettle(first, []);
  eq('empty settle pass -> all deaths kept', merged.map((r) => r.state), ['dead', 'dead']);
  eq('empty settle pass -> no recoveries', recovered, []);
}

{ // Deterministic faults are not candidates at all, so they are reported on the first pass.
  // These are OUR faults, not a host's, and a delay buys nothing.
  const first = [
    { slug: 'a', url: 'not a url', state: 'dead', reason: 'not a valid URL: not a url' },
    { slug: 'b', url: 'https://h/y', state: 'dead', reason: 'checker error: boom' },
    { slug: 'c', url: 'https://h/z', state: 'dead', reason: 'more than 5 redirects' },
  ];
  eq('deterministic faults are not candidates', keys(settleCandidates(first)), []);
  const { merged } = applySettle(first, []);
  eq('deterministic faults stay dead', merged.map((r) => r.state), ['dead', 'dead', 'dead']);
}

{ // A healthy URL is never a candidate and is never touched.
  const first = [{ slug: 'a', url: 'https://h/x', state: 'ok', status: 200 }];
  eq('ok is not a candidate', keys(settleCandidates(first)), []);
  const { merged } = applySettle(first, [{ slug: 'a', url: 'https://h/x', state: 'dead', status: 404 }]);
  eq('ok is not downgraded by a settle result', merged.map((r) => r.state), ['ok']);
}

{ // A transient from the first pass is already `inconclusive` by the time it gets here, and is
  // not a candidate — probe() has retried it three times.
  const first = [{ slug: 'a', url: 'https://h/x', state: 'inconclusive', status: 503, reason: 'HTTP 503' }];
  eq('inconclusive is not a candidate', keys(settleCandidates(first)), []);
  const { merged } = applySettle(first, [{ slug: 'a', url: 'https://h/x', state: 'ok', status: 200 }]);
  eq('inconclusive is not rewritten', merged.map((r) => r.state), ['inconclusive']);
}

// ---------- REFUSE: what the pass must clear ----------

{ // The case this exists for: a 404 that answers 200 a minute later.
  const first = [D('chebi-rhea', 'https://www.ebi.ac.uk/chebi/x', 404, 'HTTP 404')];
  const { merged, recovered } = applySettle(first, [{ slug: 'chebi-rhea', url: 'https://www.ebi.ac.uk/chebi/x', state: 'ok', status: 200 }]);
  eq('404 then 200 -> recovered', merged.map((r) => r.state), ['recovered']);
  eq('recovery records both answers', recovered, [{ slug: 'chebi-rhea', url: 'https://www.ebi.ac.uk/chebi/x', firstReason: 'HTTP 404', settledStatus: 200 }]);
}

{ // A host-answered refusal (403) is a candidate too: our own egress produces the same status,
  // so it can be ours rather than theirs, and a second ask distinguishes them.
  const first = [D('a', 'https://h/x', 403, 'HTTP 403')];
  eq('403 is a candidate', keys(settleCandidates(first)), ['["a","https://h/x"]']);
  const { merged } = applySettle(first, [{ slug: 'a', url: 'https://h/x', state: 'ok', status: 200 }]);
  eq('403 then 200 -> recovered', merged.map((r) => r.state), ['recovered']);
}

// ---------- key identity ----------

{ // Two skills declaring the same URL get independent rows, and one recovering does not clear
  // the other. (It cannot differ in practice, but the merge must not assume that.)
  const first = [D('a', 'https://h/x', 404, 'HTTP 404'), D('b', 'https://h/x', 404, 'HTTP 404')];
  const { merged, recovered } = applySettle(first, [{ slug: 'a', url: 'https://h/x', state: 'ok', status: 200 }]);
  eq('same url, two skills -> independent', merged.map((r) => r.state), ['recovered', 'dead']);
  eq('same url, two skills -> one recovery', keys(recovered), ['["a","https://h/x"]']);
}

{ // A url containing the key separator cannot forge another skill's key.
  const first = [D('a', 'https://h/x\tb', 404, 'HTTP 404'), D('a\thttps://h/x', 'b', 404, 'HTTP 404')];
  const { merged } = applySettle(first, [{ slug: 'a', url: 'https://h/x\tb', state: 'ok', status: 200 }]);
  eq('separator in url does not collide', merged.map((r) => r.state), ['recovered', 'dead']);
}

{ // A very long URL is keyed whole. Nothing truncates it, which is the defect that sank the
  // previous attempt at this (PR #686): the stored key was capped at 400 characters while the
  // live key was not, so a repeated death stopped matching itself.
  const long = `https://h/${'q'.repeat(900)}`;
  const first = [D('a', long, 404, 'HTTP 404')];
  eq('long url is a candidate', keys(settleCandidates(first)), [JSON.stringify(["a", long])]);
  const { merged } = applySettle(first, [{ slug: 'a', url: long, state: 'ok', status: 200 }]);
  eq('long url recovers by its whole value', merged.map((r) => r.state), ['recovered']);
  const { merged: m2 } = applySettle(first, [{ slug: 'a', url: long.slice(0, 400), state: 'ok', status: 200 }]);
  eq('a truncated key does NOT clear it', m2.map((r) => r.state), ['dead']);
}

// ---------- shape ----------

{ // Order and length are preserved, so every downstream filter still sees every row.
  const first = [
    { slug: 'a', url: 'u1', state: 'ok', status: 200 },
    D('b', 'u2', 404, 'HTTP 404'),
    { slug: 'c', url: 'u3', state: 'inconclusive', status: 503 },
    D('d', 'u4', 404, 'HTTP 404'),
  ];
  const { merged } = applySettle(first, [{ slug: 'd', url: 'u4', state: 'ok', status: 200 }]);
  eq('row order preserved', merged.map((r) => r.slug), ['a', 'b', 'c', 'd']);
  ok('row count preserved', merged.length === first.length);
}

{ // The merge does not mutate its input: a caller that keeps the first pass still has it.
  const first = [D('a', 'u', 404, 'HTTP 404')];
  applySettle(first, [{ slug: 'a', url: 'u', state: 'ok', status: 200 }]);
  eq('input not mutated', first.map((r) => r.state), ['dead']);
}

{ // Duplicate settle rows for one key are idempotent, whichever order they arrive in.
  const first = [D('a', 'u', 404, 'HTTP 404')];
  const { recovered } = applySettle(first, [
    { slug: 'a', url: 'u', state: 'dead', status: 404 },
    { slug: 'a', url: 'u', state: 'ok', status: 200 },
  ]);
  eq('a clean answer among duplicates clears', keys(recovered), ['["a","u"]']);
  const { recovered: r2 } = applySettle(first, [
    { slug: 'a', url: 'u', state: 'ok', status: 200 },
    { slug: 'a', url: 'u', state: 'dead', status: 404 },
  ]);
  eq('order of duplicates does not matter', keys(r2), ['["a","u"]']);
}

// ---------- the pass's wiring, with probe and clock injected ----------

{ // The case this whole change exists for, end to end: a 404 that answers 200 two minutes later.
  const first = [D('chebi-rhea', 'https://h/x', 404, 'HTTP 404'), { slug: 'z', url: 'https://h/ok', state: 'ok', status: 200 }];
  let waited = null, asked = null;
  const out = await settlePass(first, {
    settleMs: 120000,
    sleepFn: async (ms) => { waited = ms; },
    probeFn: async (c) => { asked = keys(c); return c.map((j) => ({ ...j, state: 'ok', status: 200 })); },
  });
  eq('pass: waited the configured delay', waited, 120000);
  eq('pass: asked only the candidate', asked, ['["chebi-rhea","https://h/x"]']);
  eq('pass: merged list is what the caller reads', out.merged.map((r) => r.state), ['recovered', 'ok']);
  eq('pass: recovery reported', keys(out.recovered), ['["chebi-rhea","https://h/x"]']);
}

{ // Still dead on the second pass: reported, and the delay was really waited.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  let waited = null;
  const out = await settlePass(first, {
    settleMs: 1000,
    sleepFn: async (ms) => { waited = ms; },
    probeFn: async (c) => c.map((j) => ({ ...j, state: 'dead', status: 404, reason: 'HTTP 404' })),
  });
  eq('pass: still dead stays dead', out.merged.map((r) => r.state), ['dead']);
  eq('pass: delay waited even when nothing recovers', waited, 1000);
}

{ // settleMs 0 skips the pass entirely: no wait, no probe, findings untouched.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  let waited = false, probed = false;
  const out = await settlePass(first, {
    settleMs: 0,
    sleepFn: async () => { waited = true; },
    probeFn: async () => { probed = true; return []; },
  });
  ok('pass: settleMs 0 does not wait', waited === false);
  ok('pass: settleMs 0 does not probe', probed === false);
  eq('pass: settleMs 0 keeps every finding', out.merged.map((r) => r.state), ['dead']);
  eq('pass: settleMs 0 reports no recoveries', out.recovered, []);
}

{ // No candidates: the pass is skipped even with a delay set, so a clean run never waits.
  const first = [{ slug: 'a', url: 'u', state: 'ok', status: 200 }];
  let waited = false;
  const out = await settlePass(first, { settleMs: 120000, sleepFn: async () => { waited = true; }, probeFn: async () => [] });
  ok('pass: no candidates does not wait', waited === false);
  eq('pass: no candidates passes the list through', out.merged, first);
}

{ // A second pass that returns nothing at all — every probe threw, or the pool collapsed —
  // must leave the first pass's findings intact rather than clearing them.
  const first = [D('a', 'https://h/x', 404, 'HTTP 404'), D('b', 'https://h/y', 500, 'HTTP 500')];
  const out = await settlePass(first, { settleMs: 1, sleepFn: async () => {}, probeFn: async () => [] });
  eq('pass: an empty second pass clears nothing', out.merged.map((r) => r.state), ['dead', 'dead']);
}

{ // A second pass that rejects outright propagates rather than silently clearing. The caller's
  // pool catches per-URL throws, so reaching here means the pass itself failed, and a failed
  // pass must not read as "all clear".
  const first = [D('a', 'https://h/x', 404, 'HTTP 404')];
  let threw = false;
  try {
    await settlePass(first, { settleMs: 1, sleepFn: async () => {}, probeFn: async () => { throw new Error('pool died'); } });
  } catch (e) { threw = e.message === 'pool died'; }
  ok('pass: a failed second pass is not swallowed', threw);
}

{ // The onWait notice names the real candidate count and the real delay.
  const first = [D('a', 'u1', 404, 'x'), D('b', 'u2', 404, 'x'), { slug: 'c', url: 'u3', state: 'ok', status: 200 }];
  let seen = null;
  await settlePass(first, {
    settleMs: 7000, sleepFn: async () => {}, probeFn: async (c) => c.map((j) => ({ ...j, state: 'dead', status: 404 })),
    onWait: (c, ms) => { seen = [c.length, ms]; },
  });
  eq('pass: onWait gets the candidate count and delay', seen, [2, 7000]);
}

console.log(failed === 0 ? `settle self-test: all cases ok` : `settle self-test: ${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
