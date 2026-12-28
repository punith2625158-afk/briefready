# Targeted policy reasoning recovery (28 December 2026)

Baseline: `89a8e5811f8d6b53a6860731549571e7146185e0`. This batch addresses concrete failures recorded in [the previous adverse request probe](../3fba288/strong-mistakes.md). The 21 focused tests in `high-impact-scope-regressions.cjs` initially reproduced 12 failed assertions alongside 9 passing controls.

| Real failure | Bounded correction |
|---|---|
| Explicit written legal approval before development did not hold work | A project-wide start prohibition blocks known commissioned tasks until the named approver explicitly grants the matching approval; unrelated actor or pending status cannot clear it. |
| Design approval before development did not hold the app or booking | A design mentioned only as input, not independently commissioned, is held as a prerequisite for the known software work. |
| Production data forbidden to be exported, but CSV export requested | Same explicitly named dataset yields evidence-linked blocker; distinct production and test datasets remain separate. Passive prohibition is retained as a policy. |
| Guest checkout versus mandatory customer sign-in | Checkout is held for explicit reconciliation; unrelated admin login does not conflict. |
| Entirely offline app versus online API on every action | App held for clarification; partial offline capabilities are not silently treated as a universal restriction. |
| Email notification excluded while SMS is required | Explicit standalone channel labels preserve compatible policies; contradictory same-channel policies still conflict. |

All 21 focused tests passed on the correction candidate, including source-span checks, counterexamples, reverse order, pending and unrelated approvals, different data scopes, and existing release-only gate. Exact CI and production verification are separate release gates. Narrow grammar remains limited: it does not prove correctness on every paraphrase, infer arbitrary role or resource relationships, or constitute independent human testing.
