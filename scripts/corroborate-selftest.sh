#!/usr/bin/env bash
# Exercise scripts/corroborate.js against committed fixtures and assert the EXIT CODE of each.
#
# Every case below pins a behaviour that was wrong in the first version of that script and was
# found by audit rather than by use. The repo's own rule — "an alarm nobody has watched fire is
# not known to work" — applies to a corroborator as much as to the dataset probe it corroborates,
# and none of these bugs would have survived one run of this file.
#
# Exit codes are the contract, because the workflow reads them: 0 nothing to act on, 1 a
# corroborated dead dataset (or one never probed), 2 refused to run.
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
for f in "$FIX"/*.json; do
  sed -e "s/__NOW__/$NOW/" -e "s/__MINUS_1H__/$MINUS_1H/" -e "s/__MINUS_13H__/$MINUS_13H/" "$f" > "$TMP/$(basename "$f")"
done

fail=0
expect () { # <expected-exit> <label> <ours> <theirs>
  local want=$1 label=$2 ours=$3 theirs=$4
  node scripts/corroborate.js --ours "$TMP/$ours" --theirs "$TMP/$theirs" >"$TMP/out.txt" 2>&1
  local got=$?
  if [ "$got" = "$want" ]; then
    printf '  ok   %-58s exit=%s\n' "$label" "$got"
  else
    printf '  FAIL %-58s exit=%s, wanted %s\n' "$label" "$got" "$want"
    sed 's/^/       /' "$TMP/out.txt"
    fail=1
  fi
}

# EVERY REFUSAL ASSERTS ITS MESSAGE, not just a non-zero exit. Exit 2 is one value covering every
# refusal in the script, so a case named for one guard passes on any other guard firing first — and
# a case whose fixture is caught upstream of the branch it was written for is a case that cannot
# fail. Two pairs below are indistinguishable by exit code alone and are the reason this exists:
# `v2-omitted-nolist-theirs` refuses as "no list published" with the guard in place and as "neither
# shape" with it removed, both exit 2; and the blanket guard and the shape guard both answer 2 for a
# report carrying no `dead[]`.
expect_msg () { # <expected-exit> <label> <ours> <theirs> <fixed-substring of the message>
  local want=$1 label=$2 ours=$3 theirs=$4 want_text=$5
  node scripts/corroborate.js --ours "$TMP/$ours" --theirs "$TMP/$theirs" >"$TMP/out.txt" 2>&1
  local got=$?
  if [ "$got" = "$want" ] && grep -qF -- "$want_text" "$TMP/out.txt"; then
    printf '  ok   %-58s exit=%s\n' "$label" "$got"
  else
    printf '  FAIL %-58s exit=%s, wanted %s saying "%s"\n' "$label" "$got" "$want" "$want_text"
    sed 's/^/       /' "$TMP/out.txt"
    fail=1
  fi
}

# Assert on the --json output. The expression is evaluated with the parsed report bound to `r`, so a
# case can pin a FIELD rather than an exit code — which is what the v2 work needs: the verdict and
# the exit code are identical under both bases, and everything that differs is in the output.
assert_json () { # <label> <ours> <theirs> <expression over r>
  local label=$1 ours=$2 theirs=$3 expr=$4
  node scripts/corroborate.js --ours "$TMP/$ours" --theirs "$TMP/$theirs" --json >"$TMP/j.json" 2>"$TMP/j.err"
  if node -e '
    const fs = require("node:fs");
    const r = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
    if (!new Function("r", `return (${process.argv[2]});`)(r)) {
      console.error(`       assertion is false: ${process.argv[2]}`);
      console.error(`       corroboration: ${JSON.stringify(r.corroboration)}`);
      process.exit(1);
    }
  ' "$TMP/j.json" "$expr" 2>>"$TMP/j.err"; then
    printf '  ok   %-58s\n' "$label"
  else
    printf '  FAIL %-58s\n' "$label"; sed 's/^/       /' "$TMP/j.err"; fail=1
  fi
}

# Assert on the human-readable log, which is the surface a person actually reads. A false green
# there is the failure this repo rates worst, and it is not covered by an exit code.
#
# A REFUSAL IS NOT A PASS, including for an `absent` case. "This text is not in the log" is
# trivially true of a log that was never written, so a case asserting absence would go green against
# a build that refused the fixture outright — passing for the exact reason it was written to rule
# out. Any `corroborate: ` line means the script refused, and refusal fails here whichever mode.
expect_log () { # <label> <ours> <theirs> <fixed-substring> [absent|present]
  local label=$1 ours=$2 theirs=$3 want_text=$4 mode=${5:-present}
  node scripts/corroborate.js --ours "$TMP/$ours" --theirs "$TMP/$theirs" >"$TMP/log.txt" 2>&1
  if grep -qF -- 'corroborate: ' "$TMP/log.txt"; then
    printf '  FAIL %-58s (refused; nothing to read)\n' "$label"
    sed 's/^/       /' "$TMP/log.txt"; fail=1
    return
  fi
  if { [ "$mode" = present ] && grep -qF -- "$want_text" "$TMP/log.txt"; } \
    || { [ "$mode" = absent ] && ! grep -qF -- "$want_text" "$TMP/log.txt"; }; then
    printf '  ok   %-58s\n' "$label"
  else
    printf '  FAIL %-58s (%s "%s")\n' "$label" "$mode" "$want_text"
    sed 's/^/       /' "$TMP/log.txt"; fail=1
  fi
}

echo "corroborate selftest"
expect 1 "both vantages saw it die -> stays dead"            agree-ours.json    agree-theirs.json
expect 0 "only one vantage saw it -> downgraded"             disagree-ours.json disagree-theirs.json
expect 2 "corroborator failed across 3 hosts -> refused"     agree-ours.json    blanket-theirs.json
# A 404 or 410 is a host answering about one path; three of them on unrelated hosts are three
# removals, not a blocked network. Both vantages agreeing must confirm them, not refuse.
expect 1 "3 unrelated hosts, all 404, both agree -> dead"   path404-ours.json  path404-theirs.json
# But not outright exempt: a shared CDN or proxy can 404 every name. At six unrelated hosts a
# path-level status counts as a blanket like any other.
expect 2 "6 unrelated hosts, all 404 -> refused as a blanket"  path404x6-ours.json path404x6-theirs.json
# A report carrying `recovered` rows (see #691) must be read exactly as one without them. The
# settle pass publishes recoveries for a human to see; corroboration's blanket-failure guard
# deliberately does NOT count them. Counting them was tried and withdrawn: it refused deaths
# that BOTH vantages had independently confirmed, because three real 404s plus three unrelated
# flaps cross the six-host threshold and the whole night's verdict was thrown away. Suppressing
# confirmed deaths is a worse failure than missing a partly-cleared blanket, and the second is
# now filed with its evidence rather than half-fixed. These two fixtures differ only by the
# presence of the `recovered` key and must give the SAME answer.
expect 0 "a report carrying recovered rows reads like one without" agree-ours.json settled-blanket-theirs.json
expect 0 "the same report with the recovered key absent"           agree-ours.json settled-blanket-hidden-theirs.json

# Exit 1 is also what an uncaught exception gives, so check the 3-host case said what it should.
node scripts/corroborate.js --ours "$TMP/path404-ours.json" --theirs "$TMP/path404-theirs.json" >"$TMP/p404.txt" 2>&1
if grep -q 'Corroborated 3 dead' "$TMP/p404.txt"; then
  printf '  ok   %-58s\n' "3-host 404 case confirms all three, not a crash"
else
  printf '  FAIL %-58s\n' "3-host 404 case confirms all three, not a crash"; fail=1
fi
expect_msg 2 "corroborator has wrong-typed inconclusive"     agree-ours.json    badtype-theirs.json \
  "has a inconclusive that is not an array"
# The gap bound is a measured constant, not a chosen one: the liveness workflow's cron said 07:00
# and it fired five to seven hours late on eight consecutive days, so a six-hour bound refused
# every night. Pin it, or the next person "tidies" it back to something the scheduler cannot meet.
expect_msg 2 "reports 13h apart -> too far apart to corroborate" agree-ours.json stale-gap-theirs.json \
  "h apart (limit 12h)"
# The two blanket refusals assert their host COUNT, because the two thresholds are the whole point
# of having both cases and exit 2 cannot tell them apart.
expect_msg 2 "the 3-host refusal is the blanket guard, not another" agree-ours.json blanket-theirs.json \
  "report has 3 unrelated hosts"
expect_msg 2 "the 6-host 404 refusal is the blanket guard"   path404x6-ours.json path404x6-theirs.json \
  "report has 6 unrelated hosts"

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
assert_json "v2 basis: all three confirmed, none invented"     v2-real-ours.json  v2-real-theirs.json \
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
assert_json "v1 confirmation quotes their status"              agree-ours.json    agree-theirs.json \
  'r.corroboration.theirBasis === "v1-report" && r.dead[0].alsoDeadAt.status === 404 && r.dead[0].alsoDeadAt.note === null'
# A v2 confirmation must carry null for both AND name the basis. A bare null is indistinguishable
# from a full report that happened to carry no status; a status copied out of `deadSample` would be
# a measurement the other vantage never published.
assert_json "v2 confirmation invents no status and names why"  agree-ours.json    v2-agree-theirs.json \
  'r.corroboration.theirBasis === "v2-liveness-basis" && r.dead[0].alsoDeadAt.status === null
   && r.dead[0].alsoDeadAt.reason === null && /published only the URL/.test(r.dead[0].alsoDeadAt.note)'
# Coverage is genuinely unknown under v2 and the honest branch is the existing one. `counts.okUrls`
# says how many URLs answered and can never say which, so it must not become a coverage signal.
assert_json "v2 downgrade keeps the honest coverage answer"    disagree-ours.json v2-disagree-theirs.json \
  'r.corroboration.theirCoverageKnown === false
   && r.inconclusive[0].disagreement.theirsSaid === "unknown — their report does not record which URLs answered"'
# And must not be described as a disagreement. A v2 basis publishes `counts.inconclusive` with no
# list, so "not in deadUrls" covers three different facts and names none of them.
assert_json "v2 downgrade does not claim two networks disagree" disagree-ours.json v2-disagree-theirs.json \
  '!/two networks disagree/.test(r.inconclusive[0].reason) && /cannot say whether/.test(r.inconclusive[0].reason)'
assert_json "v1 downgrade still says two networks disagree"    disagree-ours.json disagree-theirs.json \
  '/two networks disagree/.test(r.inconclusive[0].reason)'
# A dead row the other vantage counted but could NOT list leaves the list short, so absence from it
# is not evidence that vantage reached the URL. `deadUrlsFiltered` is the count that says so.
expect 0 "v2 basis with filtered rows -> still downgraded"     disagree-ours.json v2-filtered-theirs.json
assert_json "v2 downgrade says the list was short"             disagree-ours.json v2-filtered-theirs.json \
  '/1 dead row\(s\) there are counted but not listed/.test(r.inconclusive[0].reason)'
# The log a person reads must not overstate the basis either.
expect_log "v2 log names the basis it used"                    agree-ours.json    v2-agree-theirs.json \
  "basis: their v2 basis (1 dead URL(s) listed of 1 counted; no statuses, no coverage)"
expect_log "v2 log does not claim a full report"               agree-ours.json    v2-agree-theirs.json \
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

# The downgrade must say the other vantage REACHED it. Before okUrls existed this read "not in
# their report" — the inverse of the truth, in the field a human uses to pick which network to
# distrust.
node scripts/corroborate.js --ours "$TMP/disagree-ours.json" --theirs "$TMP/disagree-theirs.json" --json >"$TMP/j.json" 2>/dev/null
if node -e '
  const r = require(process.argv[1]);
  const said = r.inconclusive?.[0]?.disagreement?.theirsSaid || "";
  if (!/reached it/.test(said)) { console.error("       got: " + said); process.exit(1); }
' "$TMP/j.json"; then
  printf '  ok   %-58s\n' "downgrade names what the other vantage actually saw"
else
  printf '  FAIL %-58s\n' "downgrade names what the other vantage actually saw"; fail=1
fi

[ "$fail" = 0 ] && echo "  all cases pass" || echo "  SELFTEST FAILED"
exit $fail
