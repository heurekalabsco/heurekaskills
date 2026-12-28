# corroborate selftest fixtures

Committed inputs for `scripts/corroborate.js`, exercised on every PR that touches it.

`__NOW__`, `__MINUS_1H__`, `__MINUS_13H__` and `__MINUS_30H__` are substituted at run time. The
dates cannot be hardcoded: the script refuses a report older than `CORROBORATE_MAX_AGE_HOURS`, so a
fixed timestamp would start passing for the wrong reason the day after it was written — the guard
would fire before the logic under test ever ran, and the selftest would go green on a refusal.

**Many cases are DERIVED, not committed.** `corroborate-selftest.sh` has a `derive` helper that
reads an accepted fixture, applies one statement to it, and writes the result to the temp directory.
A hand-written near-copy drifts from the fixture it mirrors, and — because almost every refusal
case below has an accepted twin — deriving makes each refusal a negative control over a known
positive: "this input refuses" means nothing unless the same input *without* the one change is
known to pass. Read the derived cases in that file; they are not here.

`v2-*` fixtures are the **bounded summary** the scheduled vantage publishes to its liveness issue,
not a full report: `deadUrls` (a flat array of URL strings, complete unless `deadUrlsOmitted` is
true), counts, and a capped `deadSample` that is never a basis. The rows and `okUrls` live in a run
artifact that needs a GitHub credential to download, and the only consumer of the issue body is
anonymous — so the summary is the only basis that consumer can read, and the script has to accept it
as `--theirs` alongside the full report it has always accepted.

`v2-real-*` is the published summary taken byte-for-byte from the scheduled report, re-stamped:
three dead URLs on ONE host, which must confirm and must not read as a blanket failure.

**Which shape adjudicated is decided by what the body DECLARES**, not by which keys it carries:
`rows.complete: false` with `rows.artifact` naming the artifact that holds the rows. `basisSummary`
writes that on every run and in every branch; a `check-datasets.js --json` report carries no `rows`
key at all. Dispatch used to read `Array.isArray(theirs.dead)`, which made it its own bypass —
adding nothing but `dead: []` to `v2-real-theirs.json` selected the v1 path and skipped
`deadUrlsOmitted`, the URL filters, the list bounds and the completeness identity in one move, and
the same input went from exit 1 with three confirmations to exit 0 with three downgrades. The basis
lives in a GitHub issue body that anyone with write access can edit, so "no producer emits both
keys" is a statement about producers and not about inputs. A body that declares itself a summary and
carries a `dead[]` anyway, or one that carries a `dead[]` beside a `deadUrls[]`, is refused as
ambiguous provenance.

**`mutations.tsv` and `mutate.mjs`** are the mutation set for `scripts/corroborate.js` and the runner
that applies it one mutation at a time. They are not part of the `validate` workflow — the runner
rewrites a tracked file in place and takes minutes — and they are committed so that a mutation count
quoted in a PR body can be re-run rather than taken on trust. A `find` that does not match exactly
once is reported as *unapplied* and never counted: a mutation that did not apply is reported by a
green suite as a survivor and reads exactly like a guard nobody tests.

Each case pins a behaviour that was wrong in the first version of the script, found by audit:

