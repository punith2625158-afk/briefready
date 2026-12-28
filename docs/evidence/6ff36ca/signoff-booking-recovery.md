# Fresh adverse audit: scope sign-off and booking forms

Baseline: `6ff36caecc19b126e397ded5e23a1ec8281ccc73`, the qualified Round 3 package. Tested December 28, 2026 (IST), inside the announced build window. This document describes the candidate containing the changes below, not a claim that it is deployed.

| Reproduced problem | Root cause and correction |
| --- | --- |
| "Do not start development until the client signs off on the scope" left Website actionable. | Global work-start gates recognized written/formal approval but not explicit scope sign-off. The same project-level gate now recognizes scope sign-off, checks the exact actor and scope, preserves evidence, and refuses to clear on a negative, withdrawn, pending, different-actor or different-asset status. |
| A booking, appointment or reservation form was also classified as a contact form, even creating a false conflict when a contact form was explicitly excluded. | The generic form alias matched the tail of a named booking form. Suppress the generic alias in that specific context; preserve explicit and bare contact forms. |

Reproduction: `node --test signoff-booking-regressions.cjs`. Original 13 scenarios: 10 failed, 3 passed on baseline. Two additional withdrawal/pending cases failed on the first correction; all 15 passed on the final candidate.

Full local suite: `node --test *regressions.cjs tests.cjs benchmark.cjs generated-audit.cjs` on Node 24.24.0: 2,005 passed, 0 failed, cancelled or skipped. This is developer-authored regression evidence, not independent human validation. CI, browser and production qualification must be completed before release.

Remaining boundaries: the rules recognize explicit, bounded English; unrecognized permission, date, account-deletion and conditional wording can still require human review. No authenticated client approval or general semantic accuracy is claimed. The previous qualified PDF remains pinned to its stated runtime until a new release is fully verified.
