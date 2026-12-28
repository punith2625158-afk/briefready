# Independent-style adverse request probe (28 December 2026)

Baseline: main `3fba288169bace6665f884052c9add504710b69b`. Synthetic expert-authored probes, not independent human validation. Twenty new requests exercised the integrated workflow via `Workflow.audit(Workflow.create(source))`. This is a defect discovery sample, not an accuracy estimate.

| Finding | Reproduced behavior | Severity / response |
|---|---|---|
| Website needs at least 6 pages and at most 4 pages | Both quantities interpreted as maximums; website remained actionable. | P1. Bind each bound to the immediate number, retain exact evidence, detect infeasible interval. |
| Website needs at least 4 pages and at most 6 pages | Compatible limits both interpreted as maximums. | P1. Preserve both directions. |
| Payment integration is optional and should not be included in the quote. | Payments listed as required work. | P1. Apply the local predicate to the payment feature/integration. |
| The payment feature is not part of this project. Add a payment feature. | Payments listed as confirmed, no conflict. | P1. Preserve explicit exclusion and conflicting commission. |
| Do not begin development until the legal team gives written approval. Approval is still pending. | No explicit blocker on website development. | P1 residual; global prerequisite grammar requires scoped verification. |
| Production data must never be exported. Provide a CSV export of production data. | Export remains in scope, no conflict. | P1 residual; passive data-object restriction coverage. |
| Guest checkout is required. Customers must sign in before they can checkout. | Payments remains in scope, no explicit conflict. | P1 residual; clarify audience and checkout policy. |
| The app must run entirely offline. Every app action must call an online API. | No contradiction identified. | P1 residual; runtime architecture constraint coverage. |
| We don't need email notifications, but SMS notifications are required. | False global Notifications conflict. | P2 residual; explicit notification-channel disambiguation. |

Initial focused regressions: four failing, one passing control. Two additional reproduced failures: negated comparative quantities (no more than / no fewer than) collapsed to a single finding; explicit exact and upper limits were not reconciled. The corrected candidate adds 64 focused tests including interval order, compatibility, exact evidence, strict integer bounds, uncertainty, different deliverables and positive payment control. All 64 pass locally. Release qualification still requires the complete suite and production gates; this document does not claim pending changes are live.

Reproduce: `node --test scoped-limit-payment-regressions.cjs`. The additional findings are disclosed limitations pending bounded fixes. No claim of perfect semantic understanding or overall zero defects.