| fixture pair | asserts | was |
|---|---|---|
| `agree-*` | a death both vantages see survives | correct |
| `disagree-*` | a death only one vantage sees is downgraded | correct |
| `blanket-*` | a corroborator whose failures span 3+ hosts on one status is refused | confirmed 3 false deaths |
| `path404-*` | 3+ unrelated hosts all 404, both vantages agree, is confirmed dead and not refused as a blanket | refused three real removals on 2026-12-12 |
| `path404x6-*` | 6+ unrelated hosts all 404 is refused as a blanket: path-level statuses get a higher threshold, not an exemption | a shared CDN or proxy can 404 every name |
| `badtype-*` | a wrong-typed `inconclusive` refuses (exit 2) | threw, exit 1 — which reads as "corroborated dead" |
| `stale-gap-*` | reports 13h apart are too far apart to corroborate | bound was 6h, which the real schedule could never meet |
| `v2-agree-theirs` | a v2 basis listing the URL confirms the death | refused the whole basis on shape, so nothing was ever adjudicated |
| `v2-disagree-theirs` | a v2 basis not listing it downgrades, and says coverage is unknown rather than inventing one | as above |
| `v2-real-*` | the real published summary confirms all three of its dead URLs; one host is not a blanket | as above |
| `v2-capped-*` | a death past the ten-row `deadSample` cap still confirms | nothing else here distinguishes `deadUrls` from `deadSample`: their samples mirror their lists |
| `v2-filtered-theirs` | `deadUrlsFiltered` means the list is short, so absence from it is not proof the other vantage reached the URL | — |
| `v2-stale-gap-theirs` | the age and gap bounds still bite a v2 basis | — |
| `v2-omitted-theirs` | `deadUrlsOmitted: true` with an empty list refuses (exit 2) | an omitted list read as an empty one is the silent all-clear two vantages exist to prevent |
| `v2-omitted-nolist-theirs` | the same flag with the key absent refuses for the SAME reason | distinguishable from "neither shape" only by the message, which is why that case asserts text |
| `neither-theirs` | neither `dead[]` nor `deadUrls[]` refuses, naming both shapes | the message named only `dead[]`, which teaches a reader nothing about a body that deliberately has none |
| `v2-nolist-theirs` | `deadUrlsOmitted: false` with no list refuses as neither shape | — |
| `v2-badurls-theirs` | a non-string in `deadUrls` refuses rather than being dropped | a dropped member downgrades a real death with nobody told |
| `v2-badtype-theirs` | a wrong-typed `deadUrls` refuses on type, not as "neither shape" | same reading as a wrong-typed `inconclusive` |
| `v2-unlisted-*` | a URL in `deadSample` that `deadUrls` does not carry is NOT corroborated, and the footer does not print an all-clear for the death the other vantage counted | `v2-capped-*` catches a build that *swaps* the join to `deadSample`; it cannot catch one that *adds* it, because there every sampled URL is also listed. The footer printed "neither vantage reported a dead dataset" against a basis reporting one death it could not list |
| `v2-stale-age-theirs` | a 30h-old v2 basis refuses on AGE, which is a different bound from the gap | deleting the age check left the suite green: no case reached it through the v2 path |
| `v2-blanket-ours` | the blanket-failure guard still runs on `ours` when `theirs` is a v2 basis | deleting that check left the suite green for the same reason |
| `stale-age-ours` | a 30h-old `ours` refuses on age. Every confirmed death originates in an `ours.dead` row, so a stale `ours` produces stale *verdicts* | nothing tested it: replacing the `ours` age computation with a constant passed the whole suite |
| `v2-3host-*` | **a known gap, pinned.** Three unrelated hosts on HTTP 403 is refused as a full report and *confirmed* as a published v2 basis, because that shape carries no statuses for the guard to count. This is #724, reachable with publisher-generated input — a blocked network becoming a death verdict | the guard's comment called the gap theoretical |
| `settled-blanket-*` | a report carrying `recovered` rows, against a vantage whose only death is on another URL, gives the same answer as the same report without them | counting recovered rows into the whole-night blanket refusal (tried in #691, withdrawn) refuses the first of the pair |

**`registry-reports.mjs`** builds reports over every (skill, url) job the registry declares at test
time, with each row's request identity, for the #717 accept case: all of them confirm when both
vantages saw them dead, and all downgrade as a disagreement when the other vantage reached them.

**The #717 and #693 cases are derived**, from `agree-*`, `path404-*`, `blanket-theirs` and
`v2-agree-theirs`. #717: a report carries request identity when it has an `okRequests` array; a row's
`request` names which request it answers (absent means the default probe), and when both sides carry
identity two findings at one URL are one finding only when the requests match — a POST failure beside
a default failure, beside another skill's GET failure, or beside a default success is a different
question and inconclusive. A report without `okRequests` predates #717 and is joined on the URL
alone, exactly as on main (transitional). A v2 basis names no request, so it confirms only a
default-probe row asked no other way, at a URL no skill in the registry asks with a declared probe.
#693, with identity on both sides only: recovered rows count, at the status they first failed with,
and a confirmation is withheld only when the two sides share identical failures — the same other URLs
and requests, failed with the same status — on at least the signature threshold minus one distinct
hostnames other than the finding's own. Legacy comparisons are unchanged from main: every pair of
committed fixtures gives main's exit code and output.

`v2-unlisted-theirs` is `liveness-basis.js` output, not hand-written: it is what the publisher emits
for a report with one dead row whose URL contains a space, which `HTTPS_URL` filters out of
`deadUrls` and `cleanField` keeps verbatim in `deadSample`. `v2-3host-theirs` has
`deadSampleComplete: true` and samples all three of its rows, so renaming `deadSample` to `dead`
yields that whole report with its statuses — which is how the #724 pair compares the same evidence
through both shapes.

That rename is also where the declaration anchor shows its worth. Applied to a published body it is
refused as ambiguous, because the body still says `rows.complete: false`; the three measured
outcomes of the v1 path reading a human-facing excerpt need `rows` **and** `deadUrls` stripped as
well, which is how much has to be removed before ten rows chosen for a reader can become a basis.
