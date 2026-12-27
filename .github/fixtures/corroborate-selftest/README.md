# corroborate selftest fixtures

Committed inputs for `scripts/corroborate.js`, exercised on every PR that touches it.

`__NOW__` and `__MINUS_1H__` are substituted at run time. The dates cannot be hardcoded: the
script refuses a report older than `CORROBORATE_MAX_AGE_HOURS`, so a fixed timestamp would
start passing for the wrong reason the day after it was written — the guard would fire before
the logic under test ever ran, and the selftest would go green on a refusal.

`v2-*` fixtures are the **bounded summary** the scheduled vantage publishes to its liveness issue,
not a full report: `deadUrls` (a flat array of URL strings, complete unless `deadUrlsOmitted` is
true), counts, and a capped `deadSample` that is never a basis. The rows and `okUrls` live in a run
artifact that needs a GitHub credential to download, and the only consumer of the issue body is
anonymous — so the summary is the only basis that consumer can read, and the script has to accept it
as `--theirs` alongside the full report it has always accepted.

`v2-real-*` is the published summary taken byte-for-byte from the scheduled report, re-stamped:
three dead URLs on ONE host, which must confirm and must not read as a blanket failure.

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
