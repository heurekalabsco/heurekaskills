#!/usr/bin/env bash
# Exercise scripts/corroborate.js against committed fixtures and assert, for every case, its EXIT
# CODE *and* that the run actually produced the output that code claims.
#
# Every case below pins a behaviour that was wrong in the first version of that script and was
# found by audit rather than by use. The repo's own rule — "an alarm nobody has watched fire is
# not known to work" — applies to a corroborator as much as to the dataset probe it corroborates,
# and none of these bugs would have survived one run of this file.
#
# Exit codes are the contract, because the workflow reads them: 0 nothing to act on, 1 a
# corroborated dead dataset (or one never probed), 2 refused to run. They are not sufficient as an
# assertion, and that is the lesson of the round that added the second clause above: an uncaught
# throw also exits 1, so every case expecting 1 could pass ON A CRASH. See `run` below.
set -uo pipefail
cd "$(dirname "$0")/.."
FIX=.github/fixtures/corroborate-selftest
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT

# Substituted at run time, never committed: the script refuses a report past
# CORROBORATE_MAX_AGE_HOURS, so a hardcoded date would make these pass by refusing — green for
# the wrong reason, with the logic under test never reached.
NOW=$(date -u +%Y-%m-%dT%H:%M:%SZ)
MINUS_1H=$(date -u -d '1 hour ago' +%Y-%m-%dT%H:%M:%SZ 2>/dev/null || date -u -v-1H +%Y-%m-%dT%H:%M:%SZ)
MINUS_13H=$(date -u -d '13 hours ago' +%Y-%m-%dT%H:%M:%SZ 2>/dev/null || date -u -v-13H +%Y-%m-%dT%H:%M:%SZ)
MINUS_30H=$(date -u -d '30 hours ago' +%Y-%m-%dT%H:%M:%SZ 2>/dev/null || date -u -v-30H +%Y-%m-%dT%H:%M:%SZ)
for f in "$FIX"/*.json; do
  sed -e "s/__NOW__/$NOW/" -e "s/__MINUS_1H__/$MINUS_1H/" -e "s/__MINUS_13H__/$MINUS_13H/" \
      -e "s/__MINUS_30H__/$MINUS_30H/" "$f" > "$TMP/$(basename "$f")"
done

# DERIVE a case from an ACCEPTED fixture by changing exactly one thing, rather than hand-writing a
# near-copy. Two reasons, and the second is the important one: a hand-written copy drifts from the
# fixture it was meant to mirror, and — because every case below that refuses has a twin above it
# that is accepted — deriving makes each refusal a negative control over a known positive. "This
# input refuses" means nothing unless the same input WITHOUT the one change is known to pass.
derive () { # <src.json> <dst.json> <statement over the parsed object `o`>
  node -e '
    const fs = require("node:fs");
    const o = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
    new Function("o", process.argv[3])(o);
    fs.writeFileSync(process.argv[2], JSON.stringify(o, null, 1));
  ' "$TMP/$1" "$TMP/$2" "$3"
}

fail=0
show () { [ -s "$1" ] && sed 's/^/       /' "$1"; return 0; }

# ONE PLACE RUNS THE ADJUDICATOR, AND IT KEEPS stdout AND stderr APART. That separation is itself
# the assertion the helpers below rely on: this script writes its verdict to stdout and NOTHING to
# stderr on a run that reached one, and writes its refusal to stderr and NOTHING to stdout on a run
# that refused. An uncaught throw writes a stack trace to stderr and exits 1 — the code that means
# "a dataset is confirmed dead" — so "stderr is empty" is what tells a verdict from a crash wearing
# a verdict's exit code. The helpers used to merge the two streams and could not make that test.
run () { # <ours> <theirs> [extra flags...]
  local ours=$1 theirs=$2
  shift 2
  node scripts/corroborate.js --ours "$TMP/$ours" --theirs "$TMP/$theirs" "$@" \
    >"$TMP/out.txt" 2>"$TMP/err.txt"
}

# EVERY HELPER ASSERTS THE ADJUDICATOR'S EXIT CODE *AND* THAT THE RUN ACTUALLY PRODUCED ITS OUTPUT.
# The code alone is not enough, and that is measured rather than argued: an independent sweep passed
# this whole suite with a mutation throwing after the text headline, and again with one throwing
# after valid JSON had been emitted. Both crashed, both exited 1, and every case expecting 1 went
# green ON THE CRASH. A case that passes on a crash is a case that cannot fail — the same hole as the
# round before it, one layer down, because asserting an exit code cannot work when the failure mode
# PRODUCES that exit code.
#
# `expect` takes only 0 or 1: every refusal goes through `expect_msg`, because exit 2 is one value
# covering every refusal in the script and a case named for one guard otherwise passes on any other
# guard firing first.
expect () { # <expected-exit 0|1> <label> <ours> <theirs>
  local want=$1 label=$2 ours=$3 theirs=$4
  run "$ours" "$theirs"
  local got=$?
  if [ "$got" != "$want" ]; then
    printf '  FAIL %-58s exit=%s, wanted %s\n' "$label" "$got" "$want"
    show "$TMP/out.txt"; show "$TMP/err.txt"; fail=1; return
  fi
  if [ -s "$TMP/err.txt" ]; then
    printf '  FAIL %-58s exit=%s, but a verdict writes nothing to stderr\n' "$label" "$got"
    show "$TMP/err.txt"; fail=1; return
  fi
  if ! grep -q '^Corroborated ' "$TMP/out.txt"; then
    printf '  FAIL %-58s exit=%s with no verdict on stdout\n' "$label" "$got"
    show "$TMP/out.txt"; fail=1; return
  fi
  printf '  ok   %-58s exit=%s\n' "$label" "$got"
}

# EVERY REFUSAL ASSERTS ITS MESSAGE, not just a non-zero exit, and that it wrote NO VERDICT. Exit 2
# is one value covering every refusal, so a case whose fixture is caught upstream of the branch it
# was written for is a case that cannot fail. Several pairs below are indistinguishable by exit code
# alone and are the reason this exists: `v2-omitted-nolist-theirs` refuses as "no list published"
# with the guard in place and as "neither shape" with it removed; the blanket guard and the shape
# guard both answer 2 for a report carrying no `dead[]`; and the dispatch now has three refusals
# whose only difference is what they name.
# The optional sixth argument is passed to the adjudicator, so a refusal that only one output mode
# can reach — `--json`, where the serialiser runs — is still assertable here.
expect_msg () { # <expected-exit> <label> <ours> <theirs> <fixed-substring of the refusal> [flag]
  local want=$1 label=$2 ours=$3 theirs=$4 want_text=$5 flag=${6:-}
  run "$ours" "$theirs" ${flag:+"$flag"}
  local got=$?
  if [ "$got" != "$want" ]; then
    printf '  FAIL %-58s exit=%s, wanted %s\n' "$label" "$got" "$want"
    show "$TMP/out.txt"; show "$TMP/err.txt"; fail=1; return
  fi
  if [ -s "$TMP/out.txt" ]; then
    printf '  FAIL %-58s refused but wrote a verdict to stdout\n' "$label"
    show "$TMP/out.txt"; fail=1; return
  fi
  if ! grep -qF -- "$want_text" "$TMP/err.txt"; then
    printf '  FAIL %-58s exit=%s, wanted it to say "%s"\n' "$label" "$got" "$want_text"
    show "$TMP/err.txt"; fail=1; return
  fi
  printf '  ok   %-58s exit=%s\n' "$label" "$got"
}

# Assert on the --json output AND on the exit code that produced it. The expression is evaluated
# with the parsed report bound to `r`, so a case can pin a FIELD as well as an exit code — which is
# what the v2 work needs: the verdict and the exit code are identical under both bases, and
# everything that differs is in the output.
#
# Three things are read, in this order: the exit code, that nothing went to stderr, and that the
# file parses — THEN the claim. A crash after valid JSON leaves a file that parses and an exit of 1,
# so the stderr test is the only one of the three that can see it.
assert_json () { # <expected-exit 0|1> <label> <ours> <theirs> <expression over r>
  local want=$1 label=$2 ours=$3 theirs=$4 expr=$5
  run "$ours" "$theirs" --json
  local got=$?
  if [ "$got" != "$want" ]; then
    printf '  FAIL %-58s exit=%s, wanted %s\n' "$label" "$got" "$want"
    show "$TMP/out.txt"; show "$TMP/err.txt"; fail=1; return
  fi
  if [ -s "$TMP/err.txt" ]; then
    printf '  FAIL %-58s exit=%s, but a verdict writes nothing to stderr\n' "$label" "$got"
    show "$TMP/err.txt"; fail=1; return
  fi
  if node -e '
    const fs = require("node:fs");
    let r;
    try {
      r = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
    } catch (e) {
      console.error(`       no parseable JSON was written: ${e.message}`);
      process.exit(1);
    }
    if (!new Function("r", `return (${process.argv[2]});`)(r)) {
      console.error(`       assertion is false: ${process.argv[2]}`);
      console.error(`       corroboration: ${JSON.stringify(r.corroboration)}`);
      process.exit(1);
    }
  ' "$TMP/out.txt" "$expr" 2>"$TMP/assert.err"; then
    printf '  ok   %-58s exit=%s\n' "$label" "$got"
  else
    printf '  FAIL %-58s\n' "$label"; show "$TMP/assert.err"; fail=1
  fi
}

# Assert on the human-readable log, which is the surface a person actually reads. A false green
# there is the failure this repo rates worst, and it is not covered by an exit code.
#
# A REFUSAL IS NOT A PASS, including for an `absent` case. "This text is not in the log" is
# trivially true of a log that was never written, so a case asserting absence would go green against
# a build that refused the fixture outright — passing for the exact reason it was written to rule
# out. A refusal writes to stderr and no verdict to stdout, so both tests below catch it.
#
# NEITHER IS A CRASH, which is why the exit code is a parameter AND why the headline is required:
# a build that threw while emitting left a log holding exactly the text these cases grep for and
# exited 1. The expected code is stated per case rather than assumed non-2, because a case that
# reads the log of a confirmed death (exit 1) and one that reads a clean night (exit 0) must not
# pass on each other's run either.
expect_log () { # <expected-exit 0|1> <label> <ours> <theirs> <fixed-substring> [absent|present]
  local want=$1 label=$2 ours=$3 theirs=$4 want_text=$5 mode=${6:-present}
  run "$ours" "$theirs"
  local got=$?
  if [ "$got" != "$want" ]; then
    printf '  FAIL %-58s exit=%s, wanted %s\n' "$label" "$got" "$want"
    show "$TMP/out.txt"; show "$TMP/err.txt"; fail=1; return
  fi
  if [ -s "$TMP/err.txt" ]; then
    printf '  FAIL %-58s exit=%s, but a verdict writes nothing to stderr\n' "$label" "$got"
    show "$TMP/err.txt"; fail=1; return
  fi
  if ! grep -q '^Corroborated ' "$TMP/out.txt"; then
    printf '  FAIL %-58s exit=%s with no verdict to read\n' "$label" "$got"
    show "$TMP/out.txt"; fail=1; return
  fi
  if { [ "$mode" = present ] && grep -qF -- "$want_text" "$TMP/out.txt"; } \
    || { [ "$mode" = absent ] && ! grep -qF -- "$want_text" "$TMP/out.txt"; }; then
    printf '  ok   %-58s exit=%s\n' "$label" "$got"
  else
    printf '  FAIL %-58s (%s "%s")\n' "$label" "$mode" "$want_text"
    show "$TMP/out.txt"; fail=1
  fi
}

echo "corroborate selftest"
expect 1 "both vantages saw it die -> stays dead"            agree-ours.json    agree-theirs.json
expect 0 "only one vantage saw it -> downgraded"             disagree-ours.json disagree-theirs.json

# ---------------------------------------------------------------------------
# #717 ACCEPT CASE, WRITTEN BEFORE THE JOIN CHANGED: TODAY'S DECLARATIONS CORROBORATE AS THEY DID.
#
# The join moves from the URL alone to (url, request). The failure this repo keeps repeating is a
# guard written for bad input that starts refusing good input, so the good input is pinned first,
# and it is the real registry rather than a sample: every (skill, url) job check-datasets.js would
# build today, each row carrying the request identity check-datasets.js would give it. On
# 2026-12-28 that is 957 declarations over 945 distinct URLs, with 11 URLs declared by two skills
# and one declared probe (gnomad's POST); registry-reports.mjs counts it afresh on every run.
#
# Both vantages dead: every row confirms, the shared URLs included. Ours dead and theirs answering
# every request: every row is downgraded as a real disagreement, not as a different question.
node .github/fixtures/corroborate-selftest/registry-reports.mjs "$TMP" "$NOW" "$MINUS_1H"
REG_DECL=$(node -p 'require(process.argv[1]).declarations' "$TMP/registry-stats.json")
REG_SHARED=$(node -p 'require(process.argv[1]).sharedUrls' "$TMP/registry-stats.json")
REG_PROBES=$(node -p 'require(process.argv[1]).declaredProbes' "$TMP/registry-stats.json")
echo "  ..   registry: $REG_DECL declarations, $REG_SHARED shared URLs, $REG_PROBES declared probe(s)"
# The case only says what it claims while the registry holds both kinds it is about.
assert_json 1 "registry: it holds shared URLs and a declared probe" registry-ours-dead.json registry-theirs-dead.json \
  "$REG_SHARED >= 1 && $REG_PROBES >= 1 && r.dead.some((d) => typeof d.request === 'string')"
assert_json 1 "registry: every declaration both vantages saw dead confirms" registry-ours-dead.json registry-theirs-dead.json \
  "r.corroboration.confirmedDead === $REG_DECL && r.corroboration.downgraded === 0 && r.corroboration.ourDead === $REG_DECL"
assert_json 0 "registry: every declaration the other side reached downgrades" registry-ours-dead.json registry-theirs-ok.json \
  "r.corroboration.confirmedDead === 0 && r.corroboration.downgraded === $REG_DECL
   && r.inconclusive.every((d) => /two networks disagree/.test(d.reason) && /^reached it/.test(d.disagreement.theirsSaid))"

# ---------------------------------------------------------------------------
# #717: TWO FINDINGS AT ONE URL ARE ONE FINDING ONLY WHEN THEY ANSWER THE SAME REQUEST.
#
# The join was on the URL alone, so the auditor's three reproductions all went through the real
# CLI: a declared-probe POST failure confirmed by a default-probe failure at the same URL, confirmed
# again by ANOTHER skill's default GET failure there, and a default success counted as disagreement
# with a POST failure.
#
# A report carries request identity when it has an `okRequests` array (check-datasets.js writes one
# on every report since #717, empty or not). Each case is derived from `agree-*`, the accepted pair
# at the top of this file, given `okRequests: []` and then one change to the request a row answers.
# The pair WITHOUT `okRequests` is a report from before #717, and the transition cases below say
# what that means.
POST_REQ='POST sha256:0123456789abcdef'
derive agree-ours.json   id-ours.json   'o.okRequests = [];'
derive agree-theirs.json id-theirs.json 'o.okRequests = [];'
expect 1 "#717 both sides carrying identity, default probes -> confirmed" id-ours.json id-theirs.json
# The accept direction: the same declared request on both sides confirms, as it always did.
derive id-ours.json   req-post-ours.json   "o.dead[0].request = '$POST_REQ';"
derive id-theirs.json req-post-theirs.json "o.dead[0].request = '$POST_REQ';"
assert_json 1 "#717 same declared request on both sides -> confirmed" req-post-ours.json req-post-theirs.json \
  "r.corroboration.confirmedDead === 1 && r.dead[0].request === '$POST_REQ' && r.dead[0].alsoDeadAt.status === 404"
# POST failure here, default failure there.
assert_json 0 "#717 POST failure vs default failure -> inconclusive" req-post-ours.json id-theirs.json \
  "r.corroboration.confirmedDead === 0 && r.corroboration.downgraded === 1
   && /a different request is a different question/.test(r.inconclusive[0].reason)
   && r.inconclusive[0].disagreement.ourRequest === '$POST_REQ'
   && JSON.stringify(r.inconclusive[0].disagreement.theirRequests) === JSON.stringify(['default'])"
# The mirror: a default failure here is not confirmed by a POST failure there.
assert_json 0 "#717 default failure vs POST failure -> inconclusive" id-ours.json req-post-theirs.json \
  "r.corroboration.confirmedDead === 0 && /a different request is a different question/.test(r.inconclusive[0].reason)"
# Another skill's GET at the same URL: the other vantage's only finding there is skill `other`'s
# default probe, so our `gone` POST has no counterpart.
derive id-theirs.json req-crossskill-theirs.json "o.dead[0].slug = 'other';"
assert_json 0 "#717 another skill's GET failure does not confirm a POST" req-post-ours.json req-crossskill-theirs.json \
  "r.corroboration.confirmedDead === 0 && /a different request is a different question/.test(r.inconclusive[0].reason)"
# The same two skills, with the other vantage ALSO reporting that our POST answered there. Now it
# did answer our question, and differently: that is a real disagreement again, and says so.
derive req-crossskill-theirs.json req-crossskill-postok-theirs.json \
  "o.okUrls.push(o.dead[0].url); o.okRequests = [{ url: o.dead[0].url, request: '$POST_REQ' }];"
assert_json 0 "#717 ...unless that vantage reached our POST: a disagreement" req-post-ours.json req-crossskill-postok-theirs.json \
  "r.corroboration.confirmedDead === 0 && /two networks disagree/.test(r.inconclusive[0].reason)
   && /^reached it/.test(r.inconclusive[0].disagreement.theirsSaid)"
# A default SUCCESS beside a POST failure says nothing about the POST.
derive id-theirs.json req-defaultok-theirs.json "o.okUrls.push(o.dead[0].url); o.dead = [];"
assert_json 0 "#717 default success vs POST failure -> different question" req-post-ours.json req-defaultok-theirs.json \
  "r.corroboration.confirmedDead === 0 && !/two networks disagree/.test(r.inconclusive[0].reason)
   && /a different request is a different question/.test(r.inconclusive[0].reason)"
# Its control: the same success beside a DEFAULT failure is still the disagreement it was.
assert_json 0 "#717 ...and beside a default failure it is still a disagreement" id-ours.json req-defaultok-theirs.json \
  "/two networks disagree/.test(r.inconclusive[0].reason) && /^reached it/.test(r.inconclusive[0].disagreement.theirsSaid)"
# `okUrls` stays a list of strings, and `okRequests` says which of its entries were NOT the default.
# So a URL answered only by a declared POST is not a default success, and a URL answered both ways
# is. Both directions, because a reader that counts wrongly gets one of them wrong.
derive id-theirs.json req-postonly-ok-theirs.json \
  "o.okUrls.push(o.dead[0].url); o.okRequests = [{ url: o.dead[0].url, request: '$POST_REQ' }]; o.dead = [];"
assert_json 0 "#717 a declared success says nothing about the default probe" id-ours.json req-postonly-ok-theirs.json \
  "/a different request is a different question/.test(r.inconclusive[0].reason)"
derive req-postonly-ok-theirs.json req-bothways-ok-theirs.json "o.okUrls.push(o.okUrls[o.okUrls.length - 1]);"
assert_json 0 "#717 a URL answered both ways answered the default too" id-ours.json req-bothways-ok-theirs.json \
  "/two networks disagree/.test(r.inconclusive[0].reason) && /^reached it/.test(r.inconclusive[0].disagreement.theirsSaid)"

# THE TRANSITION: A REPORT FROM BEFORE #717 IS REQUEST-UNKNOWN, NOT REQUEST-DEFAULT. The checker
# already sent gnomad's approved POST before #717 and stripped its identity, so an old row with no
# `request` may BE that POST. With either side lacking `okRequests` the join is on the URL alone, as
# main did — otherwise an old record of the POST and a new record of the same POST read as
# different requests and a real death is downgraded (audit of #736, finding 5).
assert_json 1 "#717 transition: a legacy report joins a new POST on the URL" req-post-ours.json agree-theirs.json \
  "r.corroboration.confirmedDead === 1"
assert_json 1 "#717 transition: ...in either direction" agree-ours.json req-post-theirs.json \
  "r.corroboration.confirmedDead === 1"
# And a legacy success is read as reaching the URL, whatever it asked: the disagreement main reported.
derive agree-theirs.json legacy-ok-theirs.json "o.okUrls.push(o.dead[0].url); o.dead = [];"
assert_json 0 "#717 transition: a legacy success is a disagreement, as on main" req-post-ours.json legacy-ok-theirs.json \
  "/two networks disagree/.test(r.inconclusive[0].reason)"
# A row naming a request in a report with no `okRequests` half-carries the field: refused.
derive agree-theirs.json half-id-theirs.json "o.dead[0].request = '$POST_REQ';"
expect_msg 2 "#717 a request on a row with no okRequests -> refused" agree-ours.json half-id-theirs.json \
  "carrying a request, but no okRequests array"

# AGAINST A v2 BASIS, which lists URLs and no requests and has only ever meant the default probe. It
# confirms a default-probe row of ours asked no other way here.
assert_json 1 "#717 v2: a default row asked one way here confirms" id-ours.json v2-agree-theirs.json \
  "r.corroboration.confirmedDead === 1"
# A declared-probe row against it is inconclusive: one request here says nothing about which
# request the scheduled run made (audit of #736, finding 2).
assert_json 0 "#717 v2: a declared-probe row cannot be confirmed" req-post-ours.json v2-agree-theirs.json \
  "r.corroboration.confirmedDead === 0 && /the request it found dead is unknown/.test(r.inconclusive[0].reason)"
# A default row asked two ways here — our default failed, another skill's POST at the same URL
# answered — is ambiguous too.
derive id-ours.json req-twoways-ours.json \
  "o.okUrls.push(o.dead[0].url); o.okRequests = [{ url: o.dead[0].url, request: '$POST_REQ' }];"
assert_json 0 "#717 v2: a URL asked two ways here cannot be confirmed" req-twoways-ours.json v2-agree-theirs.json \
  "r.corroboration.confirmedDead === 0 && /asked it 2 different ways/.test(r.inconclusive[0].reason)"
# A legacy ours against v2 reads every row as default, which is how this compared before #717.
expect 1 "#717 v2: a legacy ours still confirms"            agree-ours.json    v2-agree-theirs.json

# DUPLICATE ROWS AT ONE KEY DO NOT MAKE THE VERDICT DEPEND ON ROW ORDER (audit of #736, finding 4).
# Two skills sharing a URL are two rows at one (url, request). Every row is kept and read; with
# identity on both sides the confirmation quotes the same skill's rows, else all of them, first by
# status then reason. A legacy comparison quotes the last row at the URL, which is what main kept.
derive id-theirs.json dup-a-theirs.json \
  "o.dead = [{ slug: 'zz', url: o.dead[0].url, status: 410, reason: 'HTTP 410' }, o.dead[0]];"
derive id-theirs.json dup-b-theirs.json \
  "o.dead = [o.dead[0], { slug: 'zz', url: o.dead[0].url, status: 410, reason: 'HTTP 410' }];"
assert_json 1 "#717 duplicate rows at one key: quotes the same skill's row" id-ours.json dup-a-theirs.json \
  "r.corroboration.confirmedDead === 1 && r.dead[0].alsoDeadAt.status === 404"
assert_json 1 "#717 ...and the same in the other order" id-ours.json dup-b-theirs.json \
  "r.corroboration.confirmedDead === 1 && r.dead[0].alsoDeadAt.status === 404"
derive id-ours.json dup-other-ours.json "o.dead[0].slug = 'nomatch';"
assert_json 1 "#717 no same-skill row: the first by status, either order" dup-other-ours.json dup-a-theirs.json \
  "r.dead[0].alsoDeadAt.status === 404"
assert_json 1 "#717 ...the other order quotes the same row" dup-other-ours.json dup-b-theirs.json \
  "r.dead[0].alsoDeadAt.status === 404"

# And a same-skill row that is NOT first by slug is still the one quoted, in either order.
derive id-ours.json dup-zz-ours.json "o.dead[0].slug = 'zz'; o.dead[0].status = 410; o.dead[0].reason = 'HTTP 410';"
assert_json 1 "#717 the same skill's row is quoted even when not first by slug" dup-zz-ours.json dup-a-theirs.json \
  "r.dead[0].alsoDeadAt.status === 410"
assert_json 1 "#717 ...in the other order too" dup-zz-ours.json dup-b-theirs.json \
  "r.dead[0].alsoDeadAt.status === 410"

# SAME-SKILL DUPLICATES (#736 audit, round 2): two rows from the SAME skill at one key, 404 and 410.
# The quoted row was whichever came first; now it is the first by status, in either order.
derive id-theirs.json samedup-a-theirs.json \
  "o.dead = [{ ...o.dead[0], status: 410, reason: 'HTTP 410' }, o.dead[0]];"
derive id-theirs.json samedup-b-theirs.json \
  "o.dead = [o.dead[0], { ...o.dead[0], status: 410, reason: 'HTTP 410' }];"
assert_json 1 "#717 same-skill duplicates: first by status, one order" id-ours.json samedup-a-theirs.json \
  "r.dead[0].alsoDeadAt.status === 404"
assert_json 1 "#717 ...and the other" id-ours.json samedup-b-theirs.json \
  "r.dead[0].alsoDeadAt.status === 404"
# Legacy: the last row at the URL, as main quoted it.
derive samedup-a-theirs.json legacy-samedup-a-theirs.json 'delete o.okRequests;'
derive samedup-b-theirs.json legacy-samedup-b-theirs.json 'delete o.okRequests;'
assert_json 1 "#717 legacy duplicates quote the last row, as on main" agree-ours.json legacy-samedup-a-theirs.json \
  "r.dead[0].alsoDeadAt.status === 404"
assert_json 1 "#717 ...in either order" agree-ours.json legacy-samedup-b-theirs.json \
  "r.dead[0].alsoDeadAt.status === 410"
# A malformed reason on one duplicate could flip --json between a verdict and a serialiser fault by
# row order. Every row is validated before any is chosen, so both orders refuse.
derive samedup-a-theirs.json badreason-theirs.json "o.dead[0].reason = { nested: { deeper: true } };"
expect_msg 2 "#717 a non-string reason on any dead row -> refused" id-ours.json badreason-theirs.json \
  "whose reason is not a string"
derive samedup-a-theirs.json badstatus-theirs.json "o.dead[0].status = '404';"
expect_msg 2 "#717 a non-integer status on any dead row -> refused" id-ours.json badstatus-theirs.json \
  "whose status is not an integer"

# A v2 BASIS AT A URL THE REGISTRY ASKS WITH A DECLARED PROBE (#736 audit, round 2). The basis names
# no request, so its listed URL may be any request's failure: a published POST failure confirmed a
# local default-probe failure. Now nothing is confirmed at such a URL from v2 — including the same
# POST on both sides, which is a #724-style gap and pinned as one. Uses gnomad's real API URL, which
# the registry asks with a declared POST; the precondition is asserted so the case cannot pass after
# that probe is removed.
GNOMAD_API='https://gnomad.broadinstitute.org/api'
node --input-type=module -e "
  import { parseDatasetProbes } from './scripts/lib.js';
  import yaml from 'js-yaml'; import fs from 'node:fs';
  const fm = yaml.load(fs.readFileSync('skills/gnomad/SKILL.md', 'utf8').match(/^---\\s*\\n([\\s\\S]*?)\\n---/)[1]);
  if (!parseDatasetProbes(fm.dataset_probes, fm.datasets).probes.has('$GNOMAD_API')) process.exit(1);
" && echo "  ok   precondition: the registry declares a probe for $GNOMAD_API" \
  || { echo "  FAIL precondition: the registry no longer declares a probe for $GNOMAD_API"; fail=1; }
derive id-ours.json gnomad-default-ours.json "o.dead[0].url = '$GNOMAD_API'; o.dead[0].slug = 'other';"
derive v2-agree-theirs.json v2-gnomad-theirs.json "o.deadUrls = ['$GNOMAD_API']; o.deadSample[0].url = '$GNOMAD_API';"
assert_json 0 "#717 v2: a listed URL with a declared probe does not confirm a default row" gnomad-default-ours.json v2-gnomad-theirs.json \
  "r.corroboration.confirmedDead === 0 && /unknown in v2/.test(r.inconclusive[0].reason)"
derive gnomad-default-ours.json gnomad-post-ours.json "o.dead[0].slug = 'gnomad'; o.dead[0].request = '$POST_REQ';"
assert_json 0 "KNOWN GAP (#724-style): the same POST on both sides via v2 is inconclusive" gnomad-post-ours.json v2-gnomad-theirs.json \
  "r.corroboration.confirmedDead === 0 && /unknown in v2/.test(r.inconclusive[0].reason)"
# A REGISTRY THIS SCRIPT CANNOT READ is not a registry with no declared probes: refused, not confirmed.
mkdir -p "$TMP/no-skills"
CORROBORATE_SKILLS_DIR="$TMP/no-skills" node scripts/corroborate.js --ours "$TMP/id-ours.json" --theirs "$TMP/v2-agree-theirs.json" \
  >"$TMP/out.txt" 2>"$TMP/err.txt"
got=$?
if [ "$got" = 2 ] && [ ! -s "$TMP/out.txt" ] && grep -q "cannot read the registry" "$TMP/err.txt"; then
  printf '  ok   %-58s exit=%s\n' "#717 v2 with an unreadable registry -> refused" "$got"
else
  printf '  FAIL %-58s exit=%s, wanted 2\n' "#717 v2 with an unreadable registry -> refused" "$got"; show "$TMP/err.txt"; fail=1
fi
# Also for a legacy ours, which main would have confirmed: the registry, not the report, says how the
# URL is asked.
derive gnomad-default-ours.json gnomad-legacy-ours.json 'delete o.okRequests;'
assert_json 0 "#717 v2: ...and for a legacy ours" gnomad-legacy-ours.json v2-gnomad-theirs.json \
  "r.corroboration.confirmedDead === 0"

# MALFORMED FIELDS REFUSE. Each would otherwise be read as some request or some URL, and exit 1 is
# the code for a confirmed death — a malformed row must never reach it.
derive id-theirs.json req-null-theirs.json "o.dead[0].request = null;"
expect_msg 2 "#717 a null request -> refused, not read as default" id-ours.json req-null-theirs.json \
  "whose request is not in the producer's format"
derive id-ours.json req-num-ours.json "o.dead[0].request = 5;"
expect_msg 2 "#717 a numeric request on ours -> refused" req-num-ours.json id-theirs.json \
  "whose request is not in the producer's format"
derive id-theirs.json req-empty-theirs.json "o.inconclusive = [{ slug: 'x', url: 'https://h9.test/x', request: '' }];"
expect_msg 2 "#717 an empty request on an inconclusive row -> refused" id-ours.json req-empty-theirs.json \
  "inconclusive entry at index 0 whose request is not in the producer's format"
# The literal string "default" is this file's internal name for an absent field. A producer never
# writes it, and reading it as the default probe would let a row alias that key (audit finding 3).
derive id-theirs.json req-literal-default-theirs.json "o.dead[0].request = 'default';"
expect_msg 2 "#717 a literal request \"default\" -> refused" id-ours.json req-literal-default-theirs.json \
  "whose request is not in the producer's format"
derive id-theirs.json req-lowercase-theirs.json "o.dead[0].request = 'post sha256:0123456789abcdef';"
expect_msg 2 "#717 a request not in the producer's exact format -> refused" id-ours.json req-lowercase-theirs.json \
  "whose request is not in the producer's format"
derive id-theirs.json req-okreq-type-theirs.json "o.okRequests = {};"
expect_msg 2 "#717 a non-array okRequests -> refused" id-ours.json req-okreq-type-theirs.json \
  "has a okRequests that is not an array"
derive id-theirs.json req-okreq-row-theirs.json "o.okRequests = [null];"
expect_msg 2 "#717 a null okRequests entry -> refused" id-ours.json req-okreq-row-theirs.json \
  "okRequests entry at index 0 that is not a row"
derive id-theirs.json req-okreq-badid-theirs.json \
  "o.okRequests = [{ url: o.okUrls[0], request: 'default' }];"
expect_msg 2 "#717 an okRequests entry whose request is \"default\" -> refused" id-ours.json req-okreq-badid-theirs.json \
  "okRequests entry at index 0 that is not a row"
derive id-theirs.json req-okreq-orphan-theirs.json \
  "o.okRequests = [{ url: 'https://h9.test/never-listed', request: '$POST_REQ' }];"
expect_msg 2 "#717 an okRequests entry okUrls does not list -> refused" id-ours.json req-okreq-orphan-theirs.json \
  "for a URL its okUrls lists fewer times"
derive id-theirs.json req-okreq-nourls-theirs.json \
  "delete o.okUrls; o.okRequests = [];"
expect_msg 2 "#717 okRequests with no okUrls -> refused" id-ours.json req-okreq-nourls-theirs.json \
  "has an okRequests but no okUrls array"
# A BLANK URL, AN UNNAMED UNPROBED ROW, AN UNSAFE COUNT (#736 audit round 2; all three also exit 1
# on main). Each refuses: exit 1 is reserved for a verdict about a dataset.
derive agree-ours.json   blankurl-ours.json   "o.dead[0].url = ' ';"
derive agree-theirs.json blankurl-theirs.json "o.dead[0].url = ' ';"
expect_msg 2 "a whitespace-only url on both sides -> refused" blankurl-ours.json blankurl-theirs.json \
  "dead entry at index 0 with no url string"
derive disagree-ours.json emptyunprobed-ours.json 'o.dead = []; o.unprobed = [{}];'
expect_msg 2 "an unprobed row naming nothing -> refused, not exit 1" emptyunprobed-ours.json disagree-theirs.json \
  "unprobed entry at index 0 without a slug and a reason"
derive v2-agree-theirs.json v2-unsafe-theirs.json \
  "o.deadUrlsFiltered = 2 ** 53; o.counts.dead = 2 ** 53;"
expect_msg 2 "a count past 2**53 in a v2 basis -> refused" agree-ours.json v2-unsafe-theirs.json \
  "is not a count"
# Every count safe on its own, but the sum past 2**53: the identity would compare a rounded sum.
derive v2-agree-theirs.json v2-unsafesum-theirs.json \
  "o.deadUrlsFiltered = Number.MAX_SAFE_INTEGER; o.counts.dead = Number.MAX_SAFE_INTEGER;"
expect_msg 2 "counts whose sum passes 2**53 -> refused" agree-ours.json v2-unsafesum-theirs.json \
  "where integers are not exact"
# A CLOSED OUTPUT PIPE: the reader goes away before the verdict is written. EPIPE was an unhandled
# error and exit 1, with no verdict delivered (also on main). Now exit 2 and a named refusal.
( sleep 0.5; node scripts/corroborate.js --ours "$TMP/agree-ours.json" --theirs "$TMP/agree-theirs.json" 2>"$TMP/epipe.err" ) | true
epipe=${PIPESTATUS[0]}
if [ "$epipe" = 2 ] && grep -q "could not write the verdict" "$TMP/epipe.err"; then
  printf '  ok   %-58s exit=%s\n' "a closed stdout -> exit 2, not 1" "$epipe"
else
  printf '  FAIL %-58s exit=%s, wanted 2\n' "a closed stdout -> exit 2, not 1" "$epipe"; show "$TMP/epipe.err"; fail=1
fi
# A DEAD ROW WITH NO URL. On main two of them, one each side, joined on `undefined` and confirmed
# each other with exit 1 (audit finding 3; pre-existing, refused here because exit 1 is a verdict).
derive agree-ours.json   nourl-ours.json   'delete o.dead[0].url;'
derive agree-theirs.json nourl-theirs.json 'delete o.dead[0].url;'
expect_msg 2 "a dead row with no url on both sides -> refused, not confirmed" nourl-ours.json nourl-theirs.json \
  "dead entry at index 0 with no url string"
derive agree-theirs.json emptyurl-theirs.json "o.dead[0].url = '';"
expect_msg 2 "a dead row with an empty url -> refused" agree-ours.json emptyurl-theirs.json \
  "dead entry at index 0 with no url string"
# The two blanket refusals assert their host COUNT. They checked the exit code alone for two rounds,
# which cannot tell one guard from another and cannot tell either from a crash; the count is the
# whole point of having both cases.
expect_msg 2 "corroborator failed across 3 hosts -> refused"  agree-ours.json    blanket-theirs.json \
  "report has 3 unrelated hosts"
# A 404 or 410 is a host answering about one path; three of them on unrelated hosts are three
# removals, not a blocked network. Both vantages agreeing must confirm them, not refuse.
expect 1 "3 unrelated hosts, all 404, both agree -> dead"   path404-ours.json  path404-theirs.json
# 410 is in that exemption beside 404 and nothing reached it: deleting 410 from PATH_LEVEL_STATUSES
# left the suite green. Same three unrelated hosts, answering Gone instead of Not Found.
to410 () { # <src.json> <dst.json>
  derive "$1" "$2" 'for (const r of o.dead || []) if (r && r.status === 404) { r.status = 410; r.reason = "HTTP 410"; }'
}
to410 path404-ours.json   path410-ours.json
to410 path404-theirs.json path410-theirs.json
expect 1 "3 unrelated hosts, all 410, both agree -> dead"   path410-ours.json  path410-theirs.json
# But not outright exempt: a shared CDN or proxy can 404 every name. At six unrelated hosts a
# path-level status counts as a blanket like any other.
expect_msg 2 "6 unrelated hosts, all 404 -> refused as a blanket" path404x6-ours.json path404x6-theirs.json \
  "report has 6 unrelated hosts"
# A report carrying `recovered` rows (see #691), against a vantage whose only death is on another
# URL. These two fixtures differ only by the presence of the `recovered` key and give the SAME
# answer, and since #693 that is a statement about WHERE the recovered rows count rather than
# whether they do. With them, the other vantage spans three hosts on HTTP 403; but nothing here is a
# confirmation, so there is no shared blanket to withhold one for, and ours
# is downgraded exactly as without them. Counting recovered rows into the whole-night refusal — the
# version tried in #691 and withdrawn — refuses the first of these, so this pair still catches it.
expect 0 "a report carrying recovered rows reads like one without" agree-ours.json settled-blanket-theirs.json
expect 0 "the same report with the recovered key absent"           agree-ours.json settled-blanket-hidden-theirs.json

# ---------------------------------------------------------------------------
# #693: A BLANKET THE SETTLE PASS PARTLY CLEARED, AND THE DEATHS IT MUST NOT TAKE WITH IT.
#
# The rule: recovered rows count, at the status they first failed with, toward each side's hosts on
# that status; a confirmation is withheld only when both sides failed this URL with the same status
# and the hosts they failed with it overlap, away from this URL's host, in at least the signature's
# threshold minus one — a blanket COMMON to both; a night where every confirmation was withheld
# refuses, as a blanket always has. The withdrawn version refused the whole night whenever either
# side crossed the threshold.
#
# THE ISSUE'S THREE REPRODUCTIONS FIRST: each confirmed by both vantages, each refused by the
# withdrawn version. One side flapping is not two networks failing.
# EVERY CASE HERE CARRIES REQUEST IDENTITY (`okRequests`), because the withholding is off for a report
# that predates it: recovered rows cannot be matched to the request that failed, so a legacy comparison
# runs exactly as main did. The legacy cases at the end of this block pin that.
derive path404-ours.json   idp404-ours.json     'o.okRequests = [];'
derive path404-theirs.json idp404-theirs.json   'o.okRequests = [];'
derive blanket-theirs.json idblanket-theirs.json 'o.okRequests = [];'
flaps () { # <src> <dst> <status> <reason> <host>...  — append one recovered row per host
  local src=$1 dst=$2 st=$3 rs=$4; shift 4
  derive "$src" "$dst" "o.recovered = (o.recovered || []).concat('$*'.split(' ').map((h) => ({ slug: 'flap-' + h, url: 'https://' + h + '/f', firstStatus: $st, firstReason: '$rs', settledStatus: 200 })));"
}
flaps idp404-ours.json flap404-ours.json 404 'HTTP 404' h4.test h5.test h6.test
assert_json 1 "#693 three 404s both saw, plus three 404 flaps here -> 3 confirmed" flap404-ours.json idp404-theirs.json \
  'r.corroboration.confirmedDead === 3 && r.corroboration.downgraded === 0'
flaps idp404-theirs.json flap404-theirs.json 404 'HTTP 404' h4.test h5.test h6.test
assert_json 1 "#693 ...and the same with the flaps on the other side" idp404-ours.json flap404-theirs.json \
  'r.corroboration.confirmedDead === 3 && r.corroboration.downgraded === 0'
derive idblanket-theirs.json two403-theirs.json 'o.dead = o.dead.slice(0, 2);'
derive two403-theirs.json two403-flap-ours.json \
  "o.checkedAt = '$NOW'; o.recovered = [{ slug: 'c', url: 'https://h3.test/f', firstStatus: 403, firstReason: 'HTTP 403', settledStatus: 200 }];"
assert_json 1 "#693 two 403s both saw, plus one 403 flap here -> 2 confirmed" two403-flap-ours.json two403-theirs.json \
  'r.corroboration.confirmedDead === 2'
flaps id-ours.json html-flap-ours.json 200 'an HTML login page' h4.test h5.test h6.test
assert_json 1 "#693 one 404 both saw, plus three HTML-200 flaps -> confirmed" html-flap-ours.json id-theirs.json \
  'r.corroboration.confirmedDead === 1'
# THE GAP ITSELF: both vantages failing 403 across three hosts, each settle pass clearing one. Each
# side's `dead` is two hosts, under the threshold, so the whole-night guard saw nothing and the two
# confirmed each other — exit 1 on main. Now the two share 403 on h1, h2 and h3 and nothing survives.
assert_json 1 "#693 control: without the flaps the two 403s still confirm" two403-theirs.json two403-theirs.json \
  'r.corroboration.confirmedDead === 2'
derive two403-flap-ours.json two403-flap-theirs.json "o.checkedAt = '$MINUS_1H';"
expect_msg 2 "#693 a blanket both settle passes partly cleared -> refused" two403-flap-ours.json two403-flap-theirs.json \
  "once the rows their settle passes cleared are counted"
# The same gap with an independent death beside it: the death confirms and is reported, the two
# 403s are withheld and say why.
derive two403-flap-ours.json mixed-ours.json \
  "o.dead.push({ slug: 'real', url: 'https://h9.test/gone.csv', status: 404, reason: 'HTTP 404' });"
derive two403-flap-theirs.json mixed-theirs.json \
  "o.dead.push({ slug: 'real', url: 'https://h9.test/gone.csv', status: 404, reason: 'HTTP 404' });"
assert_json 1 "#693 ...an independent death beside it still confirms" mixed-ours.json mixed-theirs.json \
  "r.corroboration.confirmedDead === 1 && r.dead[0].slug === 'real' && r.corroboration.downgraded === 2
   && r.inconclusive.every((d) => d.disagreement.blanket && d.disagreement.blanket.status === 'HTTP 403'
     && /failed the same URLs with HTTP 403 at 3 unrelated hosts/.test(d.reason))"
# A BLANKET IS WITHHELD ONLY WHEN IT IS COMMON TO BOTH VANTAGES (audit of #736, finding 1): the same
# status on both sides, and the hosts each side failed with it — dead plus recovered — overlapping,
# away from this URL's host, in at least the threshold minus one. The first cut tested each side
# alone, and these two inputs refused deaths both vantages confirmed; main confirmed both.
#
# The same persistent 404 on both sides, plus five recovered 404s on hosts the two do not share: each
# side spans six hosts on 404 alone, and they share nothing but the finding's own host.
flaps id-ours.json   disjoint-ours.json   404 'HTTP 404' a1.test a2.test a3.test a4.test a5.test
flaps id-theirs.json disjoint-theirs.json 404 'HTTP 404' b1.test b2.test b3.test b4.test b5.test
assert_json 1 "#693 unrelated 404 flaps on each side do not withhold a shared 404" disjoint-ours.json disjoint-theirs.json \
  'r.corroboration.confirmedDead === 1'
# A 404 here and a 410 there, each side with flaps of its own status on the SAME five hosts: a
# shared host set but two statuses, which is not one blanket.
flaps id-ours.json   s404-ours.json   404 'HTTP 404' a1.test a2.test a3.test a4.test a5.test
derive id-theirs.json s410-base-theirs.json 'o.dead[0].status = 410; o.dead[0].reason = "HTTP 410";'
flaps s410-base-theirs.json s410-theirs.json 410 'HTTP 410' a1.test a2.test a3.test a4.test a5.test
assert_json 1 "#693 a 404 here and a 410 there are not one blanket" s404-ours.json s410-theirs.json \
  'r.corroboration.confirmedDead === 1'
# The positive control on 404: the same five flaps on BOTH sides is a common blanket of six hosts
# with the finding's own, at 404's threshold, and the confirmation is withheld.
flaps id-theirs.json shared404-theirs.json 404 'HTTP 404' a1.test a2.test a3.test a4.test a5.test
expect_msg 2 "#693 the same six 404 hosts on both sides -> refused" s404-ours.json shared404-theirs.json \
  "failed the same URLs with HTTP 404 at 6 unrelated hosts"
# The threshold boundary: one host short. Four shared flaps make five common hosts with the finding,
# one under 404's six, so the death confirms.
flaps id-theirs.json shared404x4-theirs.json 404 'HTTP 404' a1.test a2.test a3.test a4.test
assert_json 1 "#693 one host short of a common blanket -> confirmed" s404-ours.json shared404x4-theirs.json \
  'r.corroboration.confirmedDead === 1'
# On 403: each side has two persistent 403s and one recovered 403, but the recovered hosts differ.
# For each finding the other side shares one other host, under 403's threshold minus one.
derive two403-flap-ours.json two403-otherflap-theirs.json \
  "o.checkedAt = '$MINUS_1H'; o.recovered[0].url = 'https://h4.test/f';"
assert_json 1 "#693 two 403 blankets sharing too few hosts -> confirmed" two403-flap-ours.json two403-otherflap-theirs.json \
  'r.corroboration.confirmedDead === 2'
# ORDER-INDEPENDENT WITH DUPLICATES (audit finding 4): a second row at h1's key on the other side,
# on 404, means not every row there is explained by the common 403 blanket, so h1 confirms and h2
# is withheld — in either order of the two rows.
derive two403-flap-theirs.json dupkey-a-theirs.json \
  "o.dead = [{ slug: 'zz', url: 'https://h1.test/f', status: 404, reason: 'HTTP 404' }, ...o.dead];"
derive two403-flap-theirs.json dupkey-b-theirs.json \
  "o.dead = [...o.dead, { slug: 'zz', url: 'https://h1.test/f', status: 404, reason: 'HTTP 404' }];"
assert_json 1 "#693 duplicate rows at one key: same verdict in one order" two403-flap-ours.json dupkey-a-theirs.json \
  "r.corroboration.confirmedDead === 1 && r.dead[0].url === 'https://h1.test/f' && r.corroboration.downgraded === 1"
assert_json 1 "#693 ...and in the other" two403-flap-ours.json dupkey-b-theirs.json \
  "r.corroboration.confirmedDead === 1 && r.dead[0].url === 'https://h1.test/f' && r.corroboration.downgraded === 1"
# The partly-cleared blanket on ONE side against a working vantage: unconfirmed, so inconclusive —
# exactly as before, because the other vantage reached both URLs.
derive two403-flap-ours.json gap-ok-theirs.json \
  "o.checkedAt = '$MINUS_1H'; o.okUrls = ['https://h1.test/f', 'https://h2.test/f', 'https://h3.test/f']; o.dead = []; o.recovered = [];"
assert_json 0 "#693 a partly-cleared blanket the other side reached -> inconclusive" two403-flap-ours.json gap-ok-theirs.json \
  'r.corroboration.confirmedDead === 0 && r.corroboration.downgraded === 2
   && r.inconclusive.every((d) => /two networks disagree/.test(d.reason))'
# AGAINST A v2 BASIS the other side has no statuses and no recovered rows, so it shares no blanket,
# and the confirmation stands as it did before #693. That is #724's gap carried forward, pinned so
# that closing #724 shows up here too.
derive v2-agree-theirs.json v2-two403-theirs.json \
  "o.deadUrls = ['https://h1.test/f', 'https://h2.test/f']; o.counts.dead = 2;"
assert_json 1 "KNOWN GAP #724: a blanket here against a v2 basis still confirms" two403-flap-ours.json v2-two403-theirs.json \
  'r.corroboration.confirmedDead === 2'
# SAME HOSTS, DIFFERENT FAILURES ARE NOT A COMMON BLANKET (#736 audit, round 2). Both sides persist
# at 404 on the target; on five other hosts ours recovered /left and reached /right, theirs the
# reverse. Overlapping HOSTS called that a shared blanket and refused; the failures share no URL, so
# the death confirms — as on main.
lr () { # <src> <dst> <failed-path> <reached-path>
  derive "$1" "$2" "o.recovered = ['a1','a2','a3','a4','a5'].map((h) => ({ slug: 'f-' + h, url: 'https://' + h + '.test/$3', firstStatus: 404, firstReason: 'HTTP 404', settledStatus: 200 })); o.okUrls = o.okUrls.concat(['a1','a2','a3','a4','a5'].flatMap((h) => ['https://' + h + '.test/$3', 'https://' + h + '.test/$4']));"
}
lr id-ours.json   lr-ours.json   left right
lr id-theirs.json lr-theirs.json right left
assert_json 1 "#693 /left recovered here, /right there, on the same hosts -> confirmed" lr-ours.json lr-theirs.json \
  'r.corroboration.confirmedDead === 1'
# Its control: the same five recovered URLs on BOTH sides is a common blanket, and refuses.
lr id-theirs.json lr-same-theirs.json left right
expect_msg 2 "#693 ...and the same /left on both sides -> refused" lr-ours.json lr-same-theirs.json \
  "failed the same URLs with HTTP 404 at 6 unrelated hosts"
# The same URLs failed with a DIFFERENT status on the other side are not the same failures: /left
# recovered at 404 here and at 403 there, on all five hosts, shares no failure with this 404.
derive lr-same-theirs.json lr-403-theirs.json 'for (const r of o.recovered) { r.firstStatus = 403; r.firstReason = "HTTP 403"; }'
assert_json 1 "#693 the same URLs failed with another status there -> confirmed" lr-ours.json lr-403-theirs.json \
  'r.corroboration.confirmedDead === 1'
# ALTERNATE PORTS ON THE TARGET'S OWN HOST ARE ONE HOST. Five recovered 404s at h1.test:8001..8005
# on both sides share URLs, but every one is on the finding's own hostname, so none counts.
ports () { derive "$1" "$2" "o.recovered = [8001,8002,8003,8004,8005].map((p) => ({ slug: 'p' + p, url: 'https://h1.test:' + p + '/f', firstStatus: 404, firstReason: 'HTTP 404', settledStatus: 200 })); o.okUrls = o.okUrls.concat([8001,8002,8003,8004,8005].map((p) => 'https://h1.test:' + p + '/f'));"; }
ports id-ours.json   port-ours.json
ports id-theirs.json port-theirs.json
assert_json 1 "#693 alternate ports on the target's own host are not unrelated hosts" port-ours.json port-theirs.json \
  'r.corroboration.confirmedDead === 1'
# LEGACY REPORTS RUN EXACTLY AS ON MAIN: the gap case, and the shared six-404 case, with neither side
# carrying `okRequests`, confirm as main did.
derive two403-flap-ours.json   legacy-gap-ours.json   'delete o.okRequests;'
derive two403-flap-theirs.json legacy-gap-theirs.json 'delete o.okRequests;'
assert_json 1 "#693 legacy: the gap case confirms, as on main" legacy-gap-ours.json legacy-gap-theirs.json \
  'r.corroboration.confirmedDead === 2'
assert_json 1 "#693 legacy on one side only: withholding is off" legacy-gap-ours.json two403-flap-theirs.json \
  'r.corroboration.confirmedDead === 2'
derive lr-ours.json legacy-lr-ours.json 'delete o.okRequests;'
derive lr-same-theirs.json legacy-lr-theirs.json 'delete o.okRequests;'
assert_json 1 "#693 legacy: a shared six-404 blanket confirms, as on main" legacy-lr-ours.json legacy-lr-theirs.json \
  'r.corroboration.confirmedDead === 1'

# MALFORMED `recovered` REFUSES, now that it is read. `{}` and `[null]` threw a TypeError and exited
# 1 when this was first tried in #691 — the code for a confirmed death.
derive agree-theirs.json rec-obj-theirs.json 'o.recovered = {};'
expect_msg 2 "#693 recovered that is not an array -> refused" agree-ours.json rec-obj-theirs.json \
  "has a recovered that is not an array"
derive agree-theirs.json rec-null-theirs.json 'o.recovered = [null];'
expect_msg 2 "#693 a null recovered row -> refused" agree-ours.json rec-null-theirs.json \
  "recovered entry at index 0 that is not a row object"
derive agree-ours.json rec-nourl-ours.json 'o.recovered = [{ slug: "x", firstStatus: 403 }];'
expect_msg 2 "#693 a recovered row with no url -> refused" rec-nourl-ours.json agree-theirs.json \
  "recovered entry at index 0 with a url that is not a string"
derive agree-theirs.json rec-strstatus-theirs.json 'o.recovered = [{ url: "https://h9.test/f", firstStatus: "403" }];'
expect_msg 2 "#693 a recovered firstStatus that is a string -> refused" agree-ours.json rec-strstatus-theirs.json \
  "with a firstStatus that is not an integer"
derive agree-theirs.json rec-objreason-theirs.json 'o.recovered = [{ url: "https://h9.test/f", firstReason: {} }];'
expect_msg 2 "#693 a recovered firstReason that is not a string -> refused" agree-ours.json rec-objreason-theirs.json \
  "with a firstReason that is not a string"

# Exit 1 is also what an uncaught exception gives, so check the 3-host case said what it should.
# It used to grep the headline for "Corroborated 3 dead", which counts `ours.dead` — the local
# CANDIDATES, printed before any of them is adjudicated. That assertion passed with one confirmation
# and two downgrades, and would pass with none. Count the confirmations instead.
assert_json 1 "3-host 404 case confirms all three, not a crash" path404-ours.json path404-theirs.json \
  'r.corroboration.confirmedDead === 3 && r.corroboration.downgraded === 0 && r.dead.length === 3'
expect_msg 2 "corroborator has wrong-typed inconclusive"     agree-ours.json    badtype-theirs.json \
  "has a inconclusive that is not an array"
# The gap bound is a measured constant, not a chosen one: the liveness workflow's cron said 07:00
# and it fired five to seven hours late on eight consecutive days, so a six-hour bound refused
# every night. Pin it, or the next person "tidies" it back to something the scheduler cannot meet.
expect_msg 2 "reports 13h apart -> too far apart to corroborate" agree-ours.json stale-gap-theirs.json \
  "h apart (limit 12h)"

# ---------------------------------------------------------------------------
# THE v2 LIVENESS BASIS AS `--theirs`.
#
# The scheduled vantage publishes a bounded summary to its issue, not a full report: `deadUrls`, a
# flat array of URL strings, with the rows and `okUrls` in a run artifact that needs a GitHub
# credential to download. The only consumer of that issue is anonymous, so the summary is the only
# basis it can read. This script refused it outright — correctly, on shape — which meant no dataset
# could be adjudicated dead at all for as long as that was the published shape.
#
# THE ACCEPT CASES COME FIRST AND THE v1 CASES ABOVE STAY UNTOUCHED. The failure this repo keeps
# repeating is a guard written for bad input that starts refusing good input, so what "good" looks
# like is pinned on both shapes before anything new is constrained.
expect 1 "v2 basis: both vantages list the URL -> stays dead"   agree-ours.json    v2-agree-theirs.json
expect 0 "v2 basis: only ours saw it -> downgraded"            disagree-ours.json v2-disagree-theirs.json
# The real published basis, taken byte-for-byte from the scheduled report and re-stamped: three dead
# URLs on ONE host, which must NOT read as a blanket (the guard counts unrelated hosts) and must
# confirm all three.
expect 1 "v2 basis: the real published shape confirms all 3"   v2-real-ours.json  v2-real-theirs.json
assert_json 1 "v2 basis: all three confirmed, none invented"   v2-real-ours.json  v2-real-theirs.json \
  'r.dead.length === 3 && r.dead.every((d) => d.alsoDeadAt.status === null && d.alsoDeadAt.reason === null)'
# `deadSample` IS NOT A BASIS, and this is the case that can tell. Twelve dead URLs, a ten-row
# sample taken from the front of the list, and ours is the eleventh — so a build that read the
# sample for a verdict downgrades a death both vantages found, and does it to the same entries on
# every run because the list is built in skills-directory order. Without this pair, swapping
# `deadUrls` for `deadSample` in the join passes every other case here: their samples mirror their
# lists.
expect 1 "a death past the deadSample cap still confirms"      v2-capped-ours.json v2-capped-theirs.json
# The age and gap bounds are not shape-specific and must still bite a v2 basis: it carries the same
# `checkedAt`, and a stale basis vouches for a network nobody measured today whatever its shape.
expect_msg 2 "v2 basis 13h apart is still too far apart"       agree-ours.json    v2-stale-gap-theirs.json \
  "h apart (limit 12h)"

# WHICH SHAPE ADJUDICATED IS IN THE OUTPUT. Both bases reach the same verdict and the same exit
# code, so a human reading a confirmation can only tell them apart from a recorded field.
assert_json 1 "v1 confirmation quotes their status"            agree-ours.json    agree-theirs.json \
  'r.corroboration.theirBasis === "v1-report" && r.dead[0].alsoDeadAt.status === 404 && r.dead[0].alsoDeadAt.note === null'
# A v2 confirmation must carry null for both AND name the basis. A bare null is indistinguishable
# from a full report that happened to carry no status; a status copied out of `deadSample` would be
# a measurement the other vantage never published.
assert_json 1 "v2 confirmation invents no status and names why" agree-ours.json   v2-agree-theirs.json \
  'r.corroboration.theirBasis === "v2-liveness-basis" && r.dead[0].alsoDeadAt.status === null
   && r.dead[0].alsoDeadAt.reason === null && /published only the URL/.test(r.dead[0].alsoDeadAt.note)'
# Coverage is genuinely unknown under v2 and the honest branch is the existing one. `counts.okUrls`
# says how many URLs answered and can never say which, so it must not become a coverage signal.
assert_json 0 "v2 downgrade keeps the honest coverage answer"  disagree-ours.json v2-disagree-theirs.json \
  'r.corroboration.theirCoverageKnown === false
   && r.inconclusive[0].disagreement.theirsSaid === "unknown — their report does not record which URLs answered"'
# And must not be described as a disagreement. A v2 basis publishes `counts.inconclusive` with no
# list, so "not in deadUrls" covers three different facts and names none of them.
assert_json 0 "v2 downgrade does not claim two networks disagree" disagree-ours.json v2-disagree-theirs.json \
  '!/two networks disagree/.test(r.inconclusive[0].reason) && /cannot say whether/.test(r.inconclusive[0].reason)'
assert_json 0 "v1 downgrade still says two networks disagree"  disagree-ours.json disagree-theirs.json \
  '/two networks disagree/.test(r.inconclusive[0].reason)'
# A dead row the other vantage counted but could NOT list leaves the list short, so absence from it
# is not evidence that vantage reached the URL. `deadUrlsFiltered` is the count that says so.
expect 0 "v2 basis with filtered rows -> still downgraded"     disagree-ours.json v2-filtered-theirs.json
assert_json 0 "v2 downgrade says the list was short"           disagree-ours.json v2-filtered-theirs.json \
  '/1 dead row\(s\) there are counted but not listed/.test(r.inconclusive[0].reason)'
# AND IT IS A FOURTH POSSIBILITY, not an aside. The three the text named are all about coverage —
# reached it, could not tell, never looked — and a row that vantage FOUND dead and could not publish
# is none of them: it is the one case where absence from the list is evidence FOR our own verdict.
assert_json 0 "the filtered case is named as a fourth possibility" disagree-ours.json v2-filtered-theirs.json \
  '/and a fourth: 1 dead row\(s\)/.test(r.inconclusive[0].reason)
   && /may have found this one dead and been unable to publish it/.test(r.inconclusive[0].reason)'
# A ROW OUR OWN SIDE CAN SEE IS UNLISTABLE IS NAMED AS SUCH. The publisher's filters are imported, so
# the reader can apply them to the row it is downgrading: when OUR URL is one that basis could not
# have listed whatever it found, absence from the list is not weak evidence, it is none. This pair is
# publisher-generated — a URL with a literal space, which HTTPS_URL filters out of deadUrls and
# cleanField keeps verbatim in deadSample.
assert_json 0 "a URL that basis could not list says so"        v2-unlisted-ours.json v2-unlisted-theirs.json \
  '/is not a re-probable https URL, so that vantage could not have listed it/.test(r.inconclusive[0].reason)'
# And the length case the audit measured: a 2,049-character https URL passes validate.js's
# declaration regex and is probed and found dead here, while basisSummary drops it into
# deadUrlsFiltered. The row is nameable — it is right here in ours.dead — and the reason says why.
derive v2-unlisted-ours.json v2-longours-ours.json \
  'o.dead[0].url = "https://h9.test/" + "x".repeat(2049 - "https://h9.test/".length);'
assert_json 0 "a 2049-character URL says the basis cannot list it" v2-longours-ours.json v2-unlisted-theirs.json \
  '/is 2049 characters, over the 2048 that basis lists/.test(r.inconclusive[0].reason)'
# The log a person reads must not overstate the basis either.
expect_log 1 "v2 log names the basis it used"                  agree-ours.json    v2-agree-theirs.json \
  "basis: their v2 basis (1 dead URL(s) listed of 1 counted; no statuses, no coverage)"
expect_log 1 "v2 log does not claim a full report"             agree-ours.json    v2-agree-theirs.json \
  "basis: their full report" absent

# REFUSALS ON THE v2 PATH. Each asserts its own message: see expect_msg above.
#
# An omitted list is not an empty list. The publisher sets this flag and publishes nothing when the
# dead URLs will not fit, which happens on the night hundreds are dead at once — the night the basis
# matters most. Both spellings of "no list" are covered: the flag with an empty array, and the flag
# with the key absent entirely.
expect_msg 2 "v2 deadUrlsOmitted with an empty list -> refused" agree-ours.json   v2-omitted-theirs.json \
  "deadUrlsOmitted: true"
expect_msg 2 "v2 deadUrlsOmitted with no list key -> refused"   agree-ours.json   v2-omitted-nolist-theirs.json \
  "deadUrlsOmitted: true"
# Neither shape. The refusal that was already here, with a message that now names both — a reader
# told only "no dead[] array" about a body that deliberately has none learns nothing.
expect_msg 2 "neither dead[] nor deadUrls[] -> refused"        agree-ours.json    neither-theirs.json \
  "nor a deadUrls[] array"
# Not the omitted case: the flag says a list WAS published, and there is none. Refusing as "neither
# shape" is right, and it is a distinct message from the one above.
expect_msg 2 "deadUrlsOmitted false but no list -> refused"     agree-ours.json    v2-nolist-theirs.json \
  "nor a deadUrls[] array"
# Each member is the join key. A non-string is not a URL that fails to match, it is a list whose
# integrity is unknown, and dropping it would downgrade a real death with nobody told.
expect_msg 2 "a non-string in deadUrls -> refused"             agree-ours.json    v2-badurls-theirs.json \
  "deadUrls entry at index 1 that is not a string"
# A v2 basis is not a report and cannot be the OURS side: every verdict is published with its row's
# slug, status and reason, and that basis has none of them.
expect_msg 2 "a v2 basis as --ours -> refused"                 v2-agree-theirs.json agree-theirs.json \
  "The --ours side must carry the full rows"
# A wrong-typed `deadUrls` refuses on type rather than falling through to "neither shape", for the
# same reason a wrong-typed `inconclusive` does.
expect_msg 2 "a wrong-typed deadUrls -> refused on type"       agree-ours.json    v2-badtype-theirs.json \
  "has a deadUrls that is not an array"
# A wrong-typed `dead` must not be read as "this side carries no rows" and fall through to the v2
# path. Dispatch is `Array.isArray(dead)`, so a `dead` of the wrong type dispatches to v2, and the
# v2 validator refuses it: a malformed full report is malformed whichever shape it claims.
derive v2-agree-theirs.json v2-baddead-theirs.json 'o.dead = {};'
expect_msg 2 "a wrong-typed dead on a v2 body -> refused"      agree-ours.json    v2-baddead-theirs.json \
  "has a dead that is not an array"

# ---------------------------------------------------------------------------
# THE DISPATCH WAS ITS OWN BYPASS, and these are the cases that say so.
#
# It read `Array.isArray(theirs.dead) ? v1View : v2View`, so the PRESENCE of one key selected a path
# that skips every v2 validation — `deadUrlsOmitted`, the URL filters, the publisher's list bounds,
# the completeness identity. Measured on the committed published basis: adding nothing but
# `dead: []` turned exit 1 with three confirmations into exit 0 with three downgrades. The basis
# lives in a GitHub issue body that anyone with write access can edit, which is why the consumer has
# a provenance check at all, so "no producer emits both keys" says nothing about what arrives.
#
# Dispatch now reads what the body DECLARES: `rows.complete: false` with `rows.artifact` naming
# where the rows are, which `basisSummary` writes on every run and in every branch and which
# check-datasets.js does not write at all. Two dead-row sources fail closed.
derive v2-real-theirs.json v2-plusdead-theirs.json 'o.dead = [];'
expect_msg 2 "dead:[] on the published basis -> ambiguous, refused" v2-real-ours.json v2-plusdead-theirs.json \
  "declares itself a v2 liveness basis"
# And the other direction of the same bypass: a matching dead ROW injected into a basis whose own
# list is empty and whose counts.dead is zero. That confirmed a death the basis says it never found.
derive v2-real-theirs.json v2-plusrow-theirs.json \
  'o.dead = [{ slug: "cbioportal", url: o.deadUrls[0], status: 404, reason: "HTTP 404" }]; o.deadUrls = []; o.counts.dead = 0;'
expect_msg 2 "an injected dead row beside an emptied list -> refused" v2-real-ours.json v2-plusrow-theirs.json \
  "declares itself a v2 liveness basis"
# The same ambiguity with the declaration stripped too: a full report's dead[] beside a basis's
# deadUrls[] is two dead-URL sources that can disagree, and picking either is a guess.
derive v2-real-theirs.json v2-twosources-theirs.json 'o.dead = []; delete o.rows;'
expect_msg 2 "dead[] beside deadUrls[] with no declaration -> refused" v2-real-ours.json v2-twosources-theirs.json \
  "offers two dead-URL sources"
# THE ACCEPT DIRECTION OF THE ANCHOR. A published basis declares itself and carries no dead key, and
# must still confirm — `v2-real` above is that case, run here against the declaration specifically:
# strip only `rows` and the body is still read as a basis, because it still has no dead[] to read.
# The anchor adds a path; it does not take the old one away.
derive v2-real-theirs.json v2-norows-theirs.json 'delete o.rows;'
expect 1 "a basis with no declaration and no dead[] still confirms" v2-real-ours.json v2-norows-theirs.json
# BOTH HALVES OF THE DECLARATION ARE REQUIRED, and these pin it in the v1 ACCEPT direction — a full
# report that carries a `rows` key for some other reason is not a summary and must still be read as
# the report it is. Dropping either half from `declaresSummary` makes one of these refuse: the body
# would be dispatched to the v2 view, where its `dead[]` is ambiguous.
derive agree-theirs.json v1-rows-noflag-theirs.json 'o.rows = { artifact: { name: "a", path: "p" } };'
expect 1 "rows without complete:false is not a declaration"      agree-ours.json    v1-rows-noflag-theirs.json
derive agree-theirs.json v1-rows-noartifact-theirs.json 'o.rows = { complete: false };'
expect 1 "rows without an artifact is not a declaration"         agree-ours.json    v1-rows-noartifact-theirs.json

# ---------------------------------------------------------------------------
# A v2 BASIS CANNOT CARRY FULL-REPORT EVIDENCE, whatever keys turn up in it.
#
# Each case below is `v2-agree-theirs.json` — an ACCEPTED fixture, confirmed one line above — plus
# exactly one injected key, so the case measures the key and nothing else. All three of these were
# live defects: the basis was detected as v2 and the rest of the file then read `theirs.okUrls`,
# `theirs.inconclusive` and `theirs.dead` off whatever object had arrived. They are fixed by
# normalising into a view that has no such fields rather than by guarding each read, which is why
# these cases assert a CORRECT VERDICT rather than a refusal: the stray key is now unreadable, not
# rejected.
#
# `okUrls` is the one a human relies on. It decides `theirCoverageKnown`, which decides what the
# disagreement note says about which network to distrust — and a v2 basis has no such list at any
# count, only `counts.okUrls`, a number that says how many answered and never which.
derive v2-agree-theirs.json v2-okurls-theirs.json 'o.okUrls = [o.deadUrls[0]];'
assert_json 1 "an injected okUrls does not create coverage"    agree-ours.json    v2-okurls-theirs.json \
  'r.corroboration.theirBasis === "v2-liveness-basis" && r.corroboration.theirCoverageKnown === false
   && r.corroboration.confirmedDead === 1'
# `inconclusive: [null]` used to reach a spread and throw a TypeError — exiting 1, which is this
# script's "a dataset is confirmed dead" signal, with no JSON written at all. A consumer reading the
# exit code, which is what both consumers do, could not tell a crash from a verdict. `assert_json`
# now reads the code and requires parseable output, so this case cannot pass on a crash.
derive v2-agree-theirs.json v2-incnull-theirs.json 'o.inconclusive = [null];'
assert_json 1 "an injected inconclusive is unread, not a crash" agree-ours.json   v2-incnull-theirs.json \
  'r.corroboration.confirmedDead === 1 && r.corroboration.theirCoverageKnown === false'
# The `seen` SET IS EMPTY BY CONSTRUCTION on this shape, and this is the case that can tell. The
# injected-okUrls case above names a URL that IS listed, so it is confirmed before any branch reads
# the set — a build that folded `okUrls` into `seen` passed it. Here the injected name is a URL the
# basis does NOT list and ours calls dead, so the set decides what the downgrade says that vantage
# saw: it must stay "unknown", because `counts.okUrls` is a number and can never say WHICH answered.
derive v2-disagree-theirs.json v2-seeninject-theirs.json 'o.okUrls = ["https://h3.test/w.ckpt"];'
assert_json 0 "an injected okUrls does not become coverage either" disagree-ours.json v2-seeninject-theirs.json \
  'r.corroboration.confirmedDead === 0
   && r.inconclusive[0].disagreement.theirsSaid === "unknown — their report does not record which URLs answered"'

# ---------------------------------------------------------------------------
# THE PUBLISHER'S COMPLETENESS IDENTITY, CHECKED BY THE READER.
#
# liveness-basis.js states it in the body's own `rows.note`: when a list is published,
# `deadUrls.length + deadUrlsFiltered + deadUrlsDuplicate` equals `counts.dead`. The producing side
# asserts it (basis-selftest.js); nothing asserted it here, so a basis contradicting itself was
# believed. Measured against the live #282 body with `counts.dead` cut to 1 and the list emptied:
# three genuinely dead URLs downgraded, exit 0, a clean night off arithmetic that said a death was
# missing. Absence from a list only means something when the list accounts for every dead row.
derive v2-agree-theirs.json v2-short-theirs.json 'o.counts.dead = 2;'
expect_msg 2 "a list short of counts.dead -> refused"          agree-ours.json    v2-short-theirs.json \
  "but counts.dead is 2"
derive v2-agree-theirs.json v2-over-theirs.json 'o.counts.dead = 0;'
expect_msg 2 "a list longer than counts.dead -> refused"       agree-ours.json    v2-over-theirs.json \
  "accounted for twice"
# And the identity cannot be checked at all without all three numbers, so a basis missing one is
# refused rather than accepted unchecked. The publisher emits all three on every run.
derive v2-agree-theirs.json v2-nocounts-theirs.json 'delete o.counts;'
expect_msg 2 "a published list with no counts.dead -> refused"  agree-ours.json   v2-nocounts-theirs.json \
  "its counts.dead is not a count"
derive v2-agree-theirs.json v2-nofiltered-theirs.json 'delete o.deadUrlsFiltered;'
expect_msg 2 "a published list with no filtered count -> refused" agree-ours.json v2-nofiltered-theirs.json \
  "its deadUrlsFiltered is not a count"

# ---------------------------------------------------------------------------
# THE IDENTITY IS NECESSARY AND NOT SUFFICIENT. The arithmetic says the list accounts for every dead
# row; it cannot say the list was one the publisher could have PUBLISHED. Three lists satisfied it
# and none of them can come off a run of `basisSummary`, each measured against this reader:
#
#   * 401 distinct URLs — past MAX_DEAD_URLS the publisher lists nothing and sets deadUrlsOmitted;
#   * URLs running past BODY_MAX characters — the body cannot hold them, so the list is dropped;
#   * an empty list with one counted DUPLICATE — the publisher counts a repeat only of a URL it has
#     already listed, so an empty list cannot have one. This is the sharpest of the three: the
#     identity holds exactly (0 + 0 + 1 = counts.dead 1) and the list accounts for nothing.
#
# MAX_DEAD_URLS and BODY_MAX are imported from liveness-basis.js for the same reason HTTPS_URL is:
# one object, not two spellings of one. Each refusal here has an ACCEPTED twin, so none of them is
# a refusal nobody has watched a good input survive.
derive v2-agree-theirs.json v2-atcount-theirs.json \
  'const x = Array.from({ length: 399 }, (_, i) => `https://h${i}.over/x.csv`); o.deadUrls.push(...x); o.counts.dead = 1 + x.length;'
expect 1 "a list of exactly 400 URLs is accepted"              agree-ours.json    v2-atcount-theirs.json
derive v2-agree-theirs.json v2-overcount-theirs.json \
  'const x = Array.from({ length: 400 }, (_, i) => `https://h${i}.over/x.csv`); o.deadUrls.push(...x); o.counts.dead = 1 + x.length;'
expect_msg 2 "401 distinct URLs -> over the publisher's bound" agree-ours.json    v2-overcount-theirs.json \
  "over the 400 distinct URLs the publisher will list"
derive v2-agree-theirs.json v2-overbody-theirs.json \
  'const x = Array.from({ length: 300 }, (_, i) => "https://h" + i + ".over/" + "y".repeat(200)); o.deadUrls.push(...x); o.counts.dead = 1 + x.length;'
expect_msg 2 "URLs past the publisher's body bound -> refused" agree-ours.json    v2-overbody-theirs.json \
  "more than the whole 60000-character body"
derive v2-agree-theirs.json v2-dupnolist-theirs.json 'o.deadUrls = []; o.deadUrlsDuplicate = 1;'
expect_msg 2 "duplicates counted against an empty list -> refused" agree-ours.json v2-dupnolist-theirs.json \
  "duplicate dead URL(s) and lists none"
# Its accepted twin: the same duplicate count against a list that HAS something in it, which is the
# only shape the publisher can emit it in and the one the eleven generated bases produce.
derive v2-agree-theirs.json v2-duplisted-theirs.json 'o.deadUrlsDuplicate = 1; o.counts.dead = 2;'
expect 1 "a duplicate against a non-empty list is accepted"     agree-ours.json    v2-duplisted-theirs.json
# THE BODY BOUND'S OWN BOUNDARY. The rule is `chars > BODY_MAX`, so a list whose URLs total exactly
# BODY_MAX must be accepted — changing it to `>=` otherwise passes the whole suite, the same
# off-by-one the per-member length rule has a pair for.
#
# The bound is LOOSE ON PURPOSE and this pair is where that is recorded. It is a necessary condition
# only — the body embeds every listed URL verbatim, so a published body is at least as long as its
# URLs — which is what makes it unable to refuse a list the publisher did publish. It is not tight:
# measured, `basisSummary` omits a 59,700-character list of 300 URLs, which this reader accepts.
# Tightening it would mean modelling the body's render on the reading side, and a second spelling of
# that render is exactly what importing the bounds avoids. Do not tighten without measuring.
derive v2-agree-theirs.json v2-atbody-theirs.json \
  'o.deadUrls = [o.deadUrls[0], ...Array.from({ length: 204 }, (_, i) => "https://h" + String(i).padStart(3, "0") + ".test/" + "y".repeat(276))]; o.counts.dead = 205;'
expect 1 "URLs totalling exactly the body bound are accepted"   agree-ours.json    v2-atbody-theirs.json
derive v2-atbody-theirs.json v2-overbody1-theirs.json 'o.deadUrls[1] += "y";'
expect_msg 2 "one character over the body bound -> refused"     agree-ours.json    v2-overbody1-theirs.json \
  "running to 60001 characters"

# ---------------------------------------------------------------------------
# A LISTED URL MUST BE ONE THE PUBLISHER WOULD HAVE LISTED. HTTPS_URL, MAX_URL_CHARS and
# LONE_SURROGATE are imported from liveness-basis.js rather than copied, so there is one rule and
# not two spellings of one.
#
# Every case here also bumps `counts.dead` so the identity above still holds — otherwise the
# refusal could come from the arithmetic and the member rule would never be reached, which is the
# "a case whose fixture is caught upstream of the branch it was written for" failure this file
# already names.
derive v2-agree-theirs.json v2-emptyurl-theirs.json 'o.deadUrls.push(""); o.counts.dead = 2;'
expect_msg 2 "an empty string in deadUrls -> refused"          agree-ours.json    v2-emptyurl-theirs.json \
  "is not a re-probable https URL (the empty string)"
derive v2-agree-theirs.json v2-nonurl-theirs.json 'o.deadUrls.push("not a url"); o.counts.dead = 2;'
expect_msg 2 "a non-URL string in deadUrls -> refused"         agree-ours.json    v2-nonurl-theirs.json \
  "is not a re-probable https URL"
# WHITESPACE, which is the case that distinguishes HTTPS_URL from a paraphrase of it. `\S+` rejects
# a URL with a space; `startsWith("https://")` accepts one. The publisher filters it (validate.js and
# the probe both accept a literal space — Node sends it as %20 — and the re-probe step drops it), so
# a listed one did not come from the publisher. Without this case, replacing the imported regex with
# a prefix test passes the whole suite.
derive v2-agree-theirs.json v2-spaceurl-theirs.json 'o.deadUrls.push("https://h1.test/a b.csv"); o.counts.dead = 2;'
expect_msg 2 "a URL containing a space in deadUrls -> refused" agree-ours.json    v2-spaceurl-theirs.json \
  "is not a re-probable https URL"
# A lone surrogate passes `\S+` and the length bound, and `LONE_SURROGATE` is the only rule that
# rejects it: UTF-8 serialisation replaces it with U+FFFD, so the consumer would re-probe a different
# string than the one the publisher meant. Nothing exercised that rule before this case.
derive v2-agree-theirs.json v2-surrogate-theirs.json 'o.deadUrls.push("https://h1.test/\ud800x.csv"); o.counts.dead = 2;'
expect_msg 2 "an unpaired surrogate in deadUrls -> refused"    agree-ours.json    v2-surrogate-theirs.json \
  "holding an unpaired surrogate"
derive v2-agree-theirs.json v2-longurl-theirs.json 'o.deadUrls.push("https://h9.test/" + "x".repeat(2048)); o.counts.dead = 2;'
expect_msg 2 "an over-long URL in deadUrls -> refused"         agree-ours.json    v2-longurl-theirs.json \
  "the publisher will list"
# AND THE BOUNDARY ITSELF, which nothing pinned: the rule is `> MAX_URL_CHARS`, and changing it to
# `>=` refused a URL of exactly 2048 characters — a length the publisher does list — with the whole
# suite still green. The accepted twin of the case above, one character shorter.
derive v2-agree-theirs.json v2-limiturl-theirs.json \
  'o.deadUrls.push("https://h9.test/" + "x".repeat(2048 - "https://h9.test/".length)); o.counts.dead = 2;'
expect 1 "a URL at exactly the length limit is accepted"        agree-ours.json    v2-limiturl-theirs.json
# A duplicate is the one that needs the identity to hold to be worth testing: the join collapses it
# into a Set while the identity counts the array, so one repeat buys one row of slack in an identity
# whose whole job is to have none. The publisher de-duplicates and counts repeats separately.
derive v2-agree-theirs.json v2-dupurl-theirs.json 'o.deadUrls.push(o.deadUrls[0]); o.counts.dead = 2;'
expect_msg 2 "a repeated URL in deadUrls -> refused"           agree-ours.json    v2-dupurl-theirs.json \
  "lists the deadUrls entry at index 1 twice"
# `deadUrlsOmitted` is the one boolean a consumer branches on. The string "true" is neither true nor
# false: it slipped past `=== true` and the basis was read as though a complete list was published.
derive v2-agree-theirs.json v2-omitstr-theirs.json 'o.deadUrlsOmitted = "true";'
expect_msg 2 "deadUrlsOmitted as the string true -> refused"   agree-ours.json    v2-omitstr-theirs.json \
  "has a deadUrlsOmitted that is not a boolean"

# ---------------------------------------------------------------------------
# THE GUARDS THAT ARE NOT SHAPE-SPECIFIC MUST STILL RUN ON A v2 RUN. Each of these survived the
# auditor's mutation sweep — deleting the check left the suite green — because no case exercised it
# through the v2 path.
#
# The AGE bound, which is a different check from the gap bound already covered above: a 30h-old
# basis vouches for a network nobody measured today whatever the gap.
expect_msg 2 "a 30h-old v2 basis -> refused on age"            agree-ours.json    v2-stale-age-theirs.json \
  "h old (limit 24h)"
# And the blanket-failure guard on OURS, which is the only side it can run on under v2. It is what
# stops a confirmation coming out of a run whose own network was failing across unrelated hosts, and
# nothing exercised it against a v2 corroborator.
expect_msg 2 "ours blanket-failing on a v2 run -> refused"     v2-blanket-ours.json v2-agree-theirs.json \
  "the ours report has 3 unrelated hosts"
# OURS IS AGED TOO, and nothing here tested that. Every confirmed death originates in an `ours.dead`
# row, so a stale `ours` produces stale VERDICTS while a stale `theirs` only produces stale
# corroboration — a 40-day-old `ours` was once accepted and issued them. With no case for it,
# replacing `ageOf(ours.checkedAt)` with a constant 0 passed the whole suite.
expect_msg 2 "a 30h-old ours -> refused on age"                stale-age-ours.json agree-theirs.json \
  "the ours report is"
# A REPORT FROM THE FUTURE is a clock problem, and a clock problem is exactly what makes an age
# check meaningless — a stale report dated forward passes every age bound there is. Nothing reached
# that branch: deleting it left the suite green. Derived rather than committed because a fixed
# future date stops being one.
derive agree-theirs.json future-theirs.json 'o.checkedAt = new Date(Date.now() + 3 * 3600e3).toISOString();'
expect_msg 2 "a theirs report dated 3h ahead -> clock mismatch" agree-ours.json    future-theirs.json \
  "in the future — refusing on a clock mismatch"
derive agree-ours.json future-ours.json 'o.checkedAt = new Date(Date.now() + 3 * 3600e3).toISOString();'
expect_msg 2 "an ours report dated 3h ahead -> clock mismatch"  future-ours.json   agree-theirs.json \
  "the ours report is dated"
# `unprobed` FAILS THE RUN ON ITS OWN. A declared dataset that was never probed has no second
# opinion to compare against and is its own failure, which is why it is in the exit-code expression
# beside the confirmations. Dropping it from there left the suite green: every case either confirmed
# something or carried no unprobed rows. Derived from the fixture that exits 0, so the only change
# is the row.
derive disagree-ours.json unprobed-only-ours.json \
  'o.unprobed = [{ slug: "nourl", value: "not a url", reason: "the declaration holds no https URL" }];'
expect 1 "an unprobed row alone fails the run"                 unprobed-only-ours.json disagree-theirs.json
expect_log 1 "and the log names it rather than reading clean"  unprobed-only-ours.json disagree-theirs.json \
  "so it was never probed and cannot be corroborated"
# `out.ok` CARRIES THE SAME FACT and is read by consumers that never see the exit code. Dropping
# `unprobed` from it left the suite green: nothing asserted `ok` on a run with no confirmations.
assert_json 1 "and ok is false with no confirmations at all"   unprobed-only-ours.json disagree-theirs.json \
  'r.ok === false && r.corroboration.confirmedDead === 0 && r.corroboration.unprobed === 1'
# A NON-STRING `url` ON A DEAD ROW IS REFUSED, and exits 2, not 1. This case used to be the one
# input that reached the catch at the bottom of corroborate.js: a `url` of `{"toString": null}` threw
# in the blanket-failure guard and the catch turned it into exit 2. Since the audit of #736 a dead
# row's url must be a string — two equal non-strings, one each side, joined and confirmed each other
# — so it is refused by name first. The catch is still reached by the two serialiser and renderer
# cases below, in --json and in text mode, which is what keeps `catch-exits-1` caught.
derive agree-ours.json unstringifiable-ours.json 'o.dead[0].url = { toString: null };'
expect_msg 2 "an unstringifiable url exits 2, not 1"           unstringifiable-ours.json agree-theirs.json \
  "dead entry at index 0 with no url string"
# AND `--json` MUST NOT DEPEND ON BUILDING THE PROSE AT ALL. A finished, correct verdict was being
# thrown away because the renderer choked on a row the JSON carries verbatim: one otherwise-confirmed
# death plus an unrelated `unprobed` row whose `value` is `{"toString": null}` exited 2 with no JSON,
# where the same input before the output was buffered printed the confirmation and exited 1.
derive agree-ours.json renderfail-ours.json \
  'o.unprobed = [{ slug: "weird", value: { toString: null }, reason: "the declaration holds no https URL" }];'
assert_json 1 "a row the prose cannot render still emits JSON" renderfail-ours.json agree-theirs.json \
  'r.corroboration.confirmedDead === 1 && r.corroboration.unprobed === 1 && r.ok === false'
# In TEXT mode the prose IS the output, so the same row is a refusal rather than a verdict nobody
# can read. Both directions are stated, because exit 1 with no output is indistinguishable from a
# confirmed death and that is the failure this pair exists to rule out.
expect_msg 2 "and in text mode it refuses rather than half-printing" renderfail-ours.json agree-theirs.json \
  "This is a fault in the corroborator, not a verdict about a dataset."
# A DEEPLY NESTED FIELD THIS SCRIPT ONLY PASSES THROUGH. `JSON.stringify` ran outside the handler, so
# a `recovered` field 20,000 levels deep threw a RangeError on a run that had already reached a
# correct verdict: zero bytes of stdout and exit 1, from a serialiser. Text mode is unaffected, which
# is what makes the pair worth having — the verdict was never in doubt, only the writing of it.
# Written here rather than committed as a fixture: `derive` writes with JSON.stringify, which cannot
# emit this, so the depth is built as text.
#
# The depth sits in an extra field of a WELL-FORMED recovered row. Since #693 this script reads
# `recovered` and validates each row's url, firstStatus and firstReason, so a bare nested object
# there is refused as malformed before the serialiser is reached — which is a correct refusal, and
# not the hazard this case pins. An extra field on a valid row is still only passed through.
#
# THE DEPTH IS THE HAZARD AND IT IS NOT GUARANTEED. 20,000 levels is far past the default stack, and
# `JSON.stringify` is recursive in V8 today. If a future V8 makes it iterative this input stops
# throwing and this case goes red — a false RED, which is the right direction, but whoever sees it
# should check whether the hazard is gone before deleting the case rather than after. What is being
# pinned is that a serialiser failure exits 2 and not 1, not this particular depth.
node -e '
  const fs = require("node:fs");
  const o = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
  const n = 20000;
  const deep = "{\"a\":".repeat(n) + "1" + "}".repeat(n);
  const row = "{\"slug\":\"r\",\"url\":\"https://h9.test/r\",\"firstStatus\":404,\"firstReason\":\"HTTP 404\",\"settledStatus\":200,\"x\":" + deep + "}";
  fs.writeFileSync(process.argv[2], JSON.stringify(o).slice(0, -1) + ",\"recovered\":[" + row + "]}");
' "$TMP/agree-ours.json" "$TMP/deep-ours.json"
expect_msg 2 "a report JSON.stringify cannot serialise -> exit 2" deep-ours.json agree-theirs.json \
  "This is a fault in the corroborator, not a verdict about a dataset." --json
expect 1 "and the same report still reaches a verdict in text mode" deep-ours.json agree-theirs.json

# ---------------------------------------------------------------------------
# `deadSample` IS NOT A BASIS — BY ADDITION, NOT ONLY BY REPLACEMENT.
#
# `v2-capped-*` above catches a build that SWAPS the join from `deadUrls` to `deadSample`. It does
# not catch one that adds the sample to the join, because in that fixture every sampled URL is also
# listed. This pair is the publisher's own output for a dead row it cannot offer: a URL containing
# a space, which `HTTPS_URL` filters out of `deadUrls` and `cleanField` keeps verbatim in
# `deadSample`. So the sample names a URL the list does not, and `ours` declares that same URL dead.
# A build that unioned the two would CONFIRM it and exit 1 off a capped excerpt its own publisher
# says is never a basis.
assert_json 0 "a sampled-but-unlisted URL is not corroborated" v2-unlisted-ours.json v2-unlisted-theirs.json \
  'r.corroboration.confirmedDead === 0 && r.corroboration.downgraded === 1
   && r.corroboration.theirDeadUrlsFiltered === 1'

# ---------------------------------------------------------------------------
# THE FOOTER IS A VERDICT TOO, and it is the line a person reads. "Neither vantage reported a dead
# dataset" was printed whenever OURS reported none, whatever the other side said. That was fixed
# once, by branching on how many URLs the other side LISTED — and this basis, which the publisher
# produces for one counted death it cannot list, lists none, so the all-clear printed again. The
# branch is on what that vantage FOUND.
expect_log 0 "a counted-but-unlisted death is not an all-clear" v2-unlisted-clean-ours.json v2-unlisted-theirs.json \
  "neither vantage reported a dead dataset" absent
expect_log 0 "and the footer says what the other side found"   v2-unlisted-clean-ours.json v2-unlisted-theirs.json \
  "the other vantage reported 1 dead row(s), of which it listed 0"
# AND WHY A SHORT LIST IS NOT EVIDENCE, which is the sentence that makes the count mean something.
# Nothing asserted it: blanking the clause left the suite green and the footer then reported a count
# with no reading attached to it.
expect_log 0 "and why its list being short proves nothing"     v2-unlisted-clean-ours.json v2-unlisted-theirs.json \
  "so its list being short is not evidence it reached them"

# ---------------------------------------------------------------------------
# THE v1 ACCEPT DIRECTION, pinned. A guard written for bad input that starts refusing good input is
# the failure this repo keeps repeating, and the first version of the v2 work did exactly that: it
# pre-validated the UNION of both shapes' fields before anything chose a shape, so a full report
# carrying a stray non-array `deadUrls` — a key a full report has no use for — was confirmed on the
# base commit and refused after the change. Validation now lives in the view that reads the field.
derive agree-theirs.json v1-stray-deadurls-theirs.json 'o.deadUrls = {};'
expect 1 "a v1 report with a stray deadUrls still confirms"    agree-ours.json    v1-stray-deadurls-theirs.json
# Same reasoning for the omission flag: a full report is a complete basis whatever a summary flag
# alongside it says, and `deadUrlsOmitted` is scoped to the shape that has no rows.
derive agree-theirs.json v1-stray-omitted-theirs.json 'o.deadUrlsOmitted = true;'
expect 1 "a v1 report with a stray deadUrlsOmitted confirms"   agree-ours.json    v1-stray-omitted-theirs.json
# A non-string in `okUrls` is deliberately NOT refused. That set is only read with `.has(url)`
# against a string, so a non-string member behaves exactly as if absent — refusing on it would
# narrow what the v1 path accepts to buy a guard with nothing behind it.
derive agree-theirs.json v1-numeric-okurls-theirs.json 'o.okUrls = [404];'
expect 1 "a non-string okUrls member is accepted, not refused" agree-ours.json    v1-numeric-okurls-theirs.json
# A null ROW is a different matter: `dead`, `inconclusive` and `unprobed` are read for `url`, `slug`
# and `reason`, so a null member threw a TypeError and exited 1 — the confirmed-dead code. Both
# sides, because both sides' row arrays are read.
derive agree-theirs.json v1-nullrow-theirs.json 'o.dead.push(null);'
expect_msg 2 "a null row in theirs dead[] -> refused"          agree-ours.json    v1-nullrow-theirs.json \
  "has a dead entry at index 1 that is not a row object"
# AN ARRAY IS ALSO NOT A ROW, and that clause had no case: dropping `Array.isArray(row)` from the row
# check left the suite green while `dead: [[]]` went through and was downgraded with an `undefined`
# slug and an `undefined` url in the log a person reads.
derive agree-theirs.json v1-arrayrow-theirs.json 'o.dead.push([]);'
expect_msg 2 "an array member in theirs dead[] -> refused"     agree-ours.json    v1-arrayrow-theirs.json \
  "has a dead entry at index 1 that is not a row object (got an array of 0)"
# A WRONG-TYPED `okUrls` is a different matter from a wrong-typed MEMBER of it: the set is built by
# spreading it, so an object reached the spread and threw. Refusing by name says which field; without
# the type check the catch at the bottom says only that something failed. Both exit 2, which is why
# this case asserts the message.
derive agree-theirs.json v1-badokurls-theirs.json 'o.okUrls = {};'
expect_msg 2 "a wrong-typed okUrls -> refused by name"         agree-ours.json    v1-badokurls-theirs.json \
  "report has a okUrls that is not an array"
# A REPORT WITH NO READABLE TIMESTAMP cannot be aged, and an un-ageable corroborator is exactly the
# thing that vouches for a network it never measured. Deleting that check left the suite green: with
# no `checkedAt` the age is NaN, every `>` and `<` bound against NaN is false, and the report sailed
# through all three of them and was published with `theirAgeHours: null`.
derive agree-theirs.json v1-nostamp-theirs.json 'delete o.checkedAt;'
expect_msg 2 "a theirs report with no checkedAt -> refused"    agree-ours.json    v1-nostamp-theirs.json \
  "has no readable checkedAt"
derive agree-ours.json v1-nostamp-ours.json 'delete o.checkedAt;'
expect_msg 2 "an ours report with no checkedAt -> refused"     v1-nostamp-ours.json agree-theirs.json \
  "the ours report has no readable checkedAt"
derive agree-ours.json v1-nullrow-ours.json 'o.unprobed = [null];'
expect_msg 2 "a null row in ours unprobed[] -> refused"        v1-nullrow-ours.json agree-theirs.json \
  "ours report has a unprobed entry at index 0 that is not a row object"

# ---------------------------------------------------------------------------
# WHAT RENAMING `deadSample` TO `dead` WOULD ACTUALLY DO. liveness-basis.js and basis-selftest.js
# both carry a comment about this, because the absence of a top-level `dead` is what makes this
# script read the published body as the v2 basis it is. Those comments said the rename would
# "downgrade every death", which is false, so these three cases are what they say instead — the
# claim and its demonstration in the same repository.
#
# UNDER THE DECLARATION ANCHOR THE RENAME ALONE NO LONGER REACHES THE v1 PATH AT ALL, and that is
# the real answer for a publisher-side rename: the body still says `rows.complete: false`, a `dead[]`
# beside that statement is ambiguous, and the night is refused outright. It is a better outcome than
# any of the three below, and it is the first case here.
derive v2-real-theirs.json v2-renamed-declared-theirs.json 'o.dead = o.deadSample; delete o.deadSample;'
expect_msg 2 "renaming the sample on a declared basis -> refused" v2-real-ours.json v2-renamed-declared-theirs.json \
  "declares itself a v2 liveness basis"
# The three measured outcomes need the DECLARATION and the LIST to go as well — that is how much has
# to be stripped before an excerpt can become a basis, and it is the measure of what the anchor is
# worth. Each case below is what the v1 path does with ten rows published for human eyes once they
# are the body's only dead-row source; the field's name is the second line of defence behind the
# anchor, and these are why it is worth keeping.
rename_sample () { # <src.json> <dst.json>
  derive "$1" "$2" 'o.dead = o.deadSample; delete o.deadSample; delete o.rows; delete o.deadUrls;'
}
# The real published body: three dead rows, all sampled. The v1 path runs, CONFIRMS all three, and
# quotes a status and reason out of an excerpt published for human eyes.
rename_sample v2-real-theirs.json v2-renamed-real-theirs.json
assert_json 1 "renaming the sample confirms, quoting its status" v2-real-ours.json v2-renamed-real-theirs.json \
  'r.corroboration.theirBasis === "v1-report" && r.corroboration.confirmedDead === 3
   && r.dead[0].alsoDeadAt.status === 404 && r.dead[0].alsoDeadAt.reason === "HTTP 404"'
# Twelve dead, a ten-row sample from the front of a skills-directory-ordered list, and ours is the
# eleventh. THIS is where the downgrade claim is true, and only here: past the cap.
rename_sample v2-capped-theirs.json v2-renamed-capped-theirs.json
assert_json 0 "renaming downgrades only deaths past the cap"   v2-capped-ours.json v2-renamed-capped-theirs.json \
  'r.corroboration.confirmedDead === 0 && r.corroboration.downgraded === 1
   && /two networks disagree/.test(r.inconclusive[0].reason)'
# And a sample spanning three hosts on one status makes the blanket-failure guard refuse the whole
# night off ten rows chosen for a reader.
rename_sample v2-3host-theirs.json v2-renamed-3host-theirs.json
expect_msg 2 "renaming makes the blanket guard read the excerpt" v2-3host-ours.json v2-renamed-3host-theirs.json \
  "3 unrelated hosts"
# THE SAME EVIDENCE AS A PUBLISHED v2 BASIS IS CONFIRMED, AND THAT IS #724. The pair is exact:
# `v2-3host-theirs.json` has `deadSampleComplete: true` and a sample holding every one of its three
# dead rows, so the renamed fixture one line above IS that whole report with its statuses — and it
# refuses. As the published basis the statuses are gone, the guard has nothing to count, and the
# overlapping URL is confirmed. So the gap is reachable with publisher-generated input, not only in
# principle. This case pins the GAP rather than a wanted behaviour: it is the measurement #724 asks
# for, and whoever closes #724 should expect it to go red and update it then.
expect 1 "KNOWN GAP #724: 3-host 403 as a v2 basis confirms"   v2-3host-ours.json v2-3host-theirs.json

# The downgrade must say the other vantage REACHED it. Before okUrls existed this read "not in
# their report" — the inverse of the truth, in the field a human uses to pick which network to
# distrust. Written through `assert_json` rather than by hand, for the reason that helper now
# states: the hand-rolled version read whatever `j.json` held and asserted nothing about the run
# that wrote it, so it passed on a stale file from the case before it.
assert_json 0 "downgrade names what the other vantage actually saw" disagree-ours.json disagree-theirs.json \
  '/reached it/.test(r.inconclusive[0].disagreement.theirsSaid)'

[ "$fail" = 0 ] && echo "  all cases pass" || echo "  SELFTEST FAILED"
exit $fail
